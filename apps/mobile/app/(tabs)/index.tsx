import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { getHomeFeed, searchGroups, setRsvp, type GroupSearchResult, type ProfileStats } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { Alert } from '../../src/lib/alert';
import { Wordmark } from '../../src/components/Icon';
import { GraficoSemana } from '../../src/components/Graficos';
import { BotaoVou, HeroTreino, LinhaTreino, quemVai } from '../../src/components/Treino';
import { Button, Carregando, GroupCard, IconButton, Section, Txt, Vazio } from '../../src/components/ui';
import { GUTTER, useBarraClara, useColors } from '../../src/theme';

type FeedItem = Awaited<ReturnType<typeof getHomeFeed>>[number];

/** Início: o próximo treino em destaque, a semana dos seus grupos e o que há por perto. */
export default function Inicio() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuth();
  const [feed, setFeed] = useState<FeedItem[] | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [suggested, setSuggested] = useState<GroupSearchResult[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const [f, st, sg] = await Promise.all([
      getHomeFeed(supabase, user.id, 7).catch(() => []),
      supabase.rpc('get_profile_stats', { p_user: user.id }).then((r) => r.data as unknown as ProfileStats),
      searchGroups(supabase, { query: profile?.city ?? null, limit: 10 }).catch(() => []),
    ]);
    setFeed(f);
    setStats(st);
    const mine = new Set(f.map((x) => x.group_id));
    setSuggested(sg.filter((g) => g.is_claimed && !mine.has(g.id)).slice(0, 5));
  }, [user, profile?.city]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // primeiro o que você confirmou; sem confirmação, o próximo que ainda dá para ir
  const next = feed?.find((e) => e.my_status === 'going') ?? feed?.find((e) => e.my_status !== 'not_going') ?? null;
  useBarraClara(!!next);

  if (!user) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.fundo, padding: GUTTER, justifyContent: 'center' }}>
        <Vazio title="Seu próximo treino aparece aqui" text="Crie sua conta para entrar em grupos, confirmar presença e montar seu perfil.">
          <Button label="Criar conta ou entrar" onPress={() => router.push('/cadastro')} />
          <Button label="Explorar grupos" variant="outline" onPress={() => router.push('/explorar')} />
        </Vazio>
      </SafeAreaView>
    );
  }

  async function toggleRsvp(e: FeedItem) {
    const status = e.my_status === 'going' ? null : 'going';
    setFeed((f) => f?.map((x) => (x.id === e.id ? { ...x, my_status: status, going_count: Math.max(0, x.going_count + (status ? 1 : -1)) } : x)) ?? null);
    try {
      await setRsvp(supabase, e.id, user!.id, status);
    } catch (err) {
      Alert.alert('Não foi possível responder', (err as Error).message);
    }
    load();
  }

  const topo = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: GUTTER, paddingRight: 16, paddingTop: insets.top + 8 }}>
      <Wordmark />
      <IconButton icon="calendar-blank" label="Sua agenda" sobreFoto={!!next} onPress={() => router.push('/agenda')} />
    </View>
  );
  const others = (feed ?? []).filter((e) => e.id !== next?.id && e.my_status !== 'not_going').slice(0, 4);
  const streak = stats?.week_streak ?? 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.fundo }}
      contentContainerStyle={{ gap: 40, paddingBottom: 40 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.apoio}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      {next ? (
        <HeroTreino
          startsAt={next.starts_at}
          topo={topo}
          titulo={[next.group?.name, next.title].filter(Boolean).join(', ')}
          lugar={next.meeting_point}
          onPress={() => router.push(`/e/${next.id}`)}
        >
          <Txt weight="semibold" size={15}>
            {quemVai(next.going_count, next.my_status === 'going')}
          </Txt>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <BotaoVou startsAt={next.starts_at} status={next.my_status} lotado={next.capacity != null && next.going_count >= next.capacity} onPress={() => toggleRsvp(next)} style={{ flex: 1 }} />
            <IconButton icon="chat-circle" label="Abrir conversa do grupo" outline size={54} onPress={() => router.push(`/chat/${next.group_id}`)} />
          </View>
        </HeroTreino>
      ) : (
        <View style={{ gap: 40 }}>
          {topo}
          {feed === null ? (
            <Carregando />
          ) : (
            <Section>
              <Vazio title="Nenhum treino nos próximos dias" text="Entre em um grupo e os encontros dele aparecem aqui, com hora e lugar.">
                <Button label="Explorar grupos" onPress={() => router.push('/explorar')} />
                <Button label="Criar um grupo" variant="outline" onPress={() => router.push('/criar')} />
              </Vazio>
            </Section>
          )}
        </View>
      )}

      {!!feed?.length && (
        <Section title="Sua semana" action="Agenda" onAction={() => router.push('/agenda')}>
          <GraficoSemana items={feed} onPress={(id) => router.push(`/e/${id}`)} />
          {streak > 0 && (
            <Txt weight="semibold">
              {streak === 1 ? 'Você treinou em turma esta semana.' : `${streak} semanas seguidas treinando em turma.`}
            </Txt>
          )}
        </Section>
      )}

      {others.length > 0 && (
        <Section title="Também nos seus grupos" style={{ gap: 20 }}>
          {others.map((e) => (
            <LinhaTreino
              key={e.id}
              id={e.id}
              startsAt={e.starts_at}
              titulo={e.group?.name ?? e.title}
              detalhe={quemVai(e.going_count, e.my_status === 'going')}
              direita={<BotaoVou small startsAt={e.starts_at} status={e.my_status} lotado={e.capacity != null && e.going_count >= e.capacity} onPress={() => toggleRsvp(e)} />}
            />
          ))}
        </Section>
      )}

      {suggested.length > 0 && (
        <Section title={profile?.city ? `Grupos em ${profile.city}` : 'Grupos para conhecer'} action="Ver todos" onAction={() => router.push('/explorar')} style={{ gap: 20 }}>
          {suggested.map((g) => (
            <GroupCard key={g.id} g={g} />
          ))}
        </Section>
      )}
    </ScrollView>
  );
}
