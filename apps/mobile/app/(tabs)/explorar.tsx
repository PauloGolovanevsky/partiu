import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { DEFAULT_CENTER, WEEKDAYS_SHORT, friendlyError, listSports, searchGroups, type GroupSearchResult, type Sport } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useLocation } from '../../src/lib/location';
import { Icon } from '../../src/components/Icon';
import { Button, Chip, Chips, ErrorText, GroupCard, H, IconButton, Input, TextButton, Txt, Vazio } from '../../src/components/ui';
import { GroupsMap } from '../../src/components/GroupsMap';
import { GUTTER, useColors } from '../../src/theme';

export default function Explorar() {
  const colors = useColors();
  const loc = useLocation();
  const [sports, setSports] = useState<Sport[]>([]);
  const [sport, setSport] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [beginner, setBeginner] = useState(false);
  const [women, setWomen] = useState(false);
  const [free, setFree] = useState(false);
  const [weekday, setWeekday] = useState<number | null>(null);
  const [filtros, setFiltros] = useState(false);
  const [view, setView] = useState<'lista' | 'mapa'>('lista');
  const [results, setResults] = useState<GroupSearchResult[] | null>(null);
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
      setResults(
        await searchGroups(supabase, {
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
      );
    } catch (e) {
      setError(friendlyError((e as Error).message));
      setResults([]);
    }
  }, [loc.coords, sport, beginner, women, free, weekday, submitted]);

  useEffect(() => {
    load();
  }, [load]);

  const ativos = [beginner, women, free, weekday !== null].filter(Boolean).length;
  function limpar() {
    setSport(null);
    setBeginner(false);
    setWomen(false);
    setFree(false);
    setWeekday(null);
    setQuery('');
    setSubmitted('');
  }

  const header = (
    <View style={{ gap: 16, paddingBottom: 8 }}>
      <H size={34} style={{ paddingTop: 8, maxWidth: 300 }}>
        Tem gente treinando perto de você
      </H>
      <View style={{ justifyContent: 'center' }}>
        <Input
          accessibilityLabel="Buscar por nome, bairro ou cidade"
          placeholder="Nome, bairro ou cidade"
          value={query}
          onChangeText={(v) => {
            setQuery(v);
            if (!v) setSubmitted('');
          }}
          onSubmitEditing={() => setSubmitted(query)}
          returnKeyType="search"
          style={{ paddingLeft: 48 }}
        />
        <View pointerEvents="none" style={{ position: 'absolute', left: 16 }}>
          <Icon name="magnifying-glass" size={20} color={colors.apoio} />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER }}>
        <Chip label="Todos" active={!sport} onPress={() => setSport(null)} />
        {sports.map((sp) => (
          <Chip key={sp.id} sport={sp.slug} label={sp.name} active={sport === sp.slug} onPress={() => setSport(sport === sp.slug ? null : sp.slug)} />
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt weight="semibold" style={{ flexShrink: 1 }}>
          {results === null ? 'Buscando grupos…' : `${results.length} grupo${results.length === 1 ? '' : 's'}${loc.coords ? ' perto de você' : ''}`}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextButton muted={!ativos && !filtros} label={ativos ? `Filtros (${ativos})` : 'Filtros'} onPress={() => setFiltros((v) => !v)} style={{ paddingHorizontal: 8 }} />
          <IconButton icon={view === 'lista' ? 'map-trifold' : 'list-bullets'} label={view === 'lista' ? 'Ver no mapa' : 'Ver em lista'} onPress={() => setView(view === 'lista' ? 'mapa' : 'lista')} style={{ marginRight: -10 }} />
        </View>
      </View>
      {filtros && (
        <View style={{ gap: 8, paddingBottom: 8 }}>
          <Chips>
            <Chip label="Aceita iniciantes" active={beginner} onPress={() => setBeginner(!beginner)} />
            <Chip label="Só mulheres" active={women} onPress={() => setWomen(!women)} />
            <Chip label="Gratuito" active={free} onPress={() => setFree(!free)} />
          </Chips>
          <Chips>
            {WEEKDAYS_SHORT.map((d, i) => (
              <Chip key={d} label={d} active={weekday === i} onPress={() => setWeekday(weekday === i ? null : i)} />
            ))}
          </Chips>
        </View>
      )}
      {loc.status === 'denied' && (
        <Txt muted size={14}>
          Sem acesso à localização. Busque pelo bairro ou cidade.
        </Txt>
      )}
      <ErrorText>{error}</ErrorText>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.fundo }} edges={['top']}>
      {view === 'mapa' ? (
        <ScrollView contentContainerStyle={{ padding: GUTTER, flexGrow: 1 }}>
          {header}
          <GroupsMap groups={results ?? []} center={loc.coords ?? DEFAULT_CENTER} />
        </ScrollView>
      ) : (
        <FlatList
          data={results ?? []}
          keyExtractor={(g) => g.id}
          contentContainerStyle={{ padding: GUTTER, gap: 20 }}
          ListHeaderComponent={header}
          renderItem={({ item }) => <GroupCard g={item} />}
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
          ListEmptyComponent={
            results && !error ? (
              <Vazio title="Nenhum grupo com essa busca" text="Tire algum filtro ou comece a sua própria turma.">
                <Button label="Limpar busca" onPress={limpar} />
                <Button label="Criar um grupo" variant="outline" onPress={() => router.push('/criar')} />
              </Vazio>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}
