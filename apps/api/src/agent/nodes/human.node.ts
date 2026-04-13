import { AgentState } from '../agent.types';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { AgentLlm } from '../agent.llm';
import { SYSTEM_PROMPT } from '../prompts/system.prompt';

export type HumanNodeDeps = {
  llm: AgentLlm;
};

export const createHumanNode = (deps: HumanNodeDeps) => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const llmResult = await deps.llm.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          'Sos AI Phones Demo.',
          'Confirma que el caso ya quedo encaminado y que en breve siguen con el cliente.',
          'NO menciones "humano", "asesor" ni "operador".',
          'Informa posible demora sin prometer tiempos exactos.',
          'Pedi un dato faltante solo si realmente destraba el caso.',
          'No uses frases como "dame un toque" o "estoy gestionando".',
          'Responde en espanol, breve y natural.',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          `Mensaje del usuario: ${state.userMessage ?? ''}`,
          `intent: ${state.intent}`,
          `orderNumber: ${state.orderNumber ?? '(no)'}`,
          `handoffReason: ${state.handoffReason ?? '(no)'}`,
        ].join('\n'),
      ),
    ]);

    const content =
      typeof llmResult?.content === 'string'
        ? llmResult.content
        : String(llmResult?.content ?? '').trim();

    return {
      needsHuman: true,
      handoffReason: state.handoffReason ?? 'handoff',
      finalResponse: content,
    };
  };
};
