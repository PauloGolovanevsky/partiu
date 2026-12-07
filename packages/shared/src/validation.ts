import { z } from 'zod';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const groupSchema = z
  .object({
    name: z.string().trim().min(3, 'Nome muito curto').max(80, 'Máximo de 80 caracteres'),
    description: z.string().trim().max(4000).default(''),
    sport_id: z.coerce.number().int().positive('Escolha uma modalidade'),
    level: z.enum(['todos', 'iniciante', 'intermediario', 'avancado']).default('todos'),
    city: z.string().trim().min(2, 'Informe a cidade').max(80),
    state: optionalText(2),
    neighborhood: optionalText(80),
    meeting_point: optionalText(160),
    lat: z.coerce.number().min(-90).max(90).optional().nullable(),
    lng: z.coerce.number().min(-180).max(180).optional().nullable(),
    beginner_friendly: z.boolean().default(true),
    women_only: z.boolean().default(false),
    is_free: z.boolean().default(true),
    price_info: optionalText(120),
    pace_info: optionalText(120),
    instagram: optionalText(60),
    cover_url: optionalText(500),
    join_policy: z.enum(['open', 'approval']).default('open'),
    is_public: z.boolean().default(true),
  });

export const whatsappSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v ? v : null))
  .refine((v) => !v || /^https:\/\/(chat\.whatsapp\.com|wa\.me|whatsapp\.com)\//.test(v), 'Use um link de convite do WhatsApp (https://chat.whatsapp.com/...)');

export type GroupInput = z.input<typeof groupSchema>;
export type GroupData = z.output<typeof groupSchema>;

export const scheduleSchema = z.object({
  weekday: z.coerce.number().int().min(0).max(6),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, 'Horário inválido'),
  duration_min: z.coerce.number().int().min(10).max(1440).default(60),
  title: z.string().trim().min(2).max(80).default('Treino'),
  meeting_point: optionalText(160),
  notes: optionalText(500),
});
export type ScheduleInput = z.input<typeof scheduleSchema>;

export const eventSchema = z.object({
  title: z.string().trim().min(2, 'Título muito curto').max(120),
  description: optionalText(2000),
  starts_at: z.string().min(1, 'Informe data e hora'),
  duration_min: z.coerce.number().int().min(10).max(1440).default(60),
  meeting_point: optionalText(160),
  capacity: z.coerce.number().int().positive().optional().nullable(),
});
export type EventInput = z.input<typeof eventSchema>;

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Informe seu nome').max(80),
  city: optionalText(80),
  bio: optionalText(500),
  avatar_url: optionalText(500),
});
export type ProfileInput = z.input<typeof profileSchema>;

export function firstError(err: z.ZodError): string {
  return err.issues[0]?.message ?? 'Dados inválidos';
}
