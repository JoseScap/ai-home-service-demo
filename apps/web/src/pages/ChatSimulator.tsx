import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Plus, RefreshCw } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { ChatPanel } from "@/components/inbox/ChatPanel";
import { ConversationList } from "@/components/inbox/ConversationList";
import { StatusBadge } from "@/components/inbox/StatusBadge";
import { Toolbar } from "@/components/inbox/Toolbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "@/components/ui/sonner";
import { getApiUrl } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth";
import {
  createChat,
  getChat,
  listChats,
  updateChatLeadStatus,
  type ChatConversation,
  type ChatInboxItem,
  type ChatLeadStatus,
} from "@/lib/chats-api";
import type { Channel, Conversation, ConversationStatus } from "@/types/inbox";

type ChatTheme = "whatsapp" | "messenger" | "instagram";

function formatTime(value?: string) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
}

function mapSourceToChannel(source?: string): Channel {
  if (source === "messenger") return "messenger";
  if (source === "instagram") return "instagram";
  return "whatsapp";
}

function formatConversationName(chatId: string) {
  return `Conversacion ${chatId.slice(0, 6).toUpperCase()}`;
}

function formatReference(chatId?: string | null) {
  if (!chatId) return "Sin referencia";
  return chatId.slice(0, 8).toUpperCase();
}

function mapIntent(intent?: string) {
  if (!intent) return "Por definir";

  const normalized = intent.toLowerCase();

  if (normalized.includes("price") || normalized.includes("precio")) return "Consulta de precio";
  if (normalized.includes("stock")) return "Consulta de stock";
  if (normalized.includes("buy") || normalized.includes("compra")) return "Intencion de compra";
  if (normalized.includes("support") || normalized.includes("reclamo")) return "Necesita ayuda";
  if (normalized.includes("tracking") || normalized.includes("estado")) return "Seguimiento de compra";

  return intent.replaceAll("_", " ");
}

function mapTag(tag: string) {
  const labels: Record<string, string> = {
    open: "Abierta",
    closed: "Cerrada",
    pending: "Pendiente",
    nuevo: "Nuevo",
    contactado: "Contactado",
    intermedio: "En seguimiento",
    listo_para_comprar: "Listo para avanzar",
    cerrado: "Cerrado",
    whatsapp: "WhatsApp",
    messenger: "Messenger",
    instagram: "Instagram",
    simulator: "Demo",
  };

  return labels[tag] ?? tag.replaceAll("_", " ");
}

function buildSummary(chat: { handoffReason?: string; needsHuman: boolean }) {
  if (chat.handoffReason) return chat.handoffReason;
  if (chat.needsHuman) return "Hay una consulta que conviene revisar con prioridad.";
  return "La conversacion sigue activa y lista para continuar.";
}

function buildSuggestedAction(chat: { needsHuman: boolean; leadStatus: ChatLeadStatus }) {
  if (chat.needsHuman) return "Conviene revisarla cuanto antes para dar una respuesta mas precisa.";
  if (chat.leadStatus === "listo_para_comprar") return "Es un buen momento para avanzar con la venta.";
  if (chat.leadStatus === "intermedio") return "Segui la charla y acerca una propuesta concreta.";
  return "Mantene la conversacion en marcha y suma contexto util.";
}

function buildLeadScore(status: ChatLeadStatus) {
  if (status === "listo_para_comprar") return 92;
  if (status === "intermedio") return 74;
  if (status === "contactado") return 58;
  return 40;
}

function mapInboxConversation(chat: ChatInboxItem): Conversation {
  const channel = mapSourceToChannel(chat.source);
  return {
    id: chat.externalChatId,
    contactName: formatConversationName(chat.externalChatId),
    avatar: `https://api.dicebear.com/7.x/notionists/svg?seed=${chat.externalChatId}`,
    channel,
    lastMessage: chat.lastMessage?.content ?? "Todavia no hay mensajes en esta conversacion.",
    timestamp: formatTime(chat.lastMessage?.createdAt ?? chat.updatedAt),
    unread: 0,
    status: chat.leadStatus,
    context: {
      intention: mapIntent(chat.intentLast),
      product: "A definir segun la consulta",
      leadScore: buildLeadScore(chat.leadStatus),
      tags: [chat.status, chat.leadStatus, channel].map(mapTag),
      aiSummary: buildSummary(chat),
      suggestedAction: buildSuggestedAction(chat),
    },
    messages: [],
    agentEvents: [],
  };
}

