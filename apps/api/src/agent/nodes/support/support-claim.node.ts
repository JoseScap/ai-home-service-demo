import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { AgentLlm } from '../../agent.llm';
import { AgentState } from '../../agent.types';
import { SYSTEM_PROMPT } from '../../prompts/system.prompt';
import { SalesService } from '../../../sales/sales.service';
import { SupportService } from '../../../support/support.service';

export type SupportClaimNodeDeps = {
  llm: AgentLlm;
  salesService: SalesService;
  supportService: SupportService;
};

export const createSupportClaimNode = (deps: SupportClaimNodeDeps) => {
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
            'Contexto de esta respuesta: el usuario quiere abrir un reclamo sobre una compra previa.',
            'Todavia no hay una venta identificada en la base.',
            'Pedi el numero de orden en una sola pregunta corta.',
            'Usa como referencia el formato ORD-1001.',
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

    const claim = await deps.supportService.createOrReuseClaim({
      chatId: state.sessionId,
      orderNumber: sale.orderNumber,
      saleId: String((sale as any)._id),
      summary: (state.userMessage ?? '').trim() || 'Reclamo generado desde soporte.',
      customerName: sale.customerName,
    });

    const llmResult = await deps.llm.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          'Contexto de esta respuesta: reclamo por una compra real ya registrada.',
          'Valida el reclamo en una frase, muestra empatia y deja claro que quedo abierto para revision humana.',
          'Inclui el numero de reclamo y el numero de orden.',
          'No prometas tiempos exactos.',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacio)',
          `Mensaje actual: ${state.userMessage ?? ''}`,
          `orderNumber resuelto: ${sale.orderNumber}`,
          `Estado de la compra en DB: ${sale.status}`,
          `Numero de reclamo: ${claim.caseNumber}`,
          `Resumen del reclamo: ${claim.summary}`,
        ].join('\n\n'),
      ),
    ]);

    const content =
      typeof llmResult?.content === 'string'
        ? llmResult.content
        : String(llmResult?.content ?? '').trim();

    return {
      needsHuman: true,
      handoffReason: state.handoffReason ?? 'support_claim',
      orderNumber: sale.orderNumber,
      supportCaseNumber: claim.caseNumber,
      supportStatus: 'reclamo_abierto',
      queueStatus: 'prioridad_reclamo',
      finalResponse: content,
    };
  };
};
