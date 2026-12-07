import Link from 'next/link';
import { listSports } from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { DeparturesBoard, type Departure } from '@/components/DeparturesBoard';
import { HomeSearch } from '@/components/HomeSearch';

export const revalidate = 60;

export default async function Home() {
  const sb = await supabaseServer();
  const [sports, departuresRes] = await Promise.all([
    listSports(sb).catch(() => []),
    sb
      .from('events')
      .select('id, starts_at, title, meeting_point, going_count, group:groups!inner(name, slug, neighborhood, city, is_public, sport:sports(emoji))')
      .eq('cancelled', false)
      .eq('group.is_public', true)
      .gte('starts_at', new Date().toISOString())
      .order('starts_at')
      .limit(7),
  ]);
  const departures = (departuresRes.data ?? []) as unknown as Departure[];
  const featured = sports.filter((s) => s.featured);
  const others = sports.filter((s) => !s.featured && s.slug !== 'outros');

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-start gap-10 px-4 pb-16 pt-10 md:grid-cols-[1.1fr_1fr] md:pt-16">
        <div className="max-w-xl">
          <h1 className="text-[clamp(2.8rem,7vw,5rem)] font-extrabold">Tem gente treinando perto de você. Partiu junto?</h1>
          <p className="mt-5 max-w-lg text-lg text-meio-fio">
            Grupos de corrida, pedal, trilha, beach tennis e mais. Veja dia, horário e ritmo de cada turma, confirme presença e apareça no próximo treino.
          </p>
          <HomeSearch sports={sports} />
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Modalidades em destaque">
            {featured.map((s) => (
              <li key={s.id}>
                <Link href={`/explorar?modalidade=${s.slug}`} className="chip hover:border-asfalto">
                  <span aria-hidden>{s.emoji}</span> {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <DeparturesBoard items={departures} />
      </section>

      <section className="border-y border-linha bg-papel">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-3">
          <div>
            <h2 className="text-3xl">Ache pela sua rotina</h2>
            <p className="mt-2 text-meio-fio">Filtre por modalidade, distância, dia da semana e nível. Tem grupo que aceita iniciante, grupo só de mulheres e grupo gratuito.</p>
          </div>
          <div>
            <h2 className="text-3xl">Chegue sabendo o combinado</h2>
            <p className="mt-2 text-meio-fio">Ponto de encontro no mapa, pace ou ritmo do grupo e quem mais confirmou. Nada de entrar num grupo de WhatsApp às cegas.</p>
          </div>
          <div>
            <h2 className="text-3xl">Volte na semana seguinte</h2>
            <p className="mt-2 text-meio-fio">A agenda recorrente do grupo aparece na sua agenda. Confirme com um toque e converse com a turma pelo app.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-4xl">Todas as modalidades</h2>
        <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {[...featured, ...others].map((s) => (
            <li key={s.id}>
              <Link href={`/explorar?modalidade=${s.slug}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium hover:bg-papel">
                <span className="text-xl" aria-hidden>
                  {s.emoji}
                </span>
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-8 rounded-3xl bg-quadra p-8 text-white md:grid-cols-[1.4fr_1fr] md:p-12">
          <div>
            <h2 className="text-4xl md:text-5xl">Organiza um grupo? Traga a turma.</h2>
            <p className="mt-3 max-w-xl text-white/80">
              Cadastre seu grupo de graça. Publique a agenda fixa uma vez, acompanhe quem confirmou em cada treino e receba gente nova sem perder o controle do seu grupo de WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Link href="/criar" className="btn btn-faixa">
              Cadastrar meu grupo
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
