import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { LEVEL_LABELS, listSports, saveProfileSports, type SportPick, type Sport } from '@partiu/shared';
import { useAuth } from '../../src/lib/auth';
import { supabase } from '../../src/lib/supabase';
import { OnboardingFrame } from '../../src/components/OnboardingFrame';
import { SportIcon } from '../../src/components/Icon';
import { Chip, Chips, ErrorText, H, Txt } from '../../src/components/ui';

const LEVELS = ['iniciante', 'intermediario', 'avancado'] as const;

/** Etapa 2: esportes e nível (o primeiro escolhido vira o principal). */
export default function StepEsportes() {
  const { user } = useAuth();
  const [sports, setSports] = useState<Sport[]>([]);
  const [picks, setPicks] = useState<SportPick[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listSports(supabase).then(setSports).catch((e) => setError(e.message));
    if (user)
      supabase
        .from('profile_sports')
        .select('sport_id, level, since_year, is_primary')
        .eq('profile_id', user.id)
        .then(({ data }) => data && setPicks(data.map((d) => ({ ...d, level: d.level }))));
  }, [user]);

  const toggle = (id: number) =>
    setPicks((p) => (p.some((x) => x.sport_id === id) ? p.filter((x) => x.sport_id !== id) : [...p, { sport_id: id, level: 'iniciante' }]));

  async function next() {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      await saveProfileSports(supabase, user.id, picks.map((p, i) => ({ ...p, is_primary: i === 0 })));
      router.push('/onboarding/rotina');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const picked = picks.map((p) => sports.find((s) => s.id === p.sport_id)).filter(Boolean) as Sport[];

  return (
    <OnboardingFrame
      step={2}
      title="O que você pratica?"
      subtitle="Escolha quantos quiser. O primeiro vira seu esporte principal."
      cta={picks.length ? `Continuar com ${picks.length} esporte${picks.length > 1 ? 's' : ''}` : 'Escolha ao menos um'}
      onNext={next}
      busy={busy}
      disabled={!picks.length}
    >
      <Chips>
        {sports.map((s) => (
          <Chip key={s.id} sport={s.slug} label={s.name} active={picks.some((p) => p.sport_id === s.id)} onPress={() => toggle(s.id)} />
        ))}
      </Chips>

      {picked.length > 0 && (
        <View style={{ gap: 20, marginTop: 12 }}>
          <H size={22}>Seu nível em cada um</H>
          {picked.map((s, i) => {
            const pick = picks.find((p) => p.sport_id === s.id)!;
            return (
              <View key={s.id} style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <SportIcon slug={s.slug} />
                  <Txt weight="bold" size={17} style={{ flex: 1 }}>
                    {s.name}
                  </Txt>
                  {i === 0 && picked.length > 1 ? (
                    <Txt muted size={14}>
                      principal
                    </Txt>
                  ) : null}
                </View>
                <Chips>
                  {LEVELS.map((l) => (
                    <Chip key={l} label={LEVEL_LABELS[l]} active={pick.level === l} onPress={() => setPicks((p) => p.map((x) => (x.sport_id === s.id ? { ...x, level: l } : x)))} />
                  ))}
                </Chips>
              </View>
            );
          })}
        </View>
      )}
      <ErrorText>{error}</ErrorText>
    </OnboardingFrame>
  );
}
