import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Link, router, useLocalSearchParams } from 'expo-router';
import {
  RSVP_LABELS,
  checkIn,
  formatEventDate,
  getAttendees,
  getEvent,
  getMembership,
  setRsvp,
  type EventWithGroup,
  type RsvpStatus,
} from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { Avatar, Card, Chip, ErrorText, H, Tag, Txt } from '../../src/components/ui';
import { colors } from '../../src/theme';

type Attendee = Awaited<ReturnType<typeof getAttendees>>[number];

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [ev, setEv] = useState<EventWithGroup | null>(null);
  const [att, setAtt] = useState<Attendee[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState('');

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

  if (!ev) return <View style={{ padding: 24 }}>{error ? <ErrorText>{error}</ErrorText> : <Txt muted>Carregando…</Txt>}</View>;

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

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      {ev.group && (
        <Link href={`/g/${ev.group.slug}`}>
          <Txt weight="semibold" style={{ color: colors.quadra }}>
            {ev.group.sport?.emoji} {ev.group.name}
          </Txt>
        </Link>
      )}
      <H size={36}>{ev.title}</H>
      <H size={26} style={{ color: colors.quadra }}>
        {formatEventDate(ev.starts_at)}
      </H>
      {ev.cancelled && <ErrorText>Este encontro foi cancelado.</ErrorText>}
      {ev.meeting_point && <Txt>Encontro: {ev.meeting_point}</Txt>}
      {ev.description && <Txt>{ev.description}</Txt>}

      {!ev.cancelled && (
        <Card style={{ gap: 10 }}>
          {!user ? (
            <Link href="/entrar">
              <Txt weight="semibold" style={{ color: colors.quadra }}>
                Entre para confirmar presença
              </Txt>
            </Link>
          ) : !role ? (
            <Txt>Entre no grupo para confirmar presença.</Txt>
          ) : (
            <>
              <Txt weight="semibold">Você vai?</Txt>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(['going', 'maybe', 'not_going'] as const).map((st) => (
                  <Chip key={st} label={st === 'going' && full ? 'Lotado' : RSVP_LABELS[st]} active={mine === st} disabled={st === 'going' && full} onPress={() => rsvp(st)} />
                ))}
              </View>
            </>
          )}
          <ErrorText>{error}</ErrorText>
        </Card>
      )}

      <H size={26}>
        {going.length} confirmado{going.length === 1 ? '' : 's'}
        {ev.capacity ? ` de ${ev.capacity}` : ''}
      </H>
      {going.map((a) => (
        <View key={a.user_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable
            accessibilityRole="link"
            onPress={() => a.profile?.username && router.push(`/u/${a.profile.username}`)}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
          >
            <Avatar name={a.profile?.full_name ?? '?'} url={a.profile?.avatar_url} />
            <Txt weight="semibold" style={{ flex: 1 }}>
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
            a.checked_in_at && <Tag label="Presente" tone="green" />
          )}
        </View>
      ))}
    </ScrollView>
  );
}
