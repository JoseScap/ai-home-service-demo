import { apiRequest } from "@/lib/api-client";

export type ChatInboxItem = {
  id: string;
  externalChatId: string;
  source: string;
  status: string;
  leadStatus: ChatLeadStatus;
  supportStatus: ChatSupportStatus;
  queueStatus: ChatQueueStatus;
  intentLast: string;
  needsHuman: boolean;
  handoffReason?: string;
  updatedAt?: string;
  lastUserMessageAt?: string;
  messageCount: number;
  lastMessage: {
    role: "user" | "assistant" | "system";
    content: string;
    createdAt?: string;
  } | null;
};

export type ChatConversation = {
  id: string;
  externalChatId: string;
  source: string;
  status: string;
  leadStatus: ChatLeadStatus;
  supportStatus: ChatSupportStatus;
  queueStatus: ChatQueueStatus;
  intentLast: string;
  needsHuman: boolean;
  handoffReason?: string;
  updatedAt?: string;
  lastUserMessageAt?: string;
  messages: Array<{
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    createdAt?: string;
    meta?: {
      audio?: {
        mime?: string;
        base64?: string;
      };
    } | null;
  }>;
};

export type ChatLeadStatus =
  | "nuevo"
  | "contactado"
  | "intermedio"
  | "listo_para_comprar"
  | "cerrado";

export type ChatSupportStatus =
  | "sin_soporte"
  | "consulta_simple"
  | "reclamo_abierto"
  | "reclamo_en_revision"
  | "resuelto";

export type ChatQueueStatus =
  | "normal"
  | "prioridad_venta"
  | "prioridad_reclamo";

export function listChats(
  limit = 100,
  leadStatus?: ChatLeadStatus | "all",
  queueStatus?: ChatQueueStatus | "all",
  supportStatus?: ChatSupportStatus | "all",
) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (leadStatus && leadStatus !== "all") {
    params.set("leadStatus", leadStatus);
  }
  if (queueStatus && queueStatus !== "all") {
    params.set("queueStatus", queueStatus);
  }
  if (supportStatus && supportStatus !== "all") {
    params.set("supportStatus", supportStatus);
  }
  return apiRequest<ChatInboxItem[]>(`/chats?${params.toString()}`);
}

export function getChat(externalChatId: string) {
  return apiRequest<ChatConversation>(`/chats/${externalChatId}`);
}

export function createChat() {
  return apiRequest<{ externalChatId: string }>("/chats", {
    method: "POST",
    body: JSON.stringify({ source: "simulator" }),
  });
}

export function updateChatLeadStatus(externalChatId: string, leadStatus: ChatLeadStatus) {
  return apiRequest<ChatConversation>(`/chats/${externalChatId}/lead-status`, {
    method: "PATCH",
    body: JSON.stringify({ leadStatus }),
  });
}
