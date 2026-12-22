import { useState } from 'react';
import { router } from 'expo-router';
import { PERIODS, WEEKDAYS_SHORT } from '@partiu/shared';
import { useAuth } from '../../src/lib/auth';
import { supabase } from '../../src/lib/supabase';
import { OnboardingFrame } from '../../src/components/OnboardingFrame';
import { Chip, Chips, ErrorText, Field, H } from '../../src/components/ui';

type Period = 'manha' | 'tarde' | 'noite';

/** Etapa 3: quando você treina e qual é sua meta. Usado para sugerir grupos compatíveis. */
export default function StepRotina() {
  const { user, profile } = useAuth();
  const [days, setDays] = useState<number[]>(profile?.preferred_days ?? []);
  const [periods, setPeriods] = useState<Period[]>((profile?.preferred_periods as Period[]) ?? []);
  const [goal, setGoal] = useState(profile?.current_goal ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function next() {
    if (!user) return;
    setBusy(true);
    setError('');
    const { error } = await supabase
      .from('profiles')
      .update({ preferred_days: days.sort(), preferred_periods: periods, current_goal: goal.trim() || null })
      .eq('id', user.id);
    setBusy(false);
    if (error) return setError(error.message);
    router.push('/onboarding/local');
  }

  return (
    <OnboardingFrame
      step={3}
      title="Quando você costuma treinar?"
      subtitle="Assim mostramos primeiro os grupos que cabem na sua rotina."
      cta="Continuar"
      onNext={next}
      onSkip={() => router.push('/onboarding/local')}
      busy={busy}
    >
      <H size={22}>Dias</H>
      <Chips>
        {WEEKDAYS_SHORT.map((d, i) => (
          <Chip key={d} label={d} active={days.includes(i)} onPress={() => setDays((a) => (a.includes(i) ? a.filter((x) => x !== i) : [...a, i]))} />
        ))}
      </Chips>
      <H size={22}>Período</H>
      <Chips>
        {PERIODS.map((p) => (
          <Chip
            key={p.key}
            label={p.label}
            active={periods.includes(p.key)}
            onPress={() => setPeriods((a) => (a.includes(p.key) ? a.filter((x) => x !== p.key) : [...a, p.key]))}
          />
        ))}
      </Chips>
        <Field
          label="Sua meta atual (opcional)"
          value={goal}
          onChangeText={setGoal}
          maxLength={140}
          placeholder="Ex.: Correr meus primeiros 10 km até março"
          hint="Aparece no seu perfil e ajuda a turma a te apoiar."
        />
      <ErrorText>{error}</ErrorText>
    </OnboardingFrame>
  );
}
