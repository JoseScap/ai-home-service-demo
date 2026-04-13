import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { ProductService } from '../../../product/product.service';
import { AgentLlm } from '../../agent.llm';
import { AgentState } from '../../agent.types';
import { SYSTEM_PROMPT } from '../../prompts/system.prompt';
import {
  buildCatalogCategoriesText,
  buildCategoryProductsLines,
  buildCatalogCategoryLines,
  buildCatalogProductsLines,
  inferActiveCategory,
} from './sales-catalog.helper';

export type SalesAskClarificationNodeDeps = {
  llm: AgentLlm;
  productService: ProductService;
};

export const createSalesAskClarificationNode = (
  deps: SalesAskClarificationNodeDeps,
) => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const catalog = await deps.productService.list();
    const categoriesText = buildCatalogCategoriesText(catalog as any[]);
    const categoryLines = buildCatalogCategoryLines(catalog as any[]);
    const catalogLines = buildCatalogProductsLines(catalog as any[]);
    const activeCategory = inferActiveCategory(
      catalog as any[],
      state.history ?? [],
      state.userMessage ?? '',
    );
    const activeCategoryLines = buildCategoryProductsLines(
      catalog as any[],
      activeCategory,
    );

    const historyText = (state.history ?? [])
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const llmResult = await deps.llm.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          'Contexto: falta informacion para recomendar un producto.',
          `Categorias disponibles en el catalogo: ${categoriesText}.`,
          activeCategory
            ? `Categoria activa detectada por contexto: ${activeCategory}.`
            : 'Categoria activa detectada por contexto: ninguna.',
          'Regla clave: si el usuario NO pidio un producto o SKU especifico, guialo por categorias.',
          'Siempre nombra todas las categorias disponibles exactamente como aparecen en el catalogo cuando el usuario aun no definio una linea concreta.',
          'No inventes productos ni categorias. No digas que faltan lineas si aparecen en el catalogo provisto.',
          'Si ya existe una categoria activa, no vuelvas a abrir todo el catalogo: mantene la conversacion dentro de esa linea.',
          'Si el usuario ya esta comparando dos modelos concretos, no vuelvas a preguntar de cual habla: responde sobre esos dos.',
          'Evita preguntas genericas o roboticas.',
          'La pregunta final tiene que sonar natural, breve y pegada al contexto.',
          'Hace UNA sola pregunta corta para avanzar.',
          'Si el usuario ya menciono una categoria, pregunta por el modelo dentro de esa categoria.',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacio)',
          `Mensaje actual: ${state.userMessage ?? ''}`,
          activeCategory
            ? `Categoria activa inferida: ${activeCategory}`
            : 'Categoria activa inferida: (ninguna)',
          `Productos de la categoria activa:\n${activeCategoryLines}`,
          `Categorias del catalogo:\n${categoryLines}`,
          `Catalogo completo:\n${catalogLines}`,
        ].join('\n\n'),
      ),
    ]);

    const content =
      typeof llmResult?.content === 'string'
        ? llmResult.content
        : String(llmResult?.content ?? '').trim();

    return {
      finalResponse: content,
    };
  };
};
