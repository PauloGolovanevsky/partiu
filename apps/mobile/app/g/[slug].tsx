import { useCallback, useEffect, useState } from 'react';
import { Image, Linking, Platform, Pressable, RefreshControl, ScrollView, Share, Text, View } from 'react-native';
import { Link, Stack, router, useLocalSearchParams } from 'expo-router';
import {
  LEVEL_LABELS,
  RSVP_LABELS,
  ROLE_LABELS,
  WEEKDAYS,
  claimGroup,
  formatMembers,
  formatRelativeDay,
  formatTime,
  getGroupBySlug,
  getGroupWhatsapp,
  getMembers,
  getMembership,
  getMyRsvps,
  getSchedules,
  getUpcomingEvents,
  joinGroup,
  leaveGroup,
  mapsUrl,
  normalizeInstagram,
  reportGroup,
  setRsvp,
  type GroupEvent,
  type GroupWithSport,
  type MemberWithProfile,
  type RsvpStatus,
  type Schedule,
} from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { Alert } from '../../src/lib/alert';
import { useAuth } from '../../src/lib/auth';
import { Avatar, Button, Card, Chip, ErrorText, H, Tag, Txt } from '../../src/components/ui';
import { colors } from '../../src/theme';

type Membership = { role: 'owner' | 'admin' | 'member'; status: 'active' | 'pending' } | null;
const SITE = 'https://partiu.app';

