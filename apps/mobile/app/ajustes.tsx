import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import type { IconName } from '@partiu/shared';
import { supabase } from '../src/lib/supabase';
import { Alert } from '../src/lib/alert';
import { useAuth } from '../src/lib/auth';
import { Icon } from '../src/components/Icon';
import { Section, Txt } from '../src/components/ui';
import { useTheme, type Preferencia } from '../src/theme';

const TEMAS: { key: Preferencia; label: string; hint: string; icon: IconName }[] = [
  { key: 'escuro', label: 'Escuro', hint: 'O padrão do Partiu', icon: 'moon' },
  { key: 'claro', label: 'Claro', hint: 'Melhor de ler sob o sol', icon: 'sun' },
  { key: 'sistema', label: 'Automático', hint: 'Acompanha o seu celular', icon: 'circle-half' },
];

export default function Ajustes() {
  const { colors, preferencia, setPreferencia } = useTheme();
  const { user } = useAuth();

  const linha = (icon: IconName, label: string, onPress: () => void, danger?: boolean) => (
    <Pressable key={label} accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 52, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} color={danger ? colors.erro : colors.texto} />
      <Txt weight="semibold" size={17} style={{ flex: 1, color: danger ? colors.erro : colors.texto }}>
        {label}
      </Txt>
      {danger ? null : <Icon name="caret-right" size={18} color={colors.apoio} />}
    </Pressable>
  );

  return (
    <ScrollView contentContainerStyle={{ gap: 36, paddingTop: 12, paddingBottom: 40 }}>
      <Section title="Tema" style={{ gap: 4 }}>
        <View accessibilityRole="radiogroup">
          {TEMAS.map((t) => {
            const on = preferencia === t.key;
            return (
              <Pressable
                key={t.key}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${t.label}. ${t.hint}`}
                onPress={() => setPreferencia(t.key)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 64, opacity: pressed ? 0.6 : 1 })}
              >
                <Icon name={t.icon} />
                <View style={{ flex: 1 }}>
                  <Txt weight="semibold" size={17}>
                    {t.label}
                  </Txt>
                  <Txt muted size={14}>
                    {t.hint}
                  </Txt>
                </View>
                <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 0 : 2, borderColor: colors.contorno, backgroundColor: on ? colors.acao : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <Icon name="check-bold" size={14} color={colors.sobreAcao} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Section>
      {user && (
        <Section title="Conta" style={{ gap: 4 }}>
          {linha('calendar-check', 'Sua agenda', () => router.push('/agenda'))}
          {linha('lock-simple', 'Privacidade do perfil', () => router.push('/perfil/editar'))}
          {linha(
            'sign-out',
            'Sair da conta',
            () =>
              Alert.alert('Sair da conta?', undefined, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Sair', style: 'destructive', onPress: () => supabase.auth.signOut() },
              ]),
            true,
          )}
        </Section>
      )}
    </ScrollView>
  );
}
