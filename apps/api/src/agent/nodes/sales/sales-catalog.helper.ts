type ProductLike = {
  name?: string;
  sku?: string;
  price?: number;
  currency?: string;
  category?: string;
};

export const getCatalogCategories = (catalog: ProductLike[]) => {
  const categories = catalog
    .map((product) => (product.category ?? '').trim())
    .filter(Boolean);

  return [...new Set(categories)];
};

export const buildCatalogProductsLines = (catalog: ProductLike[]) =>
  catalog
    .map(
      (product) =>
        `- ${product.category ?? 'Sin categoria'} :: ${product.name} (SKU: ${product.sku}) - ${product.price} ${product.currency}`,
    )
    .join('\n');

export const buildCatalogCategoryLines = (catalog: ProductLike[]) => {
  const categories = getCatalogCategories(catalog);

  return categories
    .map((category) => {
      const products = catalog
        .filter((product) => product.category === category)
        .map((product) => `${product.name} (${product.sku}) - ${product.price} ${product.currency}`)
        .join(', ');

      return `- ${category}: ${products}`;
    })
    .join('\n');
};

export const buildCatalogCategoriesText = (catalog: ProductLike[]) => {
  const categories = getCatalogCategories(catalog);
  return categories.length ? categories.join(', ') : '(sin categorias)';
};

export const buildCategoryProductsLines = (
  catalog: ProductLike[],
  category?: string | null,
) => {
  if (!category) {
    return '(sin categoria activa)';
  }

  const products = catalog
    .filter((product) => product.category === category)
    .map(
      (product) =>
        `- ${product.name} (${product.sku}) - ${product.price} ${product.currency}`,
    )
    .join('\n');

  return products || '(sin productos para la categoria activa)';
};

const normalizeText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const getCategoryAliases = (category: string) => {
  const normalizedCategory = normalizeText(category);
  const numberMatch = normalizedCategory.match(/\b(\d{2})\b/);
  const numberAlias = numberMatch?.[1];

  return [
    normalizedCategory,
    normalizedCategory.replace(/\s+/g, ''),
    numberAlias,
    numberAlias ? `iphone ${numberAlias}` : undefined,
    numberAlias ? `iphone${numberAlias}` : undefined,
    numberAlias ? `linea ${numberAlias}` : undefined,
    numberAlias ? `línea ${numberAlias}` : undefined,
  ].filter(Boolean) as string[];
};

const messageMatchesCategory = (message: string, category: string) => {
  const normalizedMessage = normalizeText(message);
  const aliases = getCategoryAliases(category);

  return aliases.some((alias) => normalizedMessage.includes(alias));
};

export const inferActiveCategory = (
  catalog: ProductLike[],
  history: { role: 'user' | 'assistant' | 'system'; content: string }[] = [],
  userMessage?: string,
) => {
  const categories = getCatalogCategories(catalog);
  const recentMessages = [
    ...(userMessage ? [{ role: 'user' as const, content: userMessage }] : []),
    ...[...history].reverse(),
  ];

  for (const message of recentMessages) {
    for (const category of categories) {
      if (messageMatchesCategory(message.content ?? '', category)) {
        return category;
      }
    }
  }

  return null;
};
