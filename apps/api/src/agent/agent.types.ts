export type AgentLeadStatus =
  | 'nuevo'
  | 'contactado'
  | 'intermedio'
  | 'listo_para_comprar'
  | 'cerrado';

export type AgentSupportStatus =
  | 'sin_soporte'
  | 'consulta_simple'
  | 'reclamo_abierto'
  | 'reclamo_en_revision'
  | 'resuelto';

export type AgentQueueStatus =
  | 'normal'
  | 'prioridad_venta'
  | 'prioridad_reclamo';

export type AgentState = {
  // ID de la sesion (chatId o UUID).
  sessionId: string;
  // Mensaje actual del usuario.
  userMessage: string;
  // Historial reciente de mensajes para mantener contexto.
  history?: { role: 'user' | 'assistant' | 'system'; content: string }[];
  // Respuesta final del agente (lo unico obligatorio para responder).
  finalResponse: string;
  // Intencion del usuario.
  intent: 'sales' | 'support' | 'human' | 'unknown';
  // Si necesita intervencion humana.
  needsHuman: boolean;
  // Estado comercial del chat para la bandeja.
  leadStatus?: AgentLeadStatus;
  // Estado de soporte/postventa para la bandeja.
  supportStatus?: AgentSupportStatus;
  // Cola operativa sugerida para priorizacion.
  queueStatus?: AgentQueueStatus;
  // ID del chat en MongoDB, inicialmente estara vacio.
  chatMongoId?: string;
  // Numero de orden.
  orderNumber?: string;
  // ID del reclamo creado si corresponde.
  supportCaseNumber?: string;
  // Razon del handoff.
  handoffReason?: string;
  // Entidades extraidas.
  entities?: { customerName?: string; phone?: string; address?: string };
  // Accion de soporte.
  supportAction?: 'tracking' | 'claim' | 'question';

  // Accion decidida dentro del flujo de ventas.
  salesAction?: 'show_catalog' | 'buy' | 'micro_close' | 'ask_clarification' | 'handoff_human';

  // SKU seleccionado/interpretado dentro del flujo de ventas.
  selectedSku?: string;

  // Si estamos esperando un "si" explicito para avanzar con el SKU seleccionado.
  awaitingSalesConfirmation?: boolean;
};
