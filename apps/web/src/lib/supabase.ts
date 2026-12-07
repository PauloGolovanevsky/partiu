import { createBrowserClient } from '@supabase/ssr';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, type Database, type DB } from '@partiu/shared';

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || SUPABASE_URL;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY;

let browserClient: DB | undefined;

/** Cliente do navegador (singleton). */
export function supabaseBrowser(): DB {
  if (!browserClient) browserClient = createBrowserClient<Database>(supabaseUrl, supabaseKey) as unknown as DB;
  return browserClient;
}
