import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { AgentLlm } from '../../agent.llm';
import { SupportDecisionSchema } from '../../agent.schema';
import { AgentState } from '../../agent.types';
import { SYSTEM_PROMPT } from '../../prompts/system.prompt';

export type SupportDecideNodeDeps = {
  llm: AgentLlm;
};

export const createSupportDecideNode = (deps: SupportDecideNodeDeps) => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const historyText = (state.history ?? [])
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const structured = deps.llm.withStructuredOutput(SupportDecisionSchema);

    const decision = (await structured.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          'Sos un decisor para un nodo de soporte/postventa de e-commerce.',
          'Clasifica la intencion de soporte del usuario (tracking vs claim vs question) y extrae el orderNumber si aparece.',
          'Soporta errores de ortografia.',
          '',
          'Reglas:',
          '- Responde solo con el JSON del schema.',
          '- needsHuman: true solo si el usuario pide un humano o si realmente esta levantando un reclamo.',
          '- Si es una consulta simple de estado, seguimiento o datos de una compra previa, needsHuman debe ser false.',
          '- Si no hay orderNumber, devuelve null.',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacio)',
          `Mensaje actual: ${state.userMessage ?? ''}`,
        ].join('\n\n'),
      ),
    ])) as {
      supportAction: AgentState['supportAction'];
      orderNumber: string | null;
      needsHuman: boolean;
    };

    const orderNumber =
      typeof decision.orderNumber === 'string' && decision.orderNumber.trim()
        ? decision.orderNumber.trim().toUpperCase()
        : undefined;

    return {
      supportAction: decision.supportAction,
      ...(orderNumber ? { orderNumber } : {}),
      needsHuman: Boolean(decision.needsHuman),
      ...(decision.needsHuman ? { handoffReason: 'support' } : {}),
    };
  };
};
