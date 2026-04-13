import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { ProductService } from '../../../product/product.service';
import { SalesDecisionSchema } from '../../agent.schema';
import { AgentLlm } from '../../agent.llm';
import { AgentState } from '../../agent.types';
import { SYSTEM_PROMPT } from '../../prompts/system.prompt';
import {
  buildCatalogCategoriesText,
  buildCatalogCategoryLines,
  buildCatalogProductsLines,
  buildCategoryProductsLines,
  inferActiveCategory,
} from './sales-catalog.helper';

export type SalesDecideNodeDeps = {
  llm: AgentLlm;
  productService: ProductService;
};

export const createSalesDecideNode = (deps: SalesDecideNodeDeps) => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    if (state.awaitingSalesConfirmation) {
      return {
        salesAction: 'micro_close',
        selectedSku: state.selectedSku,
        needsHuman: false,
      };
    }

    const historyText = (state.history ?? [])
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const userText = state.userMessage ?? '';
    const catalog = await deps.productService.list();
    const categoriesText = buildCatalogCategoriesText(catalog as any[]);
    const categoryLines = buildCatalogCategoryLines(catalog as any[]);
    const catalogLines = buildCatalogProductsLines(catalog as any[]);
    const activeCategory = inferActiveCategory(
      catalog as any[],
      state.history ?? [],
      userText,
    );
    const activeCategoryLines = buildCategoryProductsLines(
      catalog as any[],
      activeCategory,
    );

    const structured = deps.llm.withStructuredOutput(SalesDecisionSchema);

    const decision = (await structured.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          'Sos un decisor para un flujo de ventas de e-commerce.',
          'Debes clasificar la intencion del usuario dentro del flujo de ventas.',
          'Acciones posibles:',
          '- show_catalog: el usuario pide ver que se vende, que categorias hay, que modelos hay, o pide precios/listado.',
          '- buy: el usuario quiere comprar y ya selecciono o esta seleccionando un producto concreto o SKU concreto.',
          '- micro_close: el usuario expreso intencion fuerte de compra y ya hay un SKU o producto concreto probable.',
          '- ask_clarification: falta informacion para saber categoria o modelo.',
          '- handoff_human: el usuario pide explicitamente una persona o hay conflicto.',
          '',
          'Reglas:',
          '- Usa el catalogo completo provisto, no solo una parte.',
          `- Categorias disponibles actuales: ${categoriesText}.`,
          activeCategory
            ? `- Categoria activa detectada por contexto: ${activeCategory}.`
            : '- Categoria activa detectada por contexto: ninguna.',
          '- Si hay una categoria activa y el usuario no pide explicitamente cambiar de linea, comparar contra otra linea o ver todo el catalogo, manten la decision dentro de esa categoria.',
          '- Expresiones como "mas barato", "mejor camara", "cual conviene" o "que diferencia hay" deben interpretarse dentro de la categoria activa cuando exista una.',
          '- Si el usuario pregunta por categorias, por modelos generales, por que venden, por otras lineas, o por precios de una categoria, usa show_catalog.',
          '- Si el usuario no definio un producto concreto o SKU concreto, NO marques buy ni micro_close.',
          '- selectedSku: devuelve un SKU solo si el usuario realmente apunto a un producto puntual o SKU puntual; si habla de una categoria completa, devuelve null.',
          "- needsHuman: true solo si action === 'handoff_human'.",
          '- Responde solo con el JSON del schema.',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacio)',
          `Mensaje actual: ${userText}`,
          activeCategory
            ? `Categoria activa inferida: ${activeCategory}`
            : 'Categoria activa inferida: (ninguna)',
          `Productos de la categoria activa:\n${activeCategoryLines}`,
          `Categorias del catalogo:\n${categoryLines}`,
          catalogLines ? `Catalogo completo:\n${catalogLines}` : 'Catalogo completo: (vacio)',
        ].join('\n\n'),
      ),
    ])) as {
      action: AgentState['salesAction'];
      selectedSku: string | null;
      needsHuman: boolean;
    };

    return {
      salesAction: decision.action ?? 'ask_clarification',
      selectedSku: decision.selectedSku ?? undefined,
      needsHuman: Boolean(decision.needsHuman),
      ...(decision.needsHuman ? { handoffReason: 'sales_handoff' } : {}),
    };
  };
};
