import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, H, IconButton, ProgressBar, TextButton, Txt } from './ui';
import { GUTTER, useColors } from '../theme';

export const ONBOARDING_STEPS = 5;

/** Moldura das etapas: progresso, título, conteúdo e botão fixo embaixo. */
export function OnboardingFrame({
  step,
  title,
  subtitle,
  children,
  cta,
  onNext,
  onSkip,
  busy,
  disabled,
}: {
  step: number;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  cta: string;
  onNext: () => void;
  onSkip?: () => void;
  busy?: boolean;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.fundo }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: GUTTER, paddingTop: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48 }}>
            {step > 1 && router.canGoBack() ? <IconButton icon="caret-left" label="Voltar uma etapa" onPress={() => router.back()} style={{ marginLeft: -12 }} /> : <View />}
            {onSkip ? <TextButton label="Pular" muted onPress={onSkip} /> : null}
          </View>
          <View accessible accessibilityLabel={`Etapa ${step} de ${ONBOARDING_STEPS}`}>
            <ProgressBar value={(step / ONBOARDING_STEPS) * 100} />
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: GUTTER, paddingTop: 28, gap: 20, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 10 }}>
            <H size={34}>{title}</H>
            {subtitle ? (
              <Txt muted size={17}>
                {subtitle}
              </Txt>
            ) : null}
          </View>
          {children}
        </ScrollView>
        <View style={{ paddingHorizontal: GUTTER, paddingVertical: 12 }}>
          <Button label={cta} onPress={onNext} loading={busy} disabled={disabled} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
