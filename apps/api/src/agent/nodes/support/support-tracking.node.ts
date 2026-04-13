import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { AgentLlm } from '../../agent.llm';
import { AgentState } from '../../agent.types';
import { SYSTEM_PROMPT } from '../../prompts/system.prompt';
import { SalesService } from '../../../sales/sales.service';

export type SupportTrackingNodeDeps = {
  llm: AgentLlm;
  salesService: SalesService;
};

export const createSupportTrackingNode = (deps: SupportTrackingNodeDeps) => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const historyText = (state.history ?? [])
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');
    const fallbackSale = state.sessionId
      ? await deps.salesService.getLatestByChatId(state.sessionId)
      : null;
    const resolvedOrderNumber = state.orderNumber ?? fallbackSale?.orderNumber;
    const sale = resolvedOrderNumber
      ? await deps.salesService.getByOrderNumber(resolvedOrderNumber)
      : fallbackSale;

    if (!sale) {
      const llmResult = await deps.llm.invoke([
        new SystemMessage(
          [
            SYSTEM_PROMPT,
            'Contexto de esta respuesta: consulta postventa sobre una compra previa.',
            'No hay una venta identificada todavia en la base.',
            'Pedi el numero de orden en UNA sola pregunta corta y natural.',
            'Usa como ejemplo el formato ORD-1001.',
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
        finalResponse: content,
        supportStatus: 'consulta_simple',
        queueStatus: 'normal',
        needsHuman: false,
      };
    }

    const llmResult = await deps.llm.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          'Contexto de esta respuesta: consulta postventa sobre una compra real.',
          'Responde usando solo los datos provistos de la venta.',
          'Explica el estado actual de la compra de forma clara, humana y breve.',
          'Si el usuario solo consulta estado o detalles de una compra, no escales a humano.',
          'No inventes fechas ni tracking externo.',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacio)',
          `Mensaje actual: ${state.userMessage ?? ''}`,
          `orderNumber resuelto: ${sale.orderNumber}`,
          `Estado de la compra en DB: ${sale.status}`,
          `Cliente: ${sale.customerName ?? '(no)'}`,
          `Items: ${sale.items.map((item) => `${item.productSku} x${item.quantity}`).join(', ')}`,
          `Total: ${sale.total} ${sale.currency}`,
        ].join('\n\n'),
      ),
    ]);

    const content =
      typeof llmResult?.content === 'string'
        ? llmResult.content
        : String(llmResult?.content ?? '').trim();

    return {
      orderNumber: sale.orderNumber,
      finalResponse: content,
      supportStatus: 'consulta_simple',
      queueStatus: 'normal',
      needsHuman: false,
    };
  };
};