export default function GroupScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { user } = useAuth();
  const [g, setG] = useState<GroupWithSport | null | undefined>(undefined);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [events, setEvents] = useState<GroupEvent[]>([]);
  const [membership, setMembership] = useState<Membership>(null);
  const [rsvps, setRsvps] = useState<Record<string, RsvpStatus>>({});
  const [whatsapp, setWhatsapp] = useState<string | null>(null);
  const [members, setMembers] = useState<MemberWithProfile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const group = await getGroupBySlug(supabase, slug);
      setG(group);
      if (!group) return;
      const [sc, ev] = await Promise.all([getSchedules(supabase, group.id), getUpcomingEvents(supabase, group.id, 8)]);
      setSchedules(sc);
      setEvents(ev);
      getMembers(supabase, group.id).then((m) => setMembers(m.filter((x) => x.status === 'active'))).catch(() => {});
      if (user) {
        const m = await getMembership(supabase, group.id, user.id);
        setMembership(m ? { role: m.role, status: m.status } : null);
        if (m?.status === 'active') {
          setWhatsapp(await getGroupWhatsapp(supabase, group.id));
          setRsvps(await getMyRsvps(supabase, user.id, ev.map((e) => e.id)));
        }
      } else {
        setMembership(null);
      }
    } catch (e) {
      setError((e as Error).message);
      setG((prev) => prev ?? null);
    }
  }, [slug, user]);

  useEffect(() => {
    load();
  }, [load]);

  if (g === undefined) return <Txt style={{ padding: 24 }} muted>Carregando…</Txt>;
  if (g === null)
    return (
      <View style={{ padding: 24, gap: 12 }}>
        <H>Grupo não encontrado</H>
        <ErrorText>{error}</ErrorText>
      </View>
    );

  const isActive = membership?.status === 'active';
  const ig = normalizeInstagram(g.instagram);
  const map = mapsUrl(g.lat, g.lng, g.meeting_point ? `${g.meeting_point}, ${g.city}` : null);

  async function onJoin() {
    if (!user) return router.push('/entrar');
    setBusy(true);
    setError('');
    try {
      await joinGroup(supabase, g!.id);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function onLeave() {
    Alert.alert('Sair do grupo?', g!.name, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          try {
            await leaveGroup(supabase, g!.id);
            setWhatsapp(null);
            setRsvps({});
            await load();
          } catch (e) {
            setError((e as Error).message);
          }
        },
      },
    ]);
  }

  async function onRsvp(ev: GroupEvent, st: RsvpStatus) {
    if (!user) return;
    const next = rsvps[ev.id] === st ? null : st;
    try {
      await setRsvp(supabase, ev.id, user.id, next);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function onClaim() {
    if (!user) return router.push('/entrar');
    const send = async (msg: string) => {
      try {
        await claimGroup(supabase, g!.id, user.id, msg);
        Alert.alert('Pedido enviado', 'Vamos confirmar com você e liberar o painel do organizador.');
      } catch (e) {
        setError((e as Error).message);
      }
    };
    if (Platform.OS === 'ios') {
      Alert.prompt('Reivindicar grupo', 'Como podemos confirmar que você organiza este grupo? (ex.: seu @ no Instagram do grupo)', (msg) => send(msg ?? ''));
    } else {
      Alert.alert('Reivindicar grupo', 'Vamos entrar em contato pelo seu e-mail para confirmar que você organiza o grupo.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Enviar pedido', onPress: () => send('Pedido enviado pelo app Android') },
      ]);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Pressable accessibilityLabel="Compartilhar grupo" onPress={() => Share.share({ message: `${g.name} no Partiu: ${SITE}/g/${g.slug}` })}>
              <Txt weight="semibold" style={{ color: colors.quadra }}>
                Compartilhar
              </Txt>
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {g.cover_url && <Image source={{ uri: g.cover_url }} style={{ width: '100%', height: 190 }} />}
        <View style={{ padding: 16, gap: 16 }}>
          <View style={{ gap: 6 }}>
            <Txt weight="semibold" style={{ color: colors.quadra }}>
              {g.sport?.emoji} {g.sport?.name}
            </Txt>
            <H size={38}>{g.name}</H>
            <Txt muted>{[g.neighborhood, g.city, g.state].filter(Boolean).join(', ')}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              <Tag label={LEVEL_LABELS[g.level]} />
              {g.beginner_friendly && <Tag label="Aceita iniciantes" />}
              {g.women_only && <Tag label="Só mulheres" />}
              <Tag label={g.is_free ? 'Gratuito' : g.price_info || 'Pago'} />
              {g.verified && <Tag label="Verificado" tone="green" />}
              {g.is_demo && <Tag label="Demonstração" tone="yellow" />}
            </View>
          </View>

          <Card style={{ gap: 12 }}>
            <View>
              <H size={24}>{g.is_claimed ? formatMembers(g.member_count) : 'Sem organizador ainda'}</H>
              <Txt muted style={{ fontSize: 14 }}>
                {!g.is_claimed
                  ? 'Cadastrado pela curadoria do Partiu.'
                  : isActive
                    ? `Você é ${ROLE_LABELS[membership!.role].toLowerCase()} deste grupo.`
                    : membership?.status === 'pending'
                      ? 'Seu pedido está aguardando aprovação.'
                      : 'Entre para confirmar presença e conversar com a turma.'}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {g.is_claimed && !membership && (
                <Button label={g.join_policy === 'approval' ? 'Pedir para entrar' : 'Entrar no grupo'} onPress={onJoin} loading={busy} />
              )}
              {isActive && <Button label="Conversa" variant="ghost" onPress={() => router.push(`/chat/${g.id}`)} />}
              {whatsapp && <Button label="WhatsApp" variant="faixa" onPress={() => Linking.openURL(whatsapp)} />}
              {membership && membership.role !== 'owner' && (
                <Button label={membership.status === 'pending' ? 'Cancelar pedido' : 'Sair'} variant="ghost" onPress={onLeave} />
              )}
            </View>
            {(membership?.role === 'owner' || membership?.role === 'admin') && (
              <Txt muted style={{ fontSize: 13 }}>
                Para editar a agenda, membros e dados, use o painel em {SITE.replace('https://', '')}.
              </Txt>
            )}
          </Card>
          <ErrorText>{error}</ErrorText>

          {members.length > 0 && (
            <View style={{ gap: 8 }}>
              <H size={26}>Quem treina aqui</H>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
                {members.slice(0, 30).map((m) => (
                  <Pressable
                    key={m.user_id}
                    accessibilityRole="link"
                    accessibilityLabel={`Perfil de ${m.profile?.full_name ?? 'atleta'}`}
                    onPress={() => m.profile?.username && router.push(`/u/${m.profile.username}`)}
                    style={{ alignItems: 'center', width: 64, gap: 4 }}
                  >
                    <Avatar name={m.profile?.full_name ?? '?'} url={m.profile?.avatar_url} size={52} />
                    <Txt numberOfLines={1} style={{ fontSize: 12 }}>
                      {m.profile?.full_name?.split(' ')[0] || 'Atleta'}
                    </Txt>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {!g.is_claimed && (
            <Card style={{ gap: 8, borderStyle: 'dashed', borderWidth: 2 }}>
              <H size={22}>Você organiza este grupo?</H>
              <Txt muted>Reivindique o perfil para publicar a agenda e receber membros.</Txt>
              <Button label="Reivindicar grupo" variant="ghost" small onPress={onClaim} style={{ alignSelf: 'flex-start' }} />
            </Card>
          )}

          {g.description ? (
            <View style={{ gap: 6 }}>
              <H size={26}>Sobre</H>
              <Txt>{g.description}</Txt>
              {g.pace_info ? (
                <Txt>
                  <Txt weight="bold">Ritmo: </Txt>
                  {g.pace_info}
                </Txt>
              ) : null}
            </View>
          ) : null}

          <View style={{ gap: 8 }}>
            <H size={26}>Próximos encontros</H>
            {events.length === 0 && <Txt muted>Nenhum encontro marcado ainda.</Txt>}
            {events.map((e) => (
              <Card key={e.id} style={{ gap: 8, opacity: e.cancelled ? 0.6 : 1 }}>
                <Link href={`/e/${e.id}`} asChild>
                  <Pressable>
                    <H size={22}>{formatRelativeDay(e.starts_at)}</H>
                    <Txt weight="semibold">{e.title}</Txt>
                    <Txt muted style={{ fontSize: 14 }}>
                      {e.cancelled ? 'Cancelado' : `${e.going_count} confirmado${e.going_count === 1 ? '' : 's'}${e.capacity ? ` de ${e.capacity}` : ''}`}
                    </Txt>
                  </Pressable>
                </Link>
                {isActive && !e.cancelled && (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {(['going', 'maybe', 'not_going'] as const).map((st) => (
                      <Chip key={st} label={RSVP_LABELS[st]} active={rsvps[e.id] === st} onPress={() => onRsvp(e, st)} />
                    ))}
                  </View>
                )}
              </Card>
            ))}
          </View>

          <Card style={{ gap: 6 }}>
            <H size={24}>Agenda fixa</H>
            {schedules.length === 0 && <Txt muted>Sem horário fixo.</Txt>}
            {schedules.map((sc) => (
              <View key={sc.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
                <View>
                  <Txt weight="bold">{WEEKDAYS[sc.weekday]}</Txt>
                  <Txt muted style={{ fontSize: 13 }}>
                    {sc.title}
                  </Txt>
                </View>
                <H size={24}>{formatTime(sc.start_time)}</H>
              </View>
            ))}
          </Card>

          {(g.meeting_point || map) && (
            <Card style={{ gap: 8 }}>
              <H size={24}>Ponto de encontro</H>
              {g.meeting_point && <Txt>{g.meeting_point}</Txt>}
              {map && <Button label="Abrir no mapa" variant="ghost" small onPress={() => Linking.openURL(map)} style={{ alignSelf: 'flex-start' }} />}
            </Card>
          )}

          {ig && (
            <Pressable onPress={() => Linking.openURL(`https://instagram.com/${ig}`)}>
              <Txt weight="semibold" style={{ color: colors.quadra }}>
                Instagram: @{ig}
              </Txt>
            </Pressable>
          )}

          {user && (
            <Pressable
              onPress={() =>
                Alert.alert('Denunciar grupo', 'Quer denunciar este grupo por conteúdo ou comportamento inadequado?', [
                  { text: 'Cancelar', style: 'cancel' },
                  {
                    text: 'Denunciar',
                    style: 'destructive',
                    onPress: () => reportGroup(supabase, g.id, user.id, 'Denúncia enviada pelo app').then(() => Alert.alert('Denúncia enviada. Obrigado.')),
                  },
                ])
              }
            >
              <Text style={{ color: colors.meioFio, textDecorationLine: 'underline' }}>Denunciar este grupo</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </>
  );
}
