import { z } from 'zod';

const booleanFlagSchema = z.enum(['0', '1']).transform((value) => value === '1');

const numberFromStringSchema = z
  .string()
  .trim()
  .min(1)
  .refine((value) => Number.isFinite(Number(value)), 'Debe ser un numero valido')
  .transform((value) => Number(value));

const positiveNumberFromStringSchema = numberFromStringSchema.refine(
  (value) => value > 0,
  'Debe ser mayor que 0',
);

const corsOriginsSchema = z
  .string()
  .trim()
  .min(1)
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  )
  .refine((value) => value.length > 0, 'Debe incluir al menos un origen');

const baseEnvSchema = z.object({
  API_PORT: positiveNumberFromStringSchema,
  API_CORS_ORIGINS: corsOriginsSchema,
  MONGO_URI: z.string().trim().min(1),
  REDIS_URL: z.string().trim().min(1).optional(),
  OPENAI_API_KEY: z.string().trim().min(1),
  OPENAI_MODEL: z.string().trim().min(1),
  API_ROUTER_TEMPERATURE: numberFromStringSchema,
  API_RESPONSE_DELAY_ENABLED: booleanFlagSchema,
  API_RESPONSE_DELAY_BASE_MS: positiveNumberFromStringSchema.optional(),
  API_RESPONSE_DELAY_CHARS_PER_SEC: positiveNumberFromStringSchema.optional(),
  API_RESPONSE_DELAY_MIN_MS: positiveNumberFromStringSchema.optional(),
  API_RESPONSE_DELAY_MAX_MS: positiveNumberFromStringSchema.optional(),
  ELEVENLABS_TTS_ENABLED: booleanFlagSchema,
  ELEVENLABS_API_KEY: z.string().trim().min(1).optional(),
  ELEVENLABS_VOICE_ID: z.string().trim().min(1).optional(),
  ELEVENLABS_OUTPUT_FORMAT: z.string().trim().min(1).optional(),
  ELEVENLABS_STABILITY: numberFromStringSchema.optional(),
  ELEVENLABS_SIMILARITY_BOOST: numberFromStringSchema.optional(),
  ELEVENLABS_STYLE: numberFromStringSchema.optional(),
  ELEVENLABS_USE_SPEAKER_BOOST: booleanFlagSchema.optional(),
  API_ADMIN_USER: z.string().trim().min(1),
  API_ADMIN_PASS: z.string().trim().min(1),
  API_AUTH_TOKEN_SECRET: z.string().trim().min(1),
  API_AUTH_TOKEN_TTL_SECONDS: positiveNumberFromStringSchema,
  API_MESSENGER_SUPPORTS_AUDIO: booleanFlagSchema,
});

export const envSchema = baseEnvSchema.superRefine((env, ctx) => {
  if (env.API_RESPONSE_DELAY_ENABLED) {
    const requiredDelayFields = [
      'API_RESPONSE_DELAY_BASE_MS',
      'API_RESPONSE_DELAY_CHARS_PER_SEC',
      'API_RESPONSE_DELAY_MIN_MS',
      'API_RESPONSE_DELAY_MAX_MS',
    ] as const;

    for (const field of requiredDelayFields) {
      if (env[field] == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${field} es obligatoria cuando API_RESPONSE_DELAY_ENABLED=1`,
          path: [field],
        });
      }
    }
  }

  if (env.ELEVENLABS_TTS_ENABLED) {
    const requiredTtsFields = [
      'ELEVENLABS_API_KEY',
      'ELEVENLABS_VOICE_ID',
      'ELEVENLABS_OUTPUT_FORMAT',
      'ELEVENLABS_STABILITY',
      'ELEVENLABS_SIMILARITY_BOOST',
      'ELEVENLABS_STYLE',
      'ELEVENLABS_USE_SPEAKER_BOOST',
    ] as const;

    for (const field of requiredTtsFields) {
      if (env[field] == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${field} es obligatoria cuando ELEVENLABS_TTS_ENABLED=1`,
          path: [field],
        });
      }
    }
  }
});

export type AppEnv = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>) {
  const result = envSchema.safeParse(config);

  if (result.success) {
    return result.data;
  }

  const issues = result.error.issues
    .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('\n');

  throw new Error(`Invalid environment configuration:\n${issues}`);
}
