import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Link, router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  formatRelativeDay,
  getHomeFeed,
  getWeekActivity,
  searchGroups,
  setRsvp,
  type GroupSearchResult,
  type ProfileStats,
} from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { Avatar, Button, Divider, H, Section, Txt } from '../../src/components/ui';
import { colors, fonts, radius } from '../../src/theme';

type FeedItem = Awaited<ReturnType<typeof getHomeFeed>>[number];
const WEEK = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']; // segunda → domingo
const WEEK_JS = [1, 2, 3, 4, 5, 6, 0];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

/** Início: semana, próximo treino, agenda dos seus grupos e sugestões. */
export default function Inicio() {
  const { user, profile } = useAuth();
  const [feed, setFeed] = useState<FeedItem[] | null>(null);
  const [week, setWeek] = useState<number[]>([]);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [suggested, setSuggested] = useState<GroupSearchResult[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const [f, w, st, sg] = await Promise.all([
      getHomeFeed(supabase, user.id, 7).catch(() => []),
      getWeekActivity(supabase, user.id).catch(() => []),
      supabase.rpc('get_profile_stats', { p_user: user.id }).then((r) => r.data as unknown as ProfileStats),
      searchGroups(supabase, { query: profile?.city ?? null, limit: 10 }).catch(() => []),
    ]);
    setFeed(f);
    setWeek(w);
    setStats(st);
    const mineIds = new Set(f.map((x) => x.group_id));
    setSuggested(sg.filter((g) => g.is_claimed && !mineIds.has(g.id)).slice(0, 6));
  }, [user, profile?.city]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.papel, padding: 24, gap: 16, justifyContent: 'center' }}>
        <H size={40}>Sua turma está te esperando</H>
        <Txt muted style={{ fontSize: 17 }}>
          Crie sua conta para entrar em grupos, confirmar presença e montar seu perfil de atleta.
        </Txt>
        <Button label="Criar conta grátis" onPress={() => router.push('/cadastro')} />
        <Button label="Já tenho conta" variant="outline" onPress={() => router.push('/entrar')} />
      </SafeAreaView>
    );
  }

  const next = feed?.find((e) => e.my_status === 'going') ?? null;
  const others = (feed ?? []).filter((e) => e.id !== next?.id);

  async function quickRsvp(e: FeedItem) {
    const status = e.my_status === 'going' ? null : 'going';
    setFeed((f) => f?.map((x) => (x.id === e.id ? { ...x, my_status: status, going_count: x.going_count + (status ? 1 : -1) } : x)) ?? null);
    await setRsvp(supabase, e.id, user!.id, status).catch(load);
    load();
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.papel }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 }}>
        <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 30, color: colors.asfalto }}>
          Partiu<Text style={{ color: colors.faixa }}>.</Text>
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Meu perfil" onPress={() => router.push('/voce')}>
          <Avatar name={profile?.full_name ?? '?'} url={profile?.avatar_url} size={36} />
        </Pressable>
      </View>
      <ScrollView
        style={{ backgroundColor: colors.concreto }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <Section>
          <H size={30}>
            {greeting()}, {profile?.full_name?.split(' ')[0] || 'atleta'}
          </H>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
            {WEEK.map((d, i) => {
              const js = WEEK_JS[i];
              const done = week.includes(js);
              const today = new Date().getDay() === js;
              return (
                <View key={i} style={{ alignItems: 'center', gap: 6 }}>
                  <Txt muted weight={today ? 'bold' : 'regular'} style={{ fontSize: 13, color: today ? colors.asfalto : colors.meioFio }}>
                    {d}
                  </Txt>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      backgroundColor: done ? colors.quadra : colors.papel,
                      borderWidth: done ? 0 : 1.5,
                      borderColor: today ? colors.asfalto : colors.linha,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {done && <Text style={{ color: '#fff', fontSize: 15 }}>✓</Text>}
                  </View>
                </View>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.faixaClaro, borderRadius: radius.sm, padding: 10 }}>
            <Text style={{ fontSize: 20 }}>🔥</Text>
            <Txt weight="semibold" style={{ flex: 1 }}>
              {stats?.week_streak
                ? `${stats.week_streak} semana${stats.week_streak > 1 ? 's' : ''} seguida${stats.week_streak > 1 ? 's' : ''} treinando em grupo`
                : 'Confirme um treino esta semana para começar sua sequência'}
            </Txt>
          </View>
        </Section>

        <Divider />

        <Section title="Seu próximo treino">
          {next ? (
            <Link href={`/e/${next.id}`} asChild>
              <Pressable style={{ backgroundColor: colors.asfalto, borderRadius: radius.md, padding: 16, gap: 6 }}>
                <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 34, color: colors.faixa }}>{formatRelativeDay(next.starts_at)}</Text>
                <Text style={{ fontFamily: fonts.display, fontSize: 22, color: '#fff' }}>
                  {next.group?.sport?.emoji} {next.group?.name}
                </Text>
                <Txt style={{ color: 'rgba(255,255,255,0.75)' }}>
                  {next.title}
                  {next.meeting_point ? ` · ${next.meeting_point}` : ''}
                </Txt>
                <Txt style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14 }}>
                  {next.going_count} confirmado{next.going_count === 1 ? '' : 's'}
                </Txt>
              </Pressable>
            </Link>
          ) : (
            <Txt muted>Nenhum treino confirmado nos próximos 7 dias. Escolha um abaixo ou explore novos grupos.</Txt>
          )}
        </Section>

        <Divider />

        <Section title="Esta semana nos seus grupos" action={others.length ? 'Agenda' : undefined} onAction={() => router.push('/agenda')}>
          {feed === null && <Txt muted>Carregando…</Txt>}
          {feed?.length === 0 && (
            <View style={{ gap: 10 }}>
              <Txt muted>Você ainda não está em nenhum grupo com treinos marcados.</Txt>
              <Button label="Explorar grupos" variant="outline" onPress={() => router.push('/explorar')} />
            </View>
          )}
          {others.map((e) => (
            <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.linha }}>
              <Text style={{ fontSize: 26 }}>{e.group?.sport?.emoji}</Text>
              <Link href={`/e/${e.id}`} asChild>
                <Pressable style={{ flex: 1 }}>
                  <Txt weight="bold" style={{ fontSize: 15 }}>
                    {formatRelativeDay(e.starts_at)}
                  </Txt>
                  <Txt numberOfLines={1} style={{ fontSize: 14 }}>
                    {e.group?.name}
                  </Txt>
                  <Txt muted style={{ fontSize: 13 }}>
                    {e.going_count} vão
                  </Txt>
                </Pressable>
              </Link>
              <Button small label={e.my_status === 'going' ? 'Vou ✓' : 'Vou'} variant={e.my_status === 'going' ? 'primary' : 'outline'} onPress={() => quickRsvp(e)} />
            </View>
          ))}
        </Section>

        {suggested.length > 0 && (
          <>
            <Divider />
            <Section title="Sugeridos para você" action="Ver todos" onAction={() => router.push('/explorar')}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {suggested.map((g) => (
                  <Link key={g.id} href={`/g/${g.slug}`} asChild>
                    <Pressable style={{ width: 200, borderRadius: radius.md, borderWidth: 1, borderColor: colors.linha, padding: 12, gap: 6, backgroundColor: colors.papel }}>
                      <Text style={{ fontSize: 28 }}>{g.sport_emoji}</Text>
                      <Txt weight="bold" numberOfLines={2} style={{ lineHeight: 20 }}>
                        {g.name}
                      </Txt>
                      <Txt muted numberOfLines={1} style={{ fontSize: 13 }}>
                        {g.neighborhood || g.city} · {g.member_count} membros
                      </Txt>
                    </Pressable>
                  </Link>
                ))}
              </ScrollView>
            </Section>
          </>
        )}
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}
