import { AgentLeadStatus, AgentState } from '../agent.types';

const INTERMEDIATE_SALES_ACTIONS = new Set<NonNullable<AgentState['salesAction']>>([
  'show_catalog',
  'buy',
  'micro_close',
  'ask_clarification',
]);

export const createChatLeadStatusNode = () => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const currentStatus = state.leadStatus ?? 'nuevo';

    if (currentStatus === 'cerrado') {
      return {
        leadStatus: currentStatus,
        queueStatus: 'normal',
        supportStatus: state.supportStatus ?? 'sin_soporte',
      };
    }

    const visibleHistoryCount = (state.history ?? []).filter((item) => item.role !== 'system').length;
    const hasConversation = visibleHistoryCount >= 2 || Boolean(state.userMessage?.trim());
    const hasSalesProgress =
      state.intent === 'sales' &&
      (Boolean(state.selectedSku) ||
        (state.salesAction ? INTERMEDIATE_SALES_ACTIONS.has(state.salesAction) : false));
    const hasSupportProgress = state.intent === 'support' && Boolean(state.supportAction);

    let nextStatus: AgentLeadStatus = 'nuevo';
    let nextSupportStatus = state.supportStatus ?? 'sin_soporte';
    let nextQueueStatus: NonNullable<AgentState['queueStatus']> = 'normal';

    if (hasConversation || state.intent !== 'unknown') {
      nextStatus = 'contactado';
    }

    if (hasSalesProgress || hasSupportProgress || visibleHistoryCount >= 4) {
      nextStatus = 'intermedio';
    }

    if (state.intent === 'sales' && (state.needsHuman || state.salesAction === 'handoff_human')) {
      nextStatus = 'listo_para_comprar';
      nextQueueStatus = 'prioridad_venta';
    }

    if (state.intent === 'support') {
      if (state.supportAction === 'claim') {
        nextSupportStatus = state.needsHuman ? 'reclamo_abierto' : 'reclamo_en_revision';
      } else if (state.supportAction === 'tracking' || state.supportAction === 'question') {
        nextSupportStatus = 'consulta_simple';
      }
    }

    if (state.intent === 'support' && state.supportAction === 'claim' && state.needsHuman) {
      nextQueueStatus = 'prioridad_reclamo';
    }

    return {
      leadStatus: nextStatus,
      supportStatus: nextSupportStatus,
      queueStatus: nextQueueStatus,
    };
  };
};
