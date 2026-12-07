import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LEVEL_LABELS, listSports, saveProfileSports, type SportPick, type Sport } from '@partiu/shared';
import { useAuth } from '../../src/lib/auth';
import { supabase } from '../../src/lib/supabase';
import { OnboardingFrame } from '../../src/components/OnboardingFrame';
import { Chip, ErrorText, Txt } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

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
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {sports.map((s) => {
          const on = picks.some((p) => p.sport_id === s.id);
          const primary = picks[0]?.sport_id === s.id;
          return (
            <Pressable
              key={s.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              onPress={() => toggle(s.id)}
              style={{
                width: '31%',
                aspectRatio: 1,
                borderRadius: radius.md,
                borderWidth: on ? 2 : 1,
                borderColor: on ? colors.quadra : colors.linha,
                backgroundColor: on ? colors.quadraClaro : colors.papel,
                alignItems: 'center',
                justifyContent: 'center',
                padding: 6,
                gap: 4,
              }}
            >
              <Text style={{ fontSize: 30 }}>{s.emoji}</Text>
              <Txt weight="semibold" numberOfLines={2} style={{ fontSize: 13, lineHeight: 16, textAlign: 'center' }}>
                {s.name}
              </Txt>
              {primary && (
                <Txt weight="bold" style={{ fontSize: 10, lineHeight: 12, color: colors.quadra }}>
                  Principal
                </Txt>
              )}
            </Pressable>
          );
        })}
      </View>

      {picked.length > 0 && (
        <View style={{ gap: 14, marginTop: 8 }}>
          <Txt weight="bold" style={{ fontSize: 18 }}>
            Seu nível em cada um
          </Txt>
          {picked.map((s) => {
            const pick = picks.find((p) => p.sport_id === s.id)!;
            return (
              <View key={s.id} style={{ gap: 8 }}>
                <Txt weight="semibold">
                  {s.emoji} {s.name}
                </Txt>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {LEVELS.map((l) => (
                    <Chip
                      key={l}
                      label={LEVEL_LABELS[l]}
                      active={pick.level === l}
                      onPress={() => setPicks((p) => p.map((x) => (x.sport_id === s.id ? { ...x, level: l } : x)))}
                    />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      )}
      <ErrorText>{error}</ErrorText>
    </OnboardingFrame>
  );
}
