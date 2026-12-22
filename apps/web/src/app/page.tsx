import Link from 'next/link';
import { listSports } from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { DeparturesBoard, type Departure } from '@/components/DeparturesBoard';
import { HomeSearch } from '@/components/HomeSearch';
import { SportIcon } from '@/components/Icon';

export const revalidate = 60;

export default async function Home() {
  const sb = await supabaseServer();
  const [sports, departuresRes] = await Promise.all([
    listSports(sb).catch(() => []),
    sb
      .from('events')
      .select('id, starts_at, title, meeting_point, going_count, group:groups!inner(name, slug, neighborhood, city, is_public, sport:sports(slug))')
      .eq('cancelled', false)
      .eq('group.is_public', true)
      .gte('starts_at', new Date().toISOString())
      .order('starts_at')
      .limit(8),
  ]);
  const departures = (departuresRes.data ?? []) as unknown as Departure[];
  const featured = sports.filter((s) => s.featured);
  const others = sports.filter((s) => !s.featured && s.slug !== 'outros');

  return (
    <>
      <section className="hero sobre-foto min-h-[680px] pt-24 md:min-h-[760px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/fotos/entrada.jpg" alt="Corredores esperando o sinal abrir numa esquina, à noite" className="object-[50%_62%]" />
        <div className="mx-auto w-full max-w-6xl px-5 pb-10">
          <h1 className="max-w-[12ch] text-[clamp(2.9rem,7.5vw,5.6rem)]">Tem turma saindo perto de você</h1>
          <p className="mt-5 max-w-xl text-xl">Grupos de corrida, pedal, trilha e mais de 25 esportes, com dia, hora e lugar marcados.</p>
          <HomeSearch sports={sports} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <h2 className="text-4xl">Próximas saídas</h2>
        <DeparturesBoard items={departures} />
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-24">
        <h2 className="text-4xl">Escolha seu esporte</h2>
        <ul className="mt-8 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          {[...featured, ...others].map((s) => (
            <li key={s.id}>
              <Link href={`/explorar?modalidade=${s.slug}`} className="flex min-h-14 items-center gap-4 text-lg font-semibold hover:underline">
                <SportIcon slug={s.slug} size={28} />
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-24 md:grid-cols-[1fr_1.4fr] md:gap-20">
        <h2 className="text-4xl">Você chega sabendo o combinado</h2>
        <div className="flex flex-col gap-5 text-xl leading-relaxed text-apoio">
          <p>Cada grupo mostra o ponto de encontro no mapa, o ritmo e quem mais confirmou. Dá para filtrar por dia, distância e nível, ou ver só grupos que aceitam iniciantes, só de mulheres ou gratuitos.</p>
          <p>Confirme com um toque. O treino entra na sua agenda e volta na semana seguinte.</p>
        </div>
      </section>

      <section className="hero sobre-foto mt-24 min-h-[520px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/fotos/entardecer.jpg" alt="" />
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-5 px-5 py-14">
          <h2 className="max-w-[14ch] text-[clamp(2.4rem,5vw,4rem)]">Organiza um grupo? Traga a turma</h2>
          <p className="max-w-xl text-lg">Cadastre de graça, publique a agenda uma vez e veja quem confirmou em cada treino. O grupo de WhatsApp continua seu.</p>
          <Link href="/criar" className="btn btn-primary">
            Cadastrar meu grupo
          </Link>
        </div>
      </section>
    </>
  );
}
