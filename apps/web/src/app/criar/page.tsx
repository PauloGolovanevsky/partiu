import type { Metadata } from 'next';
import { listSports } from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { CreateGroup } from './CreateGroup';

export const metadata: Metadata = { title: 'Criar grupo' };

export default async function CriarPage() {
  const sports = await listSports(await supabaseServer());
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-5xl">Cadastrar um grupo</h1>
      <p className="mt-2 max-w-xl text-meio-fio">
        Conte como é o treino, onde e quando vocês se encontram. Você vira o organizador e pode convidar outros admins depois.
      </p>
      <div className="mt-8">
        <CreateGroup sports={sports} />
      </div>
    </div>
  );
}
