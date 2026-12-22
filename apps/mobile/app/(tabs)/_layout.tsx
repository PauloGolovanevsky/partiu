import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts } from '../../src/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const icon =
  (name: IconName, active: IconName) =>
  ({ color, size, focused }: { color: unknown; size: number; focused: boolean }) => (
    <Ionicons name={focused ? active : name} color={(color as string) ?? undefined} size={size} />
  );

/** Navegação em 5 abas, com a ação de criar no centro (padrão dos apps de esporte). */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.quadra,
        tabBarInactiveTintColor: colors.meioFio,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: colors.papel,
          borderTopColor: colors.linha,
          // no navegador a altura padrão corta o texto das abas
          ...(Platform.OS === 'web' ? { height: 68, paddingBottom: 10 } : null),
        },
        headerStyle: { backgroundColor: colors.papel },
        headerTitleStyle: { fontFamily: fonts.display, fontSize: 24 },
        headerTitleAlign: 'left',
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.concreto },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', headerShown: false, tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="explorar" options={{ title: 'Explorar', headerShown: false, tabBarIcon: icon('compass-outline', 'compass') }} />
      <Tabs.Screen
        name="criar"
        options={{
          title: 'Criar',
          headerTitle: 'Cadastrar grupo',
          tabBarLabel: () => null,
          tabBarAccessibilityLabel: 'Criar grupo',
          tabBarIcon: () => (
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.quadra, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
              <Ionicons name="add" size={28} color="#fff" />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="grupos" options={{ title: 'Grupos', headerTitle: 'Meus grupos', tabBarIcon: icon('people-outline', 'people') }} />
      <Tabs.Screen name="voce" options={{ title: 'Você', headerShown: false, tabBarIcon: icon('person-circle-outline', 'person-circle') }} />
      <Tabs.Screen name="agenda" options={{ href: null, headerTitle: 'Minha agenda' }} />
    </Tabs>
  );
}
