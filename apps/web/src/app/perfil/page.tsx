import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ROLE_LABELS, getAthleteProfile, getMyGroups, getProfileById, listSports } from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { ProfileEditor } from './ProfileEditor';

export const metadata: Metadata = { title: 'Meu perfil' };

export default async function PerfilPage() {
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect('/entrar?next=/perfil');
  const profile = await getProfileById(sb, user.id);
  if (!profile) redirect('/entrar');
  const [athlete, groups, sports] = await Promise.all([getAthleteProfile(sb, profile), getMyGroups(sb, user.id), listSports(sb)]);

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1fr_340px]">
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-5xl">Meu perfil</h1>
          <Link href={`/u/${profile.username}`} className="btn btn-ghost btn-sm">
            Ver como os outros veem
          </Link>
        </div>
        <ProfileEditor athlete={athlete} sports={sports} email={user.email ?? ''} />
      </section>
      <aside>
        <div className="flex items-baseline justify-between">
          <h2 className="text-3xl">Meus grupos</h2>
          <Link href="/criar" className="font-semibold text-quadra">
            Criar grupo
          </Link>
        </div>
        <ul className="mt-4 flex flex-col gap-2">
          {groups.length === 0 && (
            <li className="panel p-5">
              Você ainda não entrou em nenhum grupo.{' '}
              <Link href="/explorar" className="font-semibold text-quadra">
                Explorar grupos
              </Link>
            </li>
          )}
          {groups.map(
            (m) =>
              m.group && (
                <li key={m.group.id}>
                  <Link href={`/g/${m.group.slug}`} className="panel flex items-center gap-3 p-4 hover:border-asfalto">
                    <span className="text-2xl" aria-hidden>
                      {m.group.sport?.emoji}
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold">{m.group.name}</span>
                      <span className="text-sm text-meio-fio">
                        {m.status === 'pending' ? 'Aguardando aprovação' : ROLE_LABELS[m.role]}, {m.group.neighborhood || m.group.city}
                      </span>
                    </span>
                  </Link>
                </li>
              ),
          )}
        </ul>
      </aside>
    </div>
  );
}
