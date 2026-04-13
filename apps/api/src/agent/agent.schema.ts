import z from 'zod';

// En este archivo definís los schemas Zod que usás para obtener salidas estructuradas.
// Esto sirve especialmente para:
// - Router de intención (clasificar + plan)
// - Extracción de memoria (facts / resumen)
// - Tools (parsear argumentos de acciones)
//
// Cómo se usa normalmente:
// 1) Definís un schema.
// 2) Lo pasás al LLM con `withStructuredOutput(schema)`.
// 3) El LLM devuelve un JSON validado por el schema.

// TODO: Definí tus intenciones (si usás router).
// Ejemplo:
// export const IntentEnum = z.enum(['sales', 'support', 'human', 'unknown']);

// TODO: Schema típico de router: intención + pasos.
// Ejemplo:
// export const IntentPlanSchema = z.object({
//   intent: IntentEnum,
//   steps: z.array(z.string()).min(1).max(4),
//   reason: z.string(),
// });

// TODO: Schema típico de memoria del chat.
// Ejemplo:
// export const MemorySchema = z.object({
//   summary: z.string(),
//   facts: z.object({
//     fullName: z.string().optional(),
//     address: z.string().optional(),
//   }),
// });

// Placeholder export para que el archivo no quede vacío.
export const _SchemaPlaceholder = z.object({
  ok: z.literal(true),
});

export const IntentEnum = z.enum(['sales', 'support', 'human', 'unknown']);

export const SupportActionEnum = z.enum(['tracking', 'claim', 'question']);

export const RouterIntentSchema = z.object({
  intent: IntentEnum,
  supportAction: SupportActionEnum.nullable(),
  orderNumber: z.string().nullable(),
  needsHuman: z.boolean(),
});

export const SalesActionEnum = z.enum([
  'show_catalog',
  'buy',
  'micro_close',
  'ask_clarification',
  'handoff_human',
]);

export const SalesDecisionSchema = z.object({
  action: SalesActionEnum,
  selectedSku: z.string().nullable(),
  needsHuman: z.boolean(),
});

export const SalesConfirmSchema = z.object({
  confirm: z.boolean(),
});

export const SupportDecisionSchema = z.object({
  supportAction: SupportActionEnum,
  orderNumber: z.string().nullable(),
  needsHuman: z.boolean(),
});