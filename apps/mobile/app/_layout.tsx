import { useEffect } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold } from '@expo-google-fonts/barlow';
import { BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/lib/auth';
import { colors, fonts } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Rotas abertas a visitantes (links compartilhados de grupo, encontro e perfil). */
const PUBLIC = new Set(['(auth)', 'g', 'e', 'u', 'auth']);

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

export default function RootLayout() {
  const [loaded] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    Barlow_700Bold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
  });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Guard />
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.papel },
            headerTitleStyle: { fontFamily: fonts.display, fontSize: 20 },
            headerTintColor: colors.asfalto,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.concreto },
            headerBackTitle: 'Voltar',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="g/[slug]" options={{ title: '' }} />
          <Stack.Screen name="e/[id]" options={{ title: 'Encontro' }} />
          <Stack.Screen name="u/[username]" options={{ title: '' }} />
          <Stack.Screen name="chat/[id]" options={{ title: 'Conversa' }} />
          <Stack.Screen name="perfil/editar" options={{ title: 'Editar perfil', presentation: 'modal' }} />
          <Stack.Screen name="perfil/recorde" options={{ title: 'Novo recorde', presentation: 'modal' }} />
          <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
