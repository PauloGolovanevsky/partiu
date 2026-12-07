import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import {
  formatDistance,
  formatWeekdays,
  joinGroup,
  searchGroups,
  setOnboarded,
  type GroupSearchResult,
} from '@partiu/shared';
import { useAuth } from '../../src/lib/auth';
import { supabase } from '../../src/lib/supabase';
import { OnboardingFrame } from '../../src/components/OnboardingFrame';
import { Button, Card, ErrorText, H, Txt } from '../../src/components/ui';

/** Etapa 5: grupos sugeridos pelos esportes escolhidos + proximidade. Entrar é um toque. */
export default function StepGrupos() {
  const { user, profile, refreshProfile } = useAuth();
  const [groups, setGroups] = useState<GroupSearchResult[] | null>(null);
  const [joined, setJoined] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      if (!user) return;
      let coords: { lat: number; lng: number } | null = null;
      const perm = await Location.getForegroundPermissionsAsync().catch(() => null);
      if (perm?.granted) {
        const pos = await Location.getLastKnownPositionAsync().catch(() => null);
        if (pos) coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      }
      const { data: mine } = await supabase.from('profile_sports').select('sport:sports(slug)').eq('profile_id', user.id);
      const slugs = ((mine ?? []) as unknown as { sport: { slug: string } | null }[]).map((m) => m.sport?.slug).filter(Boolean) as string[];
      const base = { lat: coords?.lat, lng: coords?.lng, radiusKm: 40, query: coords ? null : profile?.city ?? null, limit: 8 };
      const lists = slugs.length ? await Promise.all(slugs.slice(0, 3).map((sport) => searchGroups(supabase, { ...base, sport }))) : [await searchGroups(supabase, base)];
      const seen = new Set<string>();
      let merged = lists.flat().filter((g) => g.is_claimed && !seen.has(g.id) && seen.add(g.id));
      if (merged.length === 0) merged = (await searchGroups(supabase, { ...base, query: null, limit: 8 })).filter((g) => g.is_claimed);
      setGroups(merged.slice(0, 8));
    })().catch((e) => {
      setError(e.message);
      setGroups([]);
    });
  }, [user, profile?.city]);

  async function join(g: GroupSearchResult) {
    try {
      const st = await joinGroup(supabase, g.id);
      setJoined((j) => ({ ...j, [g.id]: st }));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function finish() {
    if (!user) return;
    setBusy(true);
    try {
      await setOnboarded(supabase, user.id);
      await refreshProfile();
      router.replace('/');
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const count = Object.keys(joined).length;

  return (
    <OnboardingFrame
      step={5}
      title="Turmas para você"
      subtitle="Selecionamos pelos seus esportes e pela sua região. Entre em quantas quiser."
      cta={count ? 'Começar a treinar' : 'Concluir'}
      onNext={finish}
      busy={busy}
    >
      {groups === null && <Txt muted>Procurando grupos…</Txt>}
      {groups?.length === 0 && (
        <Card style={{ gap: 6 }}>
          <H size={22}>Ainda não há grupos por aqui</H>
          <Txt muted>Que tal ser quem começa? Depois de concluir, toque em Criar para cadastrar a sua turma.</Txt>
        </Card>
      )}
      {groups?.map((g) => (
        <Card key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ fontSize: 30 }}>{g.sport_emoji}</Text>
          <View style={{ flex: 1 }}>
            <Txt weight="bold" numberOfLines={1}>
              {g.name}
            </Txt>
            <Txt muted style={{ fontSize: 13 }} numberOfLines={1}>
              {[g.neighborhood || g.city, formatDistance(g.distance_km), formatWeekdays(g.weekdays)].filter(Boolean).join(' · ')}
            </Txt>
          </View>
          <Button
            small
            label={joined[g.id] === 'active' ? 'Entrou ✓' : joined[g.id] === 'pending' ? 'Pedido feito' : 'Entrar'}
            variant={joined[g.id] ? 'ghost' : 'primary'}
            disabled={!!joined[g.id]}
            onPress={() => join(g)}
          />
        </Card>
      ))}
      <ErrorText>{error}</ErrorText>
    </OnboardingFrame>
  );
}