function mapChatConversation(chat: ChatConversation): Conversation {
  const channel = mapSourceToChannel(chat.source);
  return {
    id: chat.externalChatId,
    contactName: formatConversationName(chat.externalChatId),
    avatar: `https://api.dicebear.com/7.x/notionists/svg?seed=${chat.externalChatId}`,
    channel,
    lastMessage: chat.messages[chat.messages.length - 1]?.content ?? "Todavia no hay mensajes en esta conversacion.",
    timestamp: formatTime(chat.messages[chat.messages.length - 1]?.createdAt ?? chat.updatedAt),
    unread: 0,
    status: chat.leadStatus,
    context: {
      intention: mapIntent(chat.intentLast),
      product: "A definir segun la consulta",
      leadScore: buildLeadScore(chat.leadStatus),
      tags: [chat.status, chat.leadStatus, channel].map(mapTag),
      aiSummary: buildSummary(chat),
      suggestedAction: buildSuggestedAction(chat),
    },
    messages: chat.messages
      .filter((message) => message.role !== "system")
      .map((message) => ({
        id: message.id,
        text: message.content,
        sender: message.role === "assistant" ? "agent" : "customer",
        timestamp: formatTime(message.createdAt),
        ...(message.meta?.audio?.base64
          ? {
              audio: {
                mime: String(message.meta.audio.mime ?? "audio/mpeg"),
                base64: String(message.meta.audio.base64 ?? ""),
              },
            }
          : {}),
      })),
    agentEvents: [],
  };
}

