export type Channel = 'whatsapp' | 'messenger' | 'instagram';
export type ConversationStatus =
  | 'nuevo'
  | 'contactado'
  | 'intermedio'
  | 'listo_para_comprar'
  | 'cerrado';

export interface Conversation {
  id: string;
  contactName: string;
  avatar: string;
  channel: Channel;
  lastMessage: string;
  timestamp: string;
  unread: number;
  status: ConversationStatus;
  context: ContactContext;
  messages: Message[];
  agentEvents: AgentEvent[];
}

export interface Message {
  id: string;
  text: string;
  sender: 'customer' | 'agent';
  timestamp: string;
  audio?: {
    mime: string;
    base64: string;
  };
}

export interface ContactContext {
  intention: string;
  product: string;
  leadScore: number;
  tags: string[];
  aiSummary: string;
  suggestedAction: string;
}

export interface AgentEvent {
  id: string;
  text: string;
  timestamp: string;
  type: 'analysis' | 'action' | 'detection' | 'suggestion' | 'handoff';
}
