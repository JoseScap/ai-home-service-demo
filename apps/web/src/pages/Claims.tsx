import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, RefreshCw, ShieldAlert } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { ChatPanel } from "@/components/inbox/ChatPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getApiUrl } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth";
import { getChat } from "@/lib/chats-api";
import { listSupportCases, type SupportCaseRecord } from "@/lib/support-api";
import type { Channel, Conversation } from "@/types/inbox";
import { toast } from "@/components/ui/sonner";

type ClaimFilter = "all" | SupportCaseRecord["status"];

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

function statusLabel(status: SupportCaseRecord["status"]) {
  if (status === "open") return "Abierto";
  if (status === "in_review") return "En revision";
  return "Resuelto";
}

function statusClass(status: SupportCaseRecord["status"]) {
  if (status === "open") return "bg-red-500/15 text-red-600 dark:text-red-300";
  if (status === "in_review") return "bg-amber-500/15 text-amber-600 dark:text-amber-300";
  return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300";
}

function buildConversation(chat: Awaited<ReturnType<typeof getChat>>): Conversation {
  const channel = mapSourceToChannel(chat.source);
  return {
    id: chat.externalChatId,
    contactName: `Caso ${chat.externalChatId.slice(0, 6).toUpperCase()}`,
    avatar: `https://api.dicebear.com/7.x/notionists/svg?seed=${chat.externalChatId}`,
    channel,
    lastMessage: chat.messages[chat.messages.length - 1]?.content ?? "Todavia no hay mensajes.",
    timestamp: formatTime(chat.messages[chat.messages.length - 1]?.createdAt ?? chat.updatedAt),
    unread: 0,
    status: chat.leadStatus,
    context: {
      intention: "Reclamo postventa",
      product: "Compra previa",
      leadScore: chat.queueStatus === "prioridad_reclamo" ? 95 : 70,
      tags: [chat.supportStatus, chat.queueStatus, channel].map((tag) => tag.replaceAll("_", " ")),
      aiSummary: "Reclamo abierto a partir de una compra previa registrada en la base.",
      suggestedAction: "Revisa el caso y responde en el chat para continuar la gestion.",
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

export default function Claims() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<ClaimFilter>("all");
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  const claimsQuery = useQuery({
    queryKey: ["support-cases"],
    queryFn: () => listSupportCases(),
  });

  const claims = claimsQuery.data ?? [];
  const filteredClaims = useMemo(
    () => (filter === "all" ? claims : claims.filter((claim) => claim.status === filter)),
    [claims, filter],
  );

  useEffect(() => {
    if (!filteredClaims.length) {
      setSelectedCaseId(null);
      return;
    }

    if (!selectedCaseId || !filteredClaims.some((claim) => claim._id === selectedCaseId)) {
      setSelectedCaseId(filteredClaims[0]._id);
    }
  }, [filteredClaims, selectedCaseId]);

  const selectedClaim = filteredClaims.find((claim) => claim._id === selectedCaseId) ?? null;

  const activeConversationQuery = useQuery({
    queryKey: ["support-case-chat", selectedClaim?.chatId],
    queryFn: () => getChat(selectedClaim!.chatId),
    enabled: Boolean(selectedClaim?.chatId),
  });

  const activeConversation = activeConversationQuery.data ? buildConversation(activeConversationQuery.data) : null;

  const sendMessageMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!selectedClaim) {
        throw new Error("No hay ningun reclamo seleccionado");
      }

      const response = await fetch(getApiUrl("/agent/chat"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
        },
        body: JSON.stringify({
          chatId: selectedClaim.chatId,
          message: text,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "No pudimos responder el reclamo");
      }

      return response.json();
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["support-cases"] }),
        queryClient.invalidateQueries({ queryKey: ["support-case-chat", selectedClaim?.chatId] }),
      ]);
    },
    onError: (error: Error) => {
      toast.error(error.message || "No pudimos responder el reclamo");
    },
  });

  const openClaims = claims.filter((claim) => claim.status === "open").length;
  const reviewClaims = claims.filter((claim) => claim.status === "in_review").length;
  const resolvedClaims = claims.filter((claim) => claim.status === "resolved").length;

  return (
    <AppLayout
      title="Reclamos"
      description="Todos los reclamos persistidos en base, incluyendo los que se van creando mientras usas el simulador."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            claimsQuery.refetch();
            activeConversationQuery.refetch();
          }}
          disabled={claimsQuery.isFetching || activeConversationQuery.isFetching}
        >
          <RefreshCw className={`h-4 w-4 ${(claimsQuery.isFetching || activeConversationQuery.isFetching) ? "animate-spin" : ""}`} />
          Actualizar
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card className="overflow-hidden border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardContent className="flex items-center justify-between p-6">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Abiertos</p>
                <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{openClaims}</p>
              </div>
              <div className="rounded-2xl bg-red-500/10 p-3 text-red-600 dark:text-red-300">
                <ShieldAlert className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardContent className="flex items-center justify-between p-6">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">En revision</p>
                <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{reviewClaims}</p>
              </div>
              <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600 dark:text-amber-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardContent className="flex items-center justify-between p-6">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Resueltos</p>
                <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{resolvedClaims}</p>
              </div>
              <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-300">
                <ShieldAlert className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <Card className="border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-xl text-slate-900 dark:text-slate-100">Casos abiertos</CardTitle>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: "all", label: "Todos" },
                  { value: "open", label: "Abiertos" },
                  { value: "in_review", label: "En revision" },
                  { value: "resolved", label: "Resueltos" },
                ].map((item) => (
                  <Button
                    key={item.value}
                    type="button"
                    size="sm"
                    variant={filter === item.value ? "default" : "outline"}
                    onClick={() => setFilter(item.value as ClaimFilter)}
                    className={filter === item.value ? "bg-slate-900 text-white hover:bg-slate-800" : ""}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {filteredClaims.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No hay reclamos para este filtro.
                </div>
              ) : null}

              {filteredClaims.map((claim) => {
                const isSelected = claim._id === selectedCaseId;
                return (
                  <button
                    key={claim._id}
                    type="button"
                    onClick={() => setSelectedCaseId(claim._id)}
                    className={`w-full rounded-[1.5rem] border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-slate-900 bg-slate-50 dark:border-slate-200 dark:bg-slate-800"
                        : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{claim.caseNumber}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Orden {claim.orderNumber}</p>
                      </div>
                  <span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${statusClass(claim.status)}`}>
                    {statusLabel(claim.status)}
                  </span>
                </div>
                    <p className="mt-3 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">{claim.summary}</p>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{claim.customerName ?? "Cliente sin nombre"}</span>
                      <span>{formatTime(claim.createdAt)}</span>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardContent className="p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Detalle del reclamo</p>
                  <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {selectedClaim ? `${selectedClaim.caseNumber} | ${selectedClaim.orderNumber}` : "Selecciona un reclamo"}
                  </p>
                  {selectedClaim ? (
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{selectedClaim.summary}</p>
                  ) : null}
                </div>
                {selectedClaim ? (
                  <span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${statusClass(selectedClaim.status)}`}>
                    {statusLabel(selectedClaim.status)}
                  </span>
                ) : null}
              </div>

              <div className="h-[560px] max-h-[calc(100svh-300px)] min-h-[420px] overflow-hidden rounded-[2rem] border border-slate-200 lg:h-[calc(100svh-300px)] dark:border-slate-800">
                <ChatPanel
                  conversation={activeConversation}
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
}
