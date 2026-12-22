import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  RSVP_LABELS,
  checkIn,
  getAttendees,
  getEvent,
  getMembership,
  setRsvp,
  type EventWithGroup,
  type RsvpStatus,
} from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { BotaoVou, HeroTreino } from '../../src/components/Treino';
import { Avatar, Button, Carregando, Chip, ErrorText, IconButton, Section, Txt } from '../../src/components/ui';
import { GUTTER, useBarraClara, useColors } from '../../src/theme';

type Attendee = Awaited<ReturnType<typeof getAttendees>>[number];

export default function EventScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [ev, setEv] = useState<EventWithGroup | null>(null);
  const [att, setAtt] = useState<Attendee[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState('');

  useBarraClara(!!ev);

  const load = useCallback(async () => {
    try {
      const e = await getEvent(supabase, id);
      setEv(e);
      setAtt(await getAttendees(supabase, id));
      if (e && user) {
        const m = await getMembership(supabase, e.group_id, user.id);
        setRole(m?.status === 'active' ? m.role : null);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, user]);

  useEffect(() => {
    load();
  }, [load]);

  if (!ev) return <View style={{ paddingTop: insets.top }}>{error ? <View style={{ padding: GUTTER }}><ErrorText>{error}</ErrorText></View> : <Carregando />}</View>;

  const mine = att.find((a) => a.user_id === user?.id)?.status;
  const going = att.filter((a) => a.status === 'going');
  const isAdmin = role === 'owner' || role === 'admin';
  const full = ev.capacity != null && going.length >= ev.capacity && mine !== 'going';

  async function rsvp(st: RsvpStatus) {
    if (!user) return;
    try {
      await setRsvp(supabase, id, user.id, mine === st ? null : st);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const topo = (
    <View style={{ paddingHorizontal: 12, paddingTop: insets.top + 6 }}>
      <IconButton sobreFoto icon="caret-left" label="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.fundo }} contentContainerStyle={{ gap: 32, paddingBottom: insets.bottom + 40 }}>
      <HeroTreino startsAt={ev.starts_at} cover={null} topo={topo} titulo={[ev.group?.name, ev.title].filter(Boolean).join(', ')} lugar={ev.meeting_point}>
        {ev.cancelled ? (
          <ErrorText>Este encontro foi cancelado.</ErrorText>
        ) : !user ? (
          <Button label="Entrar para confirmar presença" onPress={() => router.push('/entrar')} />
        ) : !role ? (
          <Button label="Conhecer o grupo" onPress={() => ev.group && router.push(`/g/${ev.group.slug}`)} />
        ) : (
          <View style={{ gap: 10 }}>
            <BotaoVou startsAt={ev.starts_at} status={mine} lotado={full} onPress={() => rsvp('going')} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {(['maybe', 'not_going'] as const).map((st) => (
                <Button key={st} small label={RSVP_LABELS[st]} variant={mine === st ? 'primary' : 'outline'} pressed={mine === st} onPress={() => rsvp(st)} style={{ flex: 1 }} />
              ))}
            </View>
          </View>
        )}
        <ErrorText>{error}</ErrorText>
      </HeroTreino>

      {ev.description ? (
        <Section title="Sobre o treino">
          <Txt size={17}>{ev.description}</Txt>
        </Section>
      ) : null}

      <Section title={going.length === 0 ? 'Ninguém confirmou ainda' : `${going.length === 1 ? '1 pessoa vai' : `${going.length} pessoas vão`}${ev.capacity ? `, de ${ev.capacity} vagas` : ''}`}>
        {going.length === 0 && !ev.cancelled ? <Txt muted>Confirme e puxe a turma.</Txt> : null}
        {going.map((a) => (
          <View key={a.user_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              accessibilityRole="link"
              onPress={() => a.profile?.username && router.push(`/u/${a.profile.username}`)}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48 }}
            >
              <Avatar name={a.profile?.full_name ?? '?'} url={a.profile?.avatar_url} size={44} />
              <Txt weight="semibold" size={17} style={{ flex: 1 }} numberOfLines={1}>
                {a.profile?.full_name || 'Atleta'}
              </Txt>
            </Pressable>
            {isAdmin ? (
              <Chip
                label={a.checked_in_at ? 'Presente' : 'Marcar presença'}
                active={!!a.checked_in_at}
                onPress={() => checkIn(supabase, id, a.user_id, !a.checked_in_at).then(load).catch((e) => setError(e.message))}
              />
            ) : (
              a.checked_in_at && (
                <Txt muted size={15}>
                  Presente
                </Txt>
              )
            )}
          </View>
        ))}
      </Section>
    </ScrollView>
  );
}
