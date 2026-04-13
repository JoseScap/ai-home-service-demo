import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, PackageCheck, RefreshCw } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { ChatPanel } from "@/components/inbox/ChatPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getApiUrl } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth";
import { getChat } from "@/lib/chats-api";
import { listSales, type SaleRecord } from "@/lib/sales-api";
import type { Channel, Conversation } from "@/types/inbox";
import { toast } from "@/components/ui/sonner";

function formatDate(value?: string) {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin fecha";
  return date.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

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

function buildConversation(chat: Awaited<ReturnType<typeof getChat>>): Conversation {
  const channel = mapSourceToChannel(chat.source);
  return {
    id: chat.externalChatId,
    contactName: `Pedido ${chat.externalChatId.slice(0, 6).toUpperCase()}`,
    avatar: `https://api.dicebear.com/7.x/notionists/svg?seed=${chat.externalChatId}`,
    channel,
    lastMessage: chat.messages[chat.messages.length - 1]?.content ?? "Todavia no hay mensajes.",
    timestamp: formatTime(chat.messages[chat.messages.length - 1]?.createdAt ?? chat.updatedAt),
    unread: 0,
    status: chat.leadStatus,
    context: {
      intention: "Pedido pendiente",
      product: "Venta creada sin confirmar",
      leadScore: 92,
      tags: [chat.leadStatus, chat.queueStatus, channel].map((tag) => tag.replaceAll("_", " ")),
      aiSummary: "Pedido generado desde una conversacion comercial. Todavia no fue confirmado.",
      suggestedAction: "Revisa la charla y continua el seguimiento comercial para cerrar la venta.",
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

export default function Orders() {
  const queryClient = useQueryClient();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const ordersQuery = useQuery({
    queryKey: ["orders-created"],
    queryFn: () => listSales("created"),
  });

  const orders = ordersQuery.data ?? [];
  const totalAmount = useMemo(() => orders.reduce((acc, order) => acc + order.total, 0), [orders]);

  useEffect(() => {
    if (!orders.length) {
      setSelectedOrderId(null);
      return;
    }

    if (!selectedOrderId || !orders.some((order) => order._id === selectedOrderId)) {
      setSelectedOrderId(orders[0]._id);
    }
  }, [orders, selectedOrderId]);

  const selectedOrder = orders.find((order) => order._id === selectedOrderId) ?? null;

  const activeConversationQuery = useQuery({
    queryKey: ["order-chat", selectedOrder?.chatId],
    queryFn: () => getChat(selectedOrder!.chatId),
    enabled: Boolean(selectedOrder?.chatId),
  });

  const activeConversation = activeConversationQuery.data ? buildConversation(activeConversationQuery.data) : null;

  const sendMessageMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!selectedOrder) {
        throw new Error("No hay ningun pedido seleccionado");
      }

      const response = await fetch(getApiUrl("/agent/chat"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
        },
        body: JSON.stringify({
          chatId: selectedOrder.chatId,
          message: text,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "No pudimos responder en el pedido");
      }

      return response.json();
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders-created"] }),
        queryClient.invalidateQueries({ queryKey: ["order-chat", selectedOrder?.chatId] }),
      ]);
    },
    onError: (error: Error) => {
      toast.error(error.message || "No pudimos responder desde el pedido");
    },
  });

  return (
    <AppLayout
      title="Pedidos"
      description="Pedidos no confirmados persistidos en base. Aqui ves los mocks iniciales y tambien los nuevos pedidos que se creen desde el simulador."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            ordersQuery.refetch();
            activeConversationQuery.refetch();
          }}
          disabled={ordersQuery.isFetching || activeConversationQuery.isFetching}
        >
          <RefreshCw
            className={`h-4 w-4 ${(ordersQuery.isFetching || activeConversationQuery.isFetching) ? "animate-spin" : ""}`}
          />
          Actualizar
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card className="overflow-hidden border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardContent className="flex items-center justify-between p-6">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Pedidos abiertos</p>
                <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{orders.length}</p>
              </div>
              <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600 dark:text-sky-300">
                <ClipboardList className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardContent className="flex items-center justify-between p-6">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Valor total</p>
                <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{totalAmount} USD</p>
              </div>
              <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-300">
                <PackageCheck className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardContent className="p-6">
              <p className="text-sm text-slate-500 dark:text-slate-400">Que ves aca</p>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Un pedido es una venta creada pero todavia no confirmada. Cada compra nueva del simulador deberia
                terminar apareciendo en esta vista.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <Card className="border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl text-slate-900 dark:text-slate-100">Pedidos en curso</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {orders.length === 0 ? (
                <div className="rounded-[1.5rem] border border-dashed border-slate-300 p-8 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No hay pedidos pendientes de confirmacion.
                </div>
              ) : null}

              {orders.map((order) => {
                const isSelected = order._id === selectedOrderId;
                return (
                  <button
                    key={order._id}
                    type="button"
                    onClick={() => setSelectedOrderId(order._id)}
                    className={`w-full rounded-[1.5rem] border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-slate-900 bg-slate-50 dark:border-slate-200 dark:bg-slate-800"
                        : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{order.orderNumber}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {order.customerName ?? "Cliente sin nombre"}
                        </p>
                      </div>
                      <span className="inline-flex rounded-full bg-sky-500/15 px-2 py-1 text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                        Pendiente
                      </span>
                    </div>

                    <div className="mt-3 space-y-2">
                      {order.items.map((item) => (
                        <div
                          key={`${order._id}-${item.productSku}`}
                          className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {item.productSku} x{item.quantity} | {item.unitPrice} USD
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        Total {order.total} {order.currency}
                      </span>
                      <span>{formatDate(order.createdAt)}</span>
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
                  <p className="text-sm text-slate-500 dark:text-slate-400">Detalle del pedido</p>
                  <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {selectedOrder ? selectedOrder.orderNumber : "Selecciona un pedido"}
                  </p>
                  {selectedOrder ? (
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {selectedOrder.customerName ?? "Cliente sin nombre"} | {selectedOrder.total}{" "}
                      {selectedOrder.currency}
                    </p>
                  ) : null}
                </div>
                {selectedOrder ? (
                  <span className="inline-flex rounded-full bg-sky-500/15 px-2 py-1 text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                    Pendiente de confirmacion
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
