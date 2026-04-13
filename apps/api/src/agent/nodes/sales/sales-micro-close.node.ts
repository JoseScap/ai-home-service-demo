import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { ProductService } from '../../../product/product.service';
import { SalesService } from '../../../sales/sales.service';
import { AgentLlm } from '../../agent.llm';
import { SalesConfirmSchema } from '../../agent.schema';
import { AgentState } from '../../agent.types';
import { SYSTEM_PROMPT } from '../../prompts/system.prompt';
import {
  buildCatalogCategoriesText,
  buildCatalogCategoryLines,
} from './sales-catalog.helper';

export type SalesMicroCloseNodeDeps = {
  llm: AgentLlm;
  productService: ProductService;
  salesService: SalesService;
};

export const createSalesMicroCloseNode = (deps: SalesMicroCloseNodeDeps) => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const sku = (state.selectedSku ?? '').trim().toUpperCase();
    const product = sku ? await deps.productService.getBySku(sku) : null;
    const catalog = await deps.productService.list();
    const categoriesText = buildCatalogCategoriesText(catalog as any[]);
    const categoryLines = buildCatalogCategoryLines(catalog as any[]);

    const historyText = (state.history ?? [])
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    if (!product) {
      const llmResult = await deps.llm.invoke([
        new SystemMessage(
          [
            SYSTEM_PROMPT,
            'Contexto: el usuario quiere comprar pero no hay un producto o SKU valido seleccionado.',
            `Categorias disponibles en el catalogo: ${categoriesText}.`,
            'No inventes producto. Si falta un producto concreto, guia por categorias y nombra todas las categorias disponibles.',
            'Hace una sola pregunta corta para destrabar la compra.',
            'No uses frases vacias como "avanzamos?" si todavia no esta claro que modelo eligio.',
          ].join('\n'),
        ),
        new HumanMessage(
          [
            historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacio)',
            `Mensaje actual: ${state.userMessage ?? ''}`,
            `Categorias del catalogo:\n${categoryLines}`,
          ].join('\n\n'),
        ),
      ]);

      const content =
        typeof llmResult?.content === 'string'
          ? llmResult.content
          : String(llmResult?.content ?? '').trim();

      return {
        finalResponse: content,
        salesAction: 'ask_clarification',
        awaitingSalesConfirmation: false,
        needsHuman: false,
      };
    }

    if (!state.awaitingSalesConfirmation) {
      const llmResult = await deps.llm.invoke([
        new SystemMessage(
          [
            SYSTEM_PROMPT,
            'Contexto: el usuario mostro intencion fuerte de compra.',
            'Tu objetivo es solo hacer micro-cierre con una pregunta corta y natural.',
            'No derives a una persona todavia. No pidas datos.',
            'La respuesta tiene que sonar comercial, segura y simple.',
            'Evita repetir formulas como "avanzamos con ese?".',
            'Mejores ejemplos:',
            '- "Perfecto, seguimos con ese?"',
            '- "Buenisimo, te dejo ese entonces?"',
            '- "Listo, vamos con ese?"',
          ].join('\n'),
        ),
        new HumanMessage(
          [
            historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacio)',
            `Mensaje actual: ${state.userMessage ?? ''}`,
            `Producto: ${product.name} (${product.sku}) - ${product.price} ${product.currency}`,
          ].join('\n\n'),
        ),
      ]);

      const content =
        typeof llmResult?.content === 'string'
          ? llmResult.content
          : String(llmResult?.content ?? '').trim();

      return {
        finalResponse: content,
        salesAction: 'micro_close',
        awaitingSalesConfirmation: true,
        needsHuman: false,
      };
    }

    const structured = deps.llm.withStructuredOutput(SalesConfirmSchema);
    const parsed = (await structured.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          'Tarea: determinar si el usuario confirmo explicitamente avanzar con el producto.',
          'Responde solo con el JSON del schema.',
          'confirm: true solo si es una afirmacion clara.',
          'confirm: false si duda, pregunta otra cosa o cambia de tema.',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          `Mensaje actual: ${state.userMessage ?? ''}`,
          `Producto: ${product.name} (${product.sku}) - ${product.price} ${product.currency}`,
        ].join('\n\n'),
      ),
    ])) as { confirm: boolean };

    if (!parsed?.confirm) {
      return {
        salesAction: 'buy',
        awaitingSalesConfirmation: false,
        needsHuman: false,
      };
    }

    await deps.salesService.create({
      chatId: state.sessionId,
      currency: product.currency,
      items: [
        {
          productSku: product.sku,
          quantity: 1,
          unitPrice: product.price,
        },
      ],
      status: 'created',
      total: product.price,
      customerName: state.entities?.customerName,
      address: state.entities?.address,
    } as any);

    return {
      salesAction: 'handoff_human',
      awaitingSalesConfirmation: false,
      needsHuman: true,
      handoffReason: state.handoffReason ?? 'sales_close',
    };
  };
};
