import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/lib/auth';
import { Button, Vazio } from '../../src/components/ui';
import { GUTTER, useColors } from '../../src/theme';

/**
 * Volta do login social e dos links de e-mail.
 * No navegador o cliente do Supabase troca o código por sessão ao carregar a página; no app isso ocorre em socialAuth.ts.
 */
export default function AuthCallback() {
  const colors = useColors();
  const { ready, user } = useAuth();
  const params = useLocalSearchParams<{ error?: string; error_code?: string }>();
  const [demorou, setDemorou] = useState(false);
  const cancelou = params.error === 'access_denied' && !params.error_code;

  useEffect(() => {
    if (user) return router.replace('/');
    if (Platform.OS === 'web' && !ready) return;
    // no app, dá tempo de socialAuth.ts concluir a troca do código
    const t = setTimeout(() => setDemorou(true), Platform.OS === 'web' ? 800 : 6000);
    return () => clearTimeout(t);
  }, [ready, user]);

  if (!user && (params.error || demorou)) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.fundo, padding: GUTTER, justifyContent: 'center' }}>
        <Vazio
          title={cancelou ? 'Você cancelou o login' : 'O login não foi concluído'}
          text={cancelou ? 'Nenhuma conta foi criada. Dá para tentar de novo ou usar seu e-mail.' : 'O link pode ter expirado ou já ter sido usado. Tente de novo.'}
        >
          <Button label="Voltar para a entrada" onPress={() => router.replace('/bem-vindo')} />
        </Vazio>
      </SafeAreaView>
    );
  }
  return (
    <View accessibilityLabel="Entrando" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.fundo }}>
      <ActivityIndicator color={colors.texto} />
    </View>
  );
}
