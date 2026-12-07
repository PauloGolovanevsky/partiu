import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  DEFAULT_CENTER,
  WEEKDAYS_SHORT,
  friendlyError,
  listSports,
  searchGroups,
  type GroupSearchResult,
  type Sport,
} from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useLocation } from '../../src/lib/location';
import { Chip, ErrorText, GroupCard, H, Txt, s } from '../../src/components/ui';
import { GroupsMap } from '../../src/components/GroupsMap';
import { colors, fonts } from '../../src/theme';

type Departure = {
  id: string;
  starts_at: string;
  going_count: number;
  meeting_point: string | null;
  group: { name: string; slug: string; neighborhood: string | null; city: string; sport: { emoji: string } | null } | null;
};

const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
const dayFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'America/Sao_Paulo' });

export default function Explorar() {
  const loc = useLocation();
  const [sports, setSports] = useState<Sport[]>([]);
  const [sport, setSport] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [beginner, setBeginner] = useState(false);
  const [women, setWomen] = useState(false);
  const [free, setFree] = useState(false);
  const [weekday, setWeekday] = useState<number | null>(null);
  const [view, setView] = useState<'lista' | 'mapa'>('lista');
  const [results, setResults] = useState<GroupSearchResult[] | null>(null);
  const [departures, setDepartures] = useState<Departure[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    listSports(supabase).then(setSports).catch(() => {});
    loc.request();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async () => {
    setError('');
    try {
      const [r, d] = await Promise.all([
        searchGroups(supabase, {
          lat: loc.coords?.lat,
          lng: loc.coords?.lng,
          radiusKm: 30,
          sport,
          beginner,
          womenOnly: women,
          free,
          weekday,
          query: submitted,
          limit: 60,
        }),
        supabase
          .from('events')
          .select('id, starts_at, going_count, meeting_point, group:groups!inner(name, slug, neighborhood, city, is_public, sport:sports(emoji))')
          .eq('cancelled', false)
          .eq('group.is_public', true)
          .gte('starts_at', new Date().toISOString())
          .order('starts_at')
          .limit(5),
      ]);
      setResults(r);
      setDepartures((d.data ?? []) as unknown as Departure[]);
    } catch (e) {
      setError(friendlyError((e as Error).message));
      setResults([]);
    }
  }, [loc.coords, sport, beginner, women, free, weekday, submitted]);

  useEffect(() => {
    load();
  }, [load]);

  const header = (
    <View style={{ gap: 14, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
        <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 34, color: colors.asfalto }}>Partiu</Text>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.faixa, marginBottom: 10 }} />
      </View>
      <H size={32}>Tem gente treinando perto de você.</H>

      {departures.length > 0 && (
        <View style={{ backgroundColor: colors.asfalto, borderRadius: 14, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 }}>
            <H size={22} light>
              Próximas saídas
            </H>
            <Txt style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>ao vivo</Txt>
          </View>
          {departures.map((d) => (
            <Link key={d.id} href={`/g/${d.group?.slug}`} asChild>
              <Pressable style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.asfaltoLinha }}>
                <View style={{ width: 62 }}>
                  <Text style={{ fontFamily: fonts.display, fontSize: 24, color: colors.faixa }}>{timeFmt.format(new Date(d.starts_at))}</Text>
                  <Txt style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, lineHeight: 14 }}>{dayFmt.format(new Date(d.starts_at)).replace('.', '')}</Txt>
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 19, color: '#fff' }}>
                    {d.group?.sport?.emoji} {d.group?.name}
                  </Text>
                  <Txt numberOfLines={1} style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>
                    {d.meeting_point || d.group?.neighborhood || d.group?.city}
                  </Txt>
                </View>
              </Pressable>
            </Link>
          ))}
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          accessibilityLabel="Buscar por nome, bairro ou cidade"
          placeholder="Nome, bairro ou cidade"
          placeholderTextColor="#8a948f"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => setSubmitted(query)}
          returnKeyType="search"
          style={[s.input, { flex: 1 }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="Todas" active={!sport} onPress={() => setSport(null)} />
        {sports.map((sp) => (
          <Chip key={sp.id} label={`${sp.emoji} ${sp.name}`} active={sport === sp.slug} onPress={() => setSport(sport === sp.slug ? null : sp.slug)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="Aceita iniciantes" active={beginner} onPress={() => setBeginner(!beginner)} />
        <Chip label="Só mulheres" active={women} onPress={() => setWomen(!women)} />
        <Chip label="Gratuitos" active={free} onPress={() => setFree(!free)} />
        {WEEKDAYS_SHORT.map((d, i) => (
          <Chip key={d} label={d} active={weekday === i} onPress={() => setWeekday(weekday === i ? null : i)} />
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt muted style={{ fontSize: 14 }}>
          {results === null
            ? 'Buscando grupos…'
            : `${results.length} grupo${results.length === 1 ? '' : 's'}${loc.coords ? ' perto de você' : ''}`}
        </Txt>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Chip label="Lista" active={view === 'lista'} onPress={() => setView('lista')} />
          <Chip label="Mapa" active={view === 'mapa'} onPress={() => setView('mapa')} />
        </View>
      </View>
      {loc.status === 'denied' && <Txt muted style={{ fontSize: 13 }}>Sem acesso à localização. Busque pelo bairro ou cidade.</Txt>}
      <ErrorText>{error}</ErrorText>
    </View>
  );

  if (view === 'mapa') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.concreto }} edges={['top']}>
        <ScrollView contentContainerStyle={{ padding: 16, flexGrow: 1 }}>
          {header}
          <GroupsMap groups={results ?? []} center={loc.coords ?? DEFAULT_CENTER} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.concreto }} edges={['top']}>
      <FlatList
        data={results ?? []}
        keyExtractor={(g) => g.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={header}
        renderItem={({ item }) => <GroupCard g={item} />}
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
        ListEmptyComponent={
          results && !error ? (
            <View style={[s.card, { gap: 10 }]}>
              <H size={22}>Nenhum grupo com esses filtros</H>
              <Txt muted>Tire algum filtro ou cadastre a sua turma na aba Criar.</Txt>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}