const ChatSimulator = () => {
  const queryClient = useQueryClient();

  const [chatTheme, setChatTheme] = useState<ChatTheme>(() => {
    if (typeof window === "undefined") return "whatsapp";
    const stored = window.localStorage.getItem("chat-theme");
    return stored === "instagram" || stored === "messenger" || stored === "whatsapp" ? stored : "whatsapp";
  });
  const [channelFilter, setChannelFilter] = useState<Channel | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ConversationStatus | "all">("all");
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-chat-theme", chatTheme);
    window.localStorage.setItem("chat-theme", chatTheme);
  }, [chatTheme]);

  const chatsQuery = useQuery({
    queryKey: ["chats", statusFilter],
    queryFn: () => listChats(100, statusFilter === "all" ? undefined : (statusFilter as ChatLeadStatus)),
  });

  const conversations = useMemo(() => (chatsQuery.data ?? []).map(mapInboxConversation), [chatsQuery.data]);

  useEffect(() => {
    if (!conversations.length) {
      setSelectedConversationId(null);
      return;
    }

    if (!selectedConversationId) {
      setSelectedConversationId(conversations[0].id);
      return;
    }

    if (!conversations.some((conversation) => conversation.id === selectedConversationId)) {
      setSelectedConversationId(conversations[0].id);
    }
  }, [conversations, selectedConversationId]);

  const activeConversationQuery = useQuery({
    queryKey: ["chat", selectedConversationId],
    queryFn: () => getChat(selectedConversationId!),
    enabled: Boolean(selectedConversationId),
  });

  const activeConversation = activeConversationQuery.data ? mapChatConversation(activeConversationQuery.data) : null;

  const createChatMutation = useMutation({
    mutationFn: createChat,
    onSuccess: async (chat) => {
      await queryClient.invalidateQueries({ queryKey: ["chats"] });
      setSelectedConversationId(chat.externalChatId);
      toast.success("Nueva conversacion creada");
    },
    onError: (error: Error) => {
      toast.error(error.message || "No pudimos crear la conversacion");
    },
  });

  const closeChatMutation = useMutation({
    mutationFn: async () => {
      if (!selectedConversationId) {
        throw new Error("No hay ninguna conversacion seleccionada");
      }
      return updateChatLeadStatus(selectedConversationId, "cerrado");
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["chats"] }),
        queryClient.invalidateQueries({ queryKey: ["chat", selectedConversationId] }),
      ]);
      toast.success("La conversacion se marco como cerrada");
    },
    onError: (error: Error) => {
      toast.error(error.message || "No pudimos cerrar la conversacion");
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!selectedConversationId) {
        throw new Error("No hay ninguna conversacion seleccionada");
      }

      const response = await fetch(getApiUrl("/agent/chat"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
        },
        body: JSON.stringify({
          chatId: selectedConversationId,
          message: text,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "No pudimos enviar el mensaje");
      }

      return response.json();
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["chats"] }),
        queryClient.invalidateQueries({ queryKey: ["chat", selectedConversationId] }),
      ]);
    },
    onError: (error: Error) => {
      toast.error(error.message || "No pudimos enviar el mensaje");
    },
  });

  const handleCopyChat = async () => {
    if (!activeConversation) return;

    const lines = activeConversation.messages.map((message) => {
      const who = message.sender === "customer" ? "Cliente" : "Asistente";
      return `[${message.timestamp}] ${who}: ${message.text}`;
    });

    const header = `Referencia de la conversacion: ${formatReference(selectedConversationId)}\n`;
    const text = header + lines.join("\n\n");

    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <AppLayout
      title="Conversaciones"
      description="Segui cada charla desde una sola bandeja y detecta rapido cuales conviene mover primero."
      showHeaderSearch={false}
      actions={
        <>
          <Button size="sm" onClick={() => createChatMutation.mutate()} disabled={createChatMutation.isPending}>
            <Plus className="h-4 w-4" />
            Nueva conversacion
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              chatsQuery.refetch();
              activeConversationQuery.refetch();
            }}
            disabled={chatsQuery.isFetching || activeConversationQuery.isFetching}
          >
            <RefreshCw
              className={`h-4 w-4 ${(chatsQuery.isFetching || activeConversationQuery.isFetching) ? "animate-spin" : ""}`}
            />
            Actualizar
          </Button>

          <Button
            onClick={handleCopyChat}
            variant="outline"
            size="sm"
            disabled={!activeConversation || activeConversation.messages.length === 0}
          >
            <Copy className="h-4 w-4" />
            {copied ? "Copiado" : "Copiar charla"}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => closeChatMutation.mutate()}
            disabled={!activeConversation || activeConversation.status === "cerrado" || closeChatMutation.isPending}
          >
            Cerrar conversacion
          </Button>

          <Toolbar chatTheme={chatTheme} onChangeChatTheme={setChatTheme} embedded />
        </>
      }
    >
      <div className="flex flex-col gap-4 lg:h-[calc(100vh-170px)] lg:min-h-[680px]">
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {conversations.length} conversaciones en curso | Referencia: {formatReference(selectedConversationId)}
          </span>
          {activeConversation ? <StatusBadge status={activeConversation.status} /> : null}
        </div>

        <div className="grid gap-5 lg:min-h-0 lg:flex-1 lg:grid-cols-[320px_minmax(0,1fr)]">
          <Card className="max-h-[520px] overflow-hidden border-slate-200 bg-white shadow-sm dark:border-slate-800 lg:max-h-none lg:min-h-0 dark:bg-slate-900">
            <CardContent className="h-full p-0">
              <ConversationList
                conversations={conversations}
                selectedId={selectedConversationId}
                onSelect={setSelectedConversationId}
                channelFilter={channelFilter}
                onChannelFilter={setChannelFilter}
                statusFilter={statusFilter}
                onStatusFilter={setStatusFilter}
              />
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:min-h-0">
            <CardContent className="p-0 lg:flex lg:h-full lg:min-h-0 lg:items-center lg:justify-center lg:p-6">
              <div className="flex h-full min-h-[520px] flex-col overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm lg:hidden dark:border-slate-800 dark:bg-slate-900">
                <ChatPanel
                  conversation={activeConversation}
                  channelOverride={chatTheme}
                  onSendMessage={(text) => sendMessageMutation.mutate(text)}
                  isTyping={sendMessageMutation.isPending || activeConversationQuery.isFetching}
                  className="min-h-0"
                />
              </div>

              <div className="relative hidden h-full w-full max-w-[430px] flex-col overflow-hidden rounded-[2.75rem] border-[10px] border-slate-950 bg-slate-950 shadow-[0_30px_120px_rgba(15,23,42,0.35)] lg:flex">
                <div className="absolute left-1/2 top-0 z-20 h-7 w-36 -translate-x-1/2 rounded-b-[1.25rem] bg-slate-950" />
                <div className="absolute left-1/2 top-2 z-30 h-1.5 w-16 -translate-x-1/2 rounded-full bg-slate-700" />
                <div className="absolute right-6 top-2.5 z-30 h-2 w-2 rounded-full bg-slate-700" />

                <div className="flex items-center justify-between bg-slate-950 px-6 pb-3 pt-4 text-[11px] font-medium text-white">
                  <span>9:41</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 uppercase tracking-[0.2em] text-[10px]">
                    {chatTheme}
                  </span>
                </div>

                <ChatPanel
                  conversation={activeConversation}
                  channelOverride={chatTheme}
                  onSendMessage={(text) => sendMessageMutation.mutate(text)}
                  isTyping={sendMessageMutation.isPending || activeConversationQuery.isFetching}
                  className="min-h-0"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};

export default ChatSimulator;
