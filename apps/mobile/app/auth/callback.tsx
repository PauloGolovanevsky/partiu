import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '../../src/theme';

/** Destino do deep link partiu://auth/callback. A sessão é trocada em socialAuth.ts; aqui só voltamos ao app. */
export default function AuthCallback() {
  const colors = useColors();
  useEffect(() => {
    const t = setTimeout(() => router.replace('/'), 300);
    return () => clearTimeout(t);
  }, []);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.fundo }}>
      <ActivityIndicator color={colors.texto} />
    </View>
  );
}
