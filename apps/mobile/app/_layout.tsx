import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/lib/auth';
import { ThemeProvider, fontAssets, fonts, useTheme } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Rotas abertas a visitantes (links compartilhados de grupo, encontro e perfil). */
const PUBLIC = new Set(['(auth)', 'g', 'e', 'u', 'auth', 'ajustes']);

function Guard() {
  const { user, profile, ready, guest } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (!ready) return;
    const root = segments[0] ?? '';
    const inAuth = root === '(auth)';
    const inOnboarding = root === 'onboarding';
    if (!user) {
      if (!guest && !PUBLIC.has(root)) router.replace('/bem-vindo');
      return;
    }
    if (profile && !profile.onboarded && !inOnboarding) router.replace('/onboarding');
    else if (profile?.onboarded && (inAuth || inOnboarding)) router.replace('/');
  }, [ready, user, profile, guest, segments]);

  return null;
}

function Telas() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.fundo }}>
      {/* no navegador do computador o app fica numa coluna de largura de celular */}
      <View style={[{ flex: 1 }, Platform.OS === 'web' && { width: '100%', maxWidth: 520, alignSelf: 'center' }]}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.fundo },
            headerTitleStyle: { fontFamily: fonts.titulo, fontSize: 18 },
            headerTintColor: colors.texto,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.fundo },
            headerBackTitle: 'Voltar',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="g/[slug]" options={{ headerShown: false }} />
          <Stack.Screen name="e/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="u/[username]" options={{ headerShown: false }} />
          <Stack.Screen name="chat/[id]" options={{ title: 'Conversa' }} />
          <Stack.Screen name="agenda" options={{ title: 'Sua agenda' }} />
          <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
          <Stack.Screen name="perfil/editar" options={{ title: 'Editar perfil', presentation: 'modal' }} />
          <Stack.Screen name="perfil/recorde" options={{ title: 'Novo recorde', presentation: 'modal' }} />
          <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
        </Stack>
      </View>
    </View>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <Guard />
          <Telas />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
