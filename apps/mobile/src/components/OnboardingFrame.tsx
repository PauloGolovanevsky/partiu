import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, H, ProgressBar, Txt } from './ui';
import { colors } from '../theme';

export const ONBOARDING_STEPS = 5;

/** Moldura das etapas: barra de progresso, título, conteúdo e botão fixo embaixo. */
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
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.papel }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt muted weight="semibold" style={{ fontSize: 13 }}>
              Etapa {step} de {ONBOARDING_STEPS}
            </Txt>
            {onSkip && (
              <Pressable onPress={onSkip} hitSlop={12}>
                <Txt weight="semibold" style={{ color: colors.meioFio, fontSize: 15 }}>
                  Pular
                </Txt>
              </Pressable>
            )}
          </View>
          <ProgressBar value={(step / ONBOARDING_STEPS) * 100} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          <H size={36}>{title}</H>
          {subtitle ? (
            <Txt muted style={{ fontSize: 17, lineHeight: 24 }}>
              {subtitle}
            </Txt>
          ) : null}
          {children}
        </ScrollView>
        <View style={{ padding: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.linha }}>
          <Button label={cta} onPress={onNext} loading={busy} disabled={disabled} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
