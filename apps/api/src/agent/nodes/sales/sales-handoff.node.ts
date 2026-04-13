import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { AgentLlm } from '../../agent.llm';
import { AgentState } from '../../agent.types';
import { SYSTEM_PROMPT } from '../../prompts/system.prompt';

export type SalesHandoffNodeDeps = {
  llm: AgentLlm;
};

export const createSalesHandoffNode = (deps: SalesHandoffNodeDeps) => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const historyText = (state.history ?? [])
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const llmResult = await deps.llm.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          'Sos un agente de ventas de AI Phones Demo.',
          'Cuando la compra ya esta confirmada, responde breve y deja en claro que ya quedo encaminada.',
          'NO menciones "humano", "asesor" ni "operador".',
          'No prometas tiempos exactos.',
          'No digas "dame un toque", "estoy gestionando" ni "coordinar la entrega".',
          'Si el cliente menciono retiro, envio o forma de pago, podes reconocerlo en una frase sin pedir mas datos sensibles.',
          'Ejemplos de tono:',
          '- "Perfecto, ya te lo dejo encaminado."',
          '- "Buenisimo, ya seguimos con eso."',
          '- "Listo, quedo en marcha y en un rato te seguimos."',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacio)',
          `Mensaje actual: ${state.userMessage ?? ''}`,
        ].join('\n\n'),
      ),
    ]);

    const content =
      typeof llmResult?.content === 'string'
        ? llmResult.content
        : String(llmResult?.content ?? '').trim();

    return {
      needsHuman: true,
      handoffReason: state.handoffReason ?? 'sales_handoff',
      finalResponse: content,
    };
  };
};
