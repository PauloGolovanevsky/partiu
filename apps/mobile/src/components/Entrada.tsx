import { useEffect, useState } from 'react';
import { Image, Linking, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { socialProviders } from '../lib/supabase';
import { signInWithAppleNative, signInWithProvider } from '../lib/socialAuth';
import { GUTTER, SobreFoto, fotos, useBarraClara, useColors } from '../theme';
import { Icon, Wordmark } from './Icon';
import { Button, ErrorText, H, TextButton, Txt } from './ui';

const SITE = 'https://partiu.app';

const GoogleLogo = () => (
  <Svg width={19} height={19} viewBox="0 0 48 48">
    <Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </Svg>
);

function Conteudo({ voltar }: { voltar?: boolean }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setGuest } = useAuth();
  const [busy, setBusy] = useState<null | 'google' | 'apple'>(null);
  const [error, setError] = useState('');
  // só mostra o que está ativado no Supabase; sem resposta, fica o Google
  const [ativos, setAtivos] = useState({ google: true, apple: false });

  useEffect(() => {
    socialProviders().then(setAtivos).catch(() => {});
  }, []);

  async function run(p: 'google' | 'apple') {
    setBusy(p);
    setError('');
    try {
      const r = p === 'apple' ? await signInWithAppleNative() : await signInWithProvider('google');
      if (r === 'ok') router.replace('/');
      if (r === 'redirect') return; // a página já está indo para o Google
      setBusy(null);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  function olhar() {
    if (voltar && router.canGoBack()) return router.back();
    setGuest(true);
    router.replace('/explorar');
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.fundo }}>
      <Image source={fotos.entrada} accessibilityLabel="Corredores esperando o sinal abrir numa esquina, à noite" resizeMode="cover" style={{ position: 'absolute', left: '-14%', top: '-22%', width: '154%', height: '107%' }} />
      <LinearGradient pointerEvents="none" colors={['rgba(13,16,20,0.86)', 'rgba(13,16,20,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 190 }} />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(13,16,20,0)', 'rgba(13,16,20,0.76)', 'rgba(13,16,20,0.95)', colors.fundo]}
        locations={[0, 0.2, 0.42, 0.62]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '64%' }}
      />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: GUTTER, paddingTop: insets.top + 12, paddingBottom: Math.max(insets.bottom, 12) + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Wordmark width={118} />
          <TextButton label={voltar ? 'Voltar' : 'Só olhar'} onPress={olhar} />
        </View>
        <View style={{ gap: 28, paddingTop: 200 }}>
          <View style={{ gap: 12 }}>
            <H size={40} style={{ maxWidth: 300 }}>
              Tem turma saindo perto de você
            </H>
            <Txt size={17} style={{ color: '#C3C8CE' }}>
              Corrida, pedal, trilha e mais de 25 esportes, com dia, hora e lugar marcados.
            </Txt>
          </View>
          <View style={{ gap: 10 }}>
            {ativos.google && <Button label={busy === 'google' ? 'Abrindo o Google…' : 'Continuar com Google'} icon={<GoogleLogo />} onPress={() => run('google')} disabled={!!busy} />}
            {ativos.apple && <Button label={busy === 'apple' ? 'Abrindo a Apple…' : 'Continuar com Apple'} icon={<Icon name="apple-logo-fill" size={21} color={colors.sobreAcao} />} onPress={() => run('apple')} disabled={!!busy} />}
            <Button label="Usar e-mail" variant={ativos.google || ativos.apple ? 'outline' : 'primary'} onPress={() => router.push('/email')} />
            <ErrorText>{error}</ErrorText>
          </View>
          <Txt muted size={13} style={{ textAlign: 'center' }}>
            Ao continuar, você aceita os{' '}
            <Txt size={13} accessibilityRole="link" style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL(`${SITE}/termos`)}>
              Termos e a Política de Privacidade
            </Txt>
            .
          </Txt>
        </View>
      </ScrollView>
    </View>
  );
}

/** Porta de entrada: criar conta ou entrar, pelo mesmo caminho. */
export function Entrada({ voltar }: { voltar?: boolean }) {
  useBarraClara();
  return (
    <SobreFoto>
      <Conteudo voltar={voltar} />
    </SobreFoto>
  );
}
