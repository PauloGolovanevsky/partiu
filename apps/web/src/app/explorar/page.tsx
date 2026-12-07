import type { Metadata } from 'next';
import { Suspense } from 'react';
import { listSports } from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { Explorer } from './Explorer';

export const metadata: Metadata = {
  title: 'Explorar grupos',
  description: 'Encontre grupos de corrida, pedal e outras modalidades perto de você.',
};

export default async function ExplorarPage() {
  const sb = await supabaseServer();
  const sports = await listSports(sb).catch(() => []);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-5xl">Explorar grupos</h1>
      <Suspense>
        <Explorer sports={sports} />
      </Suspense>
    </div>
  );
}
