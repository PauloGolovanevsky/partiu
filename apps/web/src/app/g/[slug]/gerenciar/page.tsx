import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getGroupBySlug, getGroupWhatsapp, getMembership, listSports } from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { ManageGroup } from './ManageGroup';

export const metadata: Metadata = { title: 'Gerenciar grupo' };

export default async function GerenciarPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect(`/entrar?next=/g/${slug}/gerenciar`);
  const group = await getGroupBySlug(sb, slug);
  if (!group) notFound();
  const me = await getMembership(sb, group.id, user.id);
  if (!me || me.status !== 'active' || me.role === 'member') redirect(`/g/${slug}`);
  const [sports, whatsapp] = await Promise.all([listSports(sb), getGroupWhatsapp(sb, group.id)]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <a href={`/g/${slug}`} className="font-semibold text-quadra">
        Voltar para o grupo
      </a>
      <h1 className="mt-2 text-5xl">Gerenciar {group.name}</h1>
      <ManageGroup group={group} sports={sports} whatsapp={whatsapp} isOwner={me.role === 'owner'} userId={user.id} />
    </div>
  );
}
