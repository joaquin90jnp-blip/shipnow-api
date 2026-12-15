import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive(),
  MONGODB_URI: z.string().url().or(z.string().startsWith('mongodb')),
  NODE_ENV: z.enum(['development', 'production', 'test']),
});

export function validateConfig(raw = process.env) {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const missing = result.error.errors.map(e => e.path.join('.')).join(', ');
    throw new Error(`Configuración inválida: faltan o son inválidas [${missing}]`);
  }
  return result.data;
}