import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import type { IconName } from '@partiu/shared';
import { Icon } from '../../src/components/Icon';
import { fonts, useColors } from '../../src/theme';

const icon =
  (name: 'house' | 'compass' | 'plus' | 'users-three' | 'user') =>
  ({ color, focused }: { color: unknown; focused: boolean }) => <Icon name={(focused && name !== 'plus' ? `${name}-fill` : name) as IconName} color={color as string} size={24} />;

/** Navegação em 5 abas, com a ação de criar no centro. */
export default function TabsLayout() {
  const colors = useColors();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.texto,
        tabBarInactiveTintColor: colors.apoio,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
        tabBarStyle: {
          backgroundColor: colors.fundo,
          borderTopColor: colors.linha,
          elevation: 0,
          // no navegador a altura padrão corta o texto das abas
          ...(Platform.OS === 'web' ? { height: 76, paddingTop: 8, paddingBottom: 12 } : null),
        },
        headerStyle: { backgroundColor: colors.fundo },
        headerTitleStyle: { fontFamily: fonts.titulo, fontSize: 28, letterSpacing: -0.6, color: colors.texto },
        headerTitleAlign: 'left',
        headerTitleContainerStyle: { marginLeft: 24 },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.fundo },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', headerShown: false, tabBarIcon: icon('house') }} />
      <Tabs.Screen name="explorar" options={{ title: 'Explorar', headerShown: false, tabBarIcon: icon('compass') }} />
      <Tabs.Screen name="criar" options={{ title: 'Criar', headerTitle: 'Criar grupo', tabBarIcon: icon('plus') }} />
      <Tabs.Screen name="grupos" options={{ title: 'Grupos', headerTitle: 'Seus grupos', tabBarIcon: icon('users-three') }} />
      <Tabs.Screen name="voce" options={{ title: 'Você', headerShown: false, tabBarIcon: icon('user') }} />
    </Tabs>
  );
}
