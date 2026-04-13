import { AgentState } from '../agent.types';
import { RouterIntentSchema } from '../agent.schema';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { AgentLlm } from '../agent.llm';
import { SYSTEM_PROMPT } from '../prompts/system.prompt';

export type RouterNodeDeps = {
  llm: AgentLlm;
};

export const createRouterNode = (deps: RouterNodeDeps) => {
  const normalizeOrderNumber = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    if (!trimmed) return undefined;

    const match = trimmed.match(/\bORD-\d+\b/i);
    if (!match) return undefined;
    return match[0].toUpperCase();
  };

  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const previousIntent = state.intent;
    const historyText = (state.history ?? [])
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const structured = deps.llm.withStructuredOutput(RouterIntentSchema);

    const result = (await structured.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          'Sos un router de intención para un asistente de e-commerce. Tu tarea es CLASIFICAR el mensaje del usuario.',
          '',
          'Intents posibles:',
          '- sales: preventa (precio, stock, promociones, envío, disponibilidad, compra).',
          '- support: postventa (pedido/orden, seguimiento, reclamos, devoluciones, garantía).',
          '- human: el usuario pide explícitamente hablar con una persona u operador.',
          '- unknown: no se puede inferir con suficiente seguridad.',
          '',
          'Reglas:',
          '- Respondé SOLO con el JSON estructurado requerido por el schema.',
          "- needsHuman: true solo si intent === 'human'.",
          "- supportAction solo si intent === 'support': tracking | claim | question.",
          "- orderNumber solo si aparece claro en el texto con formato ORD-<número>.",
          "- Si no estás seguro, intent = 'unknown'.",
          '',
          'Contexto adicional:',
          `- Intent previo (si existe): ${previousIntent}`,
          '- Usá el historial para evitar perder intención en mensajes cortos (por ejemplo: nombres/direcciones).',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacío)',
          `Mensaje actual: ${state.userMessage ?? ''}`,
        ].join('\n\n'),
      ),
    ])) as {
      intent: AgentState['intent'];
      supportAction: AgentState['supportAction'] | null;
      orderNumber: string | null;
      needsHuman: boolean;
    };

    const orderNumber = normalizeOrderNumber(result.orderNumber);

    const messageIsShortFollowUp =
      (state.userMessage ?? '').trim().split(/\s+/).length <= 3;

    const nextIntent =
      result.intent === 'unknown' &&
      messageIsShortFollowUp &&
      (previousIntent === 'sales' || previousIntent === 'support')
        ? previousIntent
        : (result.intent ?? 'unknown');

    return {
      intent: nextIntent,
      needsHuman: Boolean(result.needsHuman),
      ...(result.supportAction ? { supportAction: result.supportAction } : {}),
      ...(orderNumber ? { orderNumber } : {}),
    };
  };
};
