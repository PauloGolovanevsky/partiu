import type { Enums } from './database.types';

export const APP_NAME = 'Partiu';
export const APP_TAGLINE = 'Encontre sua turma para treinar.';

export const SUPABASE_URL = 'https://oiafsflyenaagsfxsill.supabase.co';
/** Chave publicável (pode ficar no cliente; o acesso é protegido por RLS). */
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_CHD6_a-i6BAD01vG5JcofA_OAWjdLRI';

export const LEVEL_LABELS: Record<Enums<'skill_level'>, string> = {
  todos: 'Todos os níveis',
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

export const LEVELS = Object.keys(LEVEL_LABELS) as Enums<'skill_level'>[];

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const;
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

export const RSVP_LABELS: Record<Enums<'rsvp_status'>, string> = {
  going: 'Vou',
  maybe: 'Talvez',
  not_going: 'Não vou',
};

export const ROLE_LABELS: Record<Enums<'member_role'>, string> = {
  owner: 'Organizador',
  admin: 'Admin',
  member: 'Membro',
};

export const RADIUS_OPTIONS = [5, 10, 25, 50, 100] as const;

/** Centro padrão quando o usuário não compartilha a localização (São Paulo). */
export const DEFAULT_CENTER = { lat: -23.5505, lng: -46.6333 };
