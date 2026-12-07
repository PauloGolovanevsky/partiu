import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

type CookieList = { name: string; value: string; options: CookieOptions }[];
import type { Database, DB } from '@partiu/shared';
import { supabaseKey, supabaseUrl } from './supabase';

/** Cliente do servidor (Server Components / Route Handlers), com sessão via cookies. */
export async function supabaseServer(): Promise<DB> {
  const store = await cookies();
  return createServerClient<Database>(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: CookieList) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Chamado de um Server Component: o middleware cuida da renovação.
        }
      },
    },
  }) as unknown as DB;
}
