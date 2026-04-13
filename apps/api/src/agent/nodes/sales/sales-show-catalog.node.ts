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

export type SalesShowCatalogNodeDeps = {
  llm: AgentLlm;
  productService: ProductService;
};

export const createSalesShowCatalogNode = (deps: SalesShowCatalogNodeDeps) => {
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
          'Contexto: el usuario pidio ver que se vende, categorias, modelos o precios.',
          `Categorias disponibles en el catalogo: ${categoriesText}.`,
          activeCategory
            ? `Categoria activa detectada por contexto: ${activeCategory}.`
            : 'Categoria activa detectada por contexto: ninguna.',
          'Nunca respondas con categorias parciales si el catalogo tiene mas lineas.',
          'Si el usuario NO pidio un producto puntual, guia por categorias y nombra todas las categorias disponibles en la misma respuesta.',
          'Si el usuario pregunta por una categoria puntual, responde solo con esa categoria usando exclusivamente los productos del catalogo provisto.',
          'Si ya hay una categoria activa en la conversacion, no salgas de esa linea por una restriccion de precio, camara o conveniencia salvo que el usuario pida explicitamente otra linea o ampliar la busqueda.',
          'Si el usuario pide algo mas barato dentro de una linea activa, ofrece primero la opcion mas conveniente de esa misma linea.',
          'Si compara modelos dentro de una linea activa, responde usando solo esa linea.',
          'Si el usuario compara dos modelos o pregunta cual conviene mas, responde con una recomendacion concreta primero y una sola pregunta natural despues si hace falta.',
          'Si pregunta si existe una linea, responde segun las categorias provistas, sin inventar faltantes.',
          'Si pide precios de todos o lista completa, usa el catalogo completo provisto.',
          'No hagas catalogo inventado ni uses conocimiento externo al catalogo.',
          'Evita preguntas genericas tipo "cual te interesa?" o "que caracteristicas buscas?" si ya hay contexto suficiente.',
          'Si listas precios, ordenalos claro y sin meter relleno.',
          'Si recomendas un modelo, justificalo en una frase simple y concreta.',
          'Cierra con una sola pregunta corta para avanzar, salvo que el usuario pida solo una lista de precios.',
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
