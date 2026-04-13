import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { ProductService } from '../../../product/product.service';
import { AgentLlm } from '../../agent.llm';
import { AgentState } from '../../agent.types';
import { SYSTEM_PROMPT } from '../../prompts/system.prompt';
import {
  buildCatalogCategoriesText,
  buildCategoryProductsLines,
  buildCatalogCategoryLines,
  inferActiveCategory,
} from './sales-catalog.helper';

export type SalesBuyNodeDeps = {
  llm: AgentLlm;
  productService: ProductService;
};

export const createSalesBuyNode = (deps: SalesBuyNodeDeps) => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const sku = (state.selectedSku ?? '').trim().toUpperCase();
    const product = sku ? await deps.productService.getBySku(sku) : null;
    const catalog = await deps.productService.list();
    const categoriesText = buildCatalogCategoriesText(catalog as any[]);
    const categoryLines = buildCatalogCategoryLines(catalog as any[]);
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
          'Contexto: conversacion de ventas en preventa.',
          'No pidas direccion, email ni metodo de pago.',
          'No digas que registraste o procesaste nada.',
          'No derives a una persona en este mensaje salvo que el usuario lo pida.',
          'Mantene el mensaje corto y hace como mucho una pregunta.',
          `Categorias disponibles en el catalogo: ${categoriesText}.`,
          activeCategory
            ? `Categoria activa detectada por contexto: ${activeCategory}.`
            : 'Categoria activa detectada por contexto: ninguna.',
          'Si NO hay un producto valido seleccionado, no inventes uno: guia por categorias y nombra todas las categorias disponibles.',
          'Si hay una categoria activa y el usuario no pidio salir de esa linea, no recomiendes productos de otra categoria aunque busque algo mas barato o con mejor camara.',
          'Si el usuario compara modelos o pregunta por una diferencia puntual, responde directo a esa diferencia antes de preguntar algo mas.',
          'Si el usuario pregunta por compra, pago, retiro o entrega, respondelo de manera orientativa y cercana, sin pedir datos sensibles ni enfriar la charla.',
          'No uses respuestas vacias como "podemos coordinar la entrega". Mejor reconoce la decision y marca el siguiente paso con naturalidad.',
        ].join('\n'),
      ),
      new HumanMessage(
        [
          historyText ? `Historial reciente:\n${historyText}` : 'Historial reciente: (vacio)',
          `Mensaje actual: ${state.userMessage ?? ''}`,
          `SKU seleccionado: ${state.selectedSku ?? '(no)'}`,
          product
            ? `Producto: ${product.name} (${product.sku}) - ${product.price} ${product.currency}`
            : 'Producto: (no encontrado)',
          activeCategory
            ? `Categoria activa inferida: ${activeCategory}`
            : 'Categoria activa inferida: (ninguna)',
          `Productos de la categoria activa:\n${activeCategoryLines}`,
          `Categorias del catalogo:\n${categoryLines}`,
          state.entities?.customerName
            ? `Nombre detectado: ${state.entities.customerName}`
            : 'Nombre detectado: (no)',
          state.entities?.address
            ? `Direccion detectada: ${state.entities.address}`
            : 'Direccion detectada: (no)',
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
