import { Stack } from 'expo-router';
import { useColors } from '../../src/theme';

export default function AuthLayout() {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.fundo },
        headerTintColor: colors.texto,
        headerBackTitle: 'Voltar',
        contentStyle: { backgroundColor: colors.fundo },
      }}
    >
      <Stack.Screen name="email" options={{ headerShown: true, title: '' }} />
    </Stack>
  );
}
