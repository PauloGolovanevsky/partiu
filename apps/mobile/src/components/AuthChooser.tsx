import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as AppleAuthentication from 'expo-apple-authentication';
import { appleAvailable, signInWithAppleNative, signInWithProvider } from '../lib/socialAuth';
import { Button, ErrorText, H, Txt } from './ui';
import { colors, radius } from '../theme';

const SITE = 'https://partiu.app';

/**
 * Escolha do método de conta, no padrão dos apps de esporte:
 * Apple (iOS) → Google → e-mail. Mesmo componente para "Criar conta" e "Entrar".
 */
export function AuthChooser({ mode }: { mode: 'cadastro' | 'entrar' }) {
  const [apple, setApple] = useState(false);
  const [busy, setBusy] = useState<null | 'google' | 'apple'>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    appleAvailable().then(setApple);
  }, []);

  async function run(p: 'google' | 'apple') {
    setBusy(p);
    setError('');
    try {
      const r = p === 'apple' ? await signInWithAppleNative() : await signInWithProvider('google');
      if (r === 'ok') router.replace('/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const isSignup = mode === 'cadastro';

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 14 }}>
      <H size={38}>{isSignup ? 'Crie sua conta' : 'Bom te ver de novo'}</H>
      <Txt muted style={{ fontSize: 17, marginBottom: 8 }}>
        {isSignup ? 'Leva menos de um minuto. Depois é só escolher seus esportes.' : 'Entre do mesmo jeito que você criou a conta.'}
      </Txt>

      {apple && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={isSignup ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={radius.sm}
          style={{ height: 50 }}
          onPress={() => run('apple')}
        />
      )}

      <SocialButton
        icon="logo-google"
        label={busy === 'google' ? 'Abrindo o Google…' : 'Continuar com Google'}
        onPress={() => run('google')}
        disabled={!!busy}
      />
      {Platform.OS === 'android' && (
        <SocialButton icon="logo-apple" label="Continuar com Apple" onPress={() => run('apple')} disabled={!!busy} />
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.linha }} />
        <Txt muted style={{ fontSize: 14 }}>
          ou
        </Txt>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.linha }} />
      </View>

      <Button
        label={isSignup ? 'Criar conta com e-mail' : 'Entrar com e-mail'}
        variant="outline"
        onPress={() => router.push({ pathname: '/email', params: { mode: isSignup ? 'signup' : 'login' } })}
      />

      <ErrorText>{error}</ErrorText>

      <Pressable onPress={() => router.replace(isSignup ? '/entrar' : '/cadastro')} style={{ paddingVertical: 8 }}>
        <Txt style={{ textAlign: 'center' }}>
          {isSignup ? 'Já tem conta? ' : 'Ainda não tem conta? '}
          <Txt weight="bold" style={{ color: colors.quadra }}>
            {isSignup ? 'Entrar' : 'Criar conta'}
          </Txt>
        </Txt>
      </Pressable>

      {isSignup && (
        <Txt muted style={{ fontSize: 13, textAlign: 'center', lineHeight: 18 }}>
          Ao continuar, você concorda com os{' '}
          <Txt style={{ fontSize: 13, textDecorationLine: 'underline', color: colors.meioFio }} onPress={() => Linking.openURL(`${SITE}/termos`)}>
            Termos e a Política de Privacidade
          </Txt>
          .
        </Txt>
      )}
    </ScrollView>
  );
}

function SocialButton({ icon, label, onPress, disabled }: { icon: 'logo-google' | 'logo-apple'; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        height: 50,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.linha,
        backgroundColor: pressed ? colors.concreto : colors.papel,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        opacity: disabled ? 0.6 : 1,
      })}
    >
      <Ionicons name={icon} size={20} color={icon === 'logo-google' ? '#4285F4' : colors.asfalto} />
      <Txt weight="semibold">{label}</Txt>
    </Pressable>
  );
}
