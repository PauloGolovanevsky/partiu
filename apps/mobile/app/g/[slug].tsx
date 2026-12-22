import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, RefreshControl, ScrollView, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  LEVEL_LABELS,
  ROLE_LABELS,
  WEEKDAYS,
  claimGroup,
  formatMembers,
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
  luzDaHora,
  luzDe,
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
import { Icon, SportIcon } from '../../src/components/Icon';
import { BotaoVou, LinhaTreino, quemVai } from '../../src/components/Treino';
import { Avatar, Button, Carregando, Detalhes, ErrorText, Foto, H, IconButton, Notice, Numero, Section, TextButton, Txt, Vazio } from '../../src/components/ui';
import { GUTTER, SobreFoto, useBarraClara, useColors } from '../../src/theme';

type Membership = { role: 'owner' | 'admin' | 'member'; status: 'active' | 'pending' } | null;
const SITE = 'https://partiu.app';

export default function GroupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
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

  useBarraClara(!!g);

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

  if (g === undefined)
    return (
      <View style={{ paddingTop: insets.top }}>
        <Carregando />
      </View>
    );
  if (g === null)
    return (
      <View style={{ padding: GUTTER, paddingTop: insets.top + GUTTER }}>
        <Vazio title="Grupo não encontrado" text={error || 'O link pode estar errado ou o grupo foi removido.'}>
          <Button label="Explorar grupos" onPress={() => router.replace('/explorar')} />
        </Vazio>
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
      Alert.prompt('Assumir grupo', 'Como podemos confirmar que você organiza este grupo? (ex.: seu @ no Instagram do grupo)', (msg) => send(msg ?? ''));
    } else {
      Alert.alert('Assumir grupo', 'Vamos entrar em contato pelo seu e-mail para confirmar que você organiza o grupo.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Enviar pedido', onPress: () => send('Pedido enviado pelo app Android') },
      ]);
    }
  }

  const luz = events[0] ? luzDe(events[0].starts_at) : schedules[0] ? luzDaHora(Number(schedules[0].start_time.slice(0, 2))) : 'dia';
  const papel = !g.is_claimed
    ? 'Este grupo foi cadastrado pela curadoria do Partiu e ainda não tem organizador.'
    : isActive
      ? membership!.role === 'member'
        ? null
        : `Você é ${ROLE_LABELS[membership!.role].toLowerCase()} deste grupo. Para editar agenda, membros e dados, use o painel em ${SITE.replace('https://', '')}.`
      : membership?.status === 'pending'
        ? 'Seu pedido está aguardando aprovação.'
        : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.fundo }}
      contentContainerStyle={{ gap: 40, paddingBottom: insets.bottom + 40 }}
      refreshControl={<RefreshControl refreshing={false} tintColor={colors.apoio} onRefresh={load} />}
    >
      <SobreFoto>
        <Topo>
          <Foto url={g.cover_url} luz={luz} style={{ position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: 400 }} />
          <LinearGradient pointerEvents="none" colors={['rgba(13,16,20,0.6)', 'rgba(13,16,20,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 130 }} />
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(13,16,20,0)', 'rgba(13,16,20,0.85)', '#0D1014']}
            locations={[0, 0.6, 0.96]}
            style={{ position: 'absolute', left: 0, right: 0, top: 160, height: 242 }}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: insets.top + 6 }}>
            <IconButton sobreFoto icon="caret-left" label="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.replace('/explorar'))} />
            <IconButton sobreFoto icon="export" label="Compartilhar grupo" onPress={() => Share.share({ message: `${g.name} no Partiu: ${SITE}/g/${g.slug}` })} />
          </View>
          <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
            <H size={g.name.length > 24 ? 34 : 42}>{g.name}</H>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <SportIcon slug={g.sport?.slug} size={22} />
              <Txt weight="semibold" style={{ flex: 1 }}>
                {[g.sport?.name, g.neighborhood, g.city].filter(Boolean).join(', ')}
              </Txt>
            </View>
            <Detalhes
              items={[
                g.is_claimed && formatMembers(g.member_count),
                LEVEL_LABELS[g.level].toLowerCase(),
                g.beginner_friendly && g.level !== 'iniciante' && 'aceita iniciantes',
                g.women_only && 'só mulheres',
                g.is_free ? 'gratuito' : g.price_info || 'pago',
                g.verified && 'verificado',
                g.is_demo && 'grupo de demonstração',
              ]}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              {g.is_claimed && !membership && <Button label={g.join_policy === 'approval' ? 'Pedir para entrar' : 'Entrar no grupo'} onPress={onJoin} loading={busy} style={{ flex: 1 }} />}
              {isActive && <Button label="Conversa" icon={<Icon name="chat-circle" size={22} color="#0D1014" />} onPress={() => router.push(`/chat/${g.id}`)} style={{ flex: 1 }} />}
              {whatsapp && <IconButton outline size={54} icon="whatsapp-logo" label="Abrir grupo no WhatsApp" onPress={() => Linking.openURL(whatsapp)} />}
            </View>
          </View>
        </Topo>
      </SobreFoto>

      {(papel || error) && (
        <Section>
          <ErrorText>{error}</ErrorText>
          {papel ? <Notice>{papel}</Notice> : null}
        </Section>
      )}

      <Section title="Próximos treinos" style={{ gap: 20 }}>
        {events.length === 0 && <Txt muted>Nenhum treino marcado ainda.</Txt>}
        {events.map((e) => (
          <LinhaTreino
            key={e.id}
            id={e.id}
            startsAt={e.starts_at}
            titulo={e.title}
            cancelado={e.cancelled}
            detalhe={`${quemVai(e.going_count, rsvps[e.id] === 'going')}${e.capacity ? `, ${e.capacity} vagas` : ''}`}
            direita={isActive && !e.cancelled ? <BotaoVou small startsAt={e.starts_at} status={rsvps[e.id]} lotado={e.capacity != null && e.going_count >= e.capacity} onPress={() => onRsvp(e, 'going')} /> : undefined}
          />
        ))}
      </Section>

      {g.description || g.pace_info ? (
        <Section title="Sobre">
          {g.description ? <Txt size={17}>{g.description}</Txt> : null}
          {g.pace_info ? (
            <Txt size={17}>
              <Txt size={17} weight="bold">
                Ritmo:{' '}
              </Txt>
              {g.pace_info}
            </Txt>
          ) : null}
        </Section>
      ) : null}

      {members.length > 0 && (
        <Section title="Quem treina aqui">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ gap: 16, paddingHorizontal: GUTTER }}>
            {members.slice(0, 30).map((m) => (
              <Pressable
                key={m.user_id}
                accessibilityRole="link"
                accessibilityLabel={`Perfil de ${m.profile?.full_name ?? 'atleta'}`}
                onPress={() => m.profile?.username && router.push(`/u/${m.profile.username}`)}
                style={{ alignItems: 'center', width: 64, gap: 6 }}
              >
                <Avatar name={m.profile?.full_name ?? '?'} url={m.profile?.avatar_url} size={60} />
                <Txt size={13} numberOfLines={1}>
                  {m.profile?.full_name?.split(' ')[0] || 'Atleta'}
                </Txt>
              </Pressable>
            ))}
          </ScrollView>
        </Section>
      )}

      {schedules.length > 0 && (
        <Section title="Toda semana">
          {schedules.map((sc) => (
            <View key={sc.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <View style={{ flex: 1 }}>
                <Txt weight="bold" size={17}>
                  {WEEKDAYS[sc.weekday]}
                </Txt>
                <Txt muted size={15}>
                  {sc.title}
                </Txt>
              </View>
              <Numero size={34}>{formatTime(sc.start_time)}</Numero>
            </View>
          ))}
        </Section>
      )}

      {(g.meeting_point || map) && (
        <Section title="Ponto de encontro">
          {g.meeting_point && <Txt size={17}>{g.meeting_point}</Txt>}
          {map && <Button label="Abrir no mapa" variant="outline" small icon={<Icon name="map-pin" size={20} />} onPress={() => Linking.openURL(map)} style={{ alignSelf: 'flex-start' }} />}
        </Section>
      )}

      {!g.is_claimed && (
        <Section title="Você organiza este grupo?">
          <Txt muted>Assuma o perfil para publicar a agenda e receber membros.</Txt>
          <Button label="Assumir este grupo" variant="outline" small onPress={onClaim} style={{ alignSelf: 'flex-start' }} />
        </Section>
      )}

      <Section style={{ gap: 0 }}>
        {ig && <TextButton label={`@${ig} no Instagram`} onPress={() => Linking.openURL(`https://instagram.com/${ig}`)} />}
        {membership && membership.role !== 'owner' && <TextButton label={membership.status === 'pending' ? 'Cancelar pedido' : 'Sair do grupo'} muted onPress={onLeave} />}
        {user && (
          <TextButton
            muted
            label="Denunciar grupo"
            onPress={() =>
              Alert.alert('Denunciar grupo', 'Quer denunciar este grupo por conteúdo ou comportamento inadequado?', [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Denunciar',
                  style: 'destructive',
                  onPress: () => reportGroup(supabase, g.id, user.id, 'Denúncia enviada pelo app').then(() => Alert.alert('Denúncia enviada. Obrigado.')).catch((e) => setError((e as Error).message)),
                },
              ])
            }
          />
        )}
      </Section>
    </ScrollView>
  );
}

const Topo = ({ children }: { children: ReactNode }) => (
  <View style={{ backgroundColor: '#0D1014', minHeight: 460, justifyContent: 'space-between', paddingBottom: 28 }}>{children}</View>
);
