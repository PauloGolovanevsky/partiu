import { Stack } from 'expo-router';
import { colors, fonts } from '../../src/theme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.papel },
        headerTitleStyle: { fontFamily: fonts.display, fontSize: 20 },
        headerTintColor: colors.asfalto,
        headerBackTitle: 'Voltar',
        contentStyle: { backgroundColor: colors.papel },
      }}
    >
      <Stack.Screen name="bem-vindo" options={{ headerShown: false }} />
      <Stack.Screen name="cadastro" options={{ title: '' }} />
      <Stack.Screen name="entrar" options={{ title: '' }} />
      <Stack.Screen name="email" options={{ title: '' }} />
    </Stack>
  );
}
