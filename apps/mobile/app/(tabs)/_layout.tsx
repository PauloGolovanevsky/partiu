import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts } from '../../src/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const icon =
  (name: IconName) =>
  ({ color, size }: { color: unknown; size: number }) => <Ionicons name={name} color={(color as string) ?? undefined} size={size} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.quadra,
        tabBarInactiveTintColor: colors.meioFio,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
        tabBarStyle: { backgroundColor: colors.papel, borderTopColor: colors.linha },
        headerStyle: { backgroundColor: colors.concreto },
        headerTitleStyle: { fontFamily: fonts.display, fontSize: 24 },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.concreto },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explorar', headerShown: false, tabBarIcon: icon('compass-outline') }} />
      <Tabs.Screen name="agenda" options={{ title: 'Agenda', headerTitle: 'Minha agenda', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="criar" options={{ title: 'Criar', headerTitle: 'Cadastrar grupo', tabBarIcon: icon('add-circle-outline') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', headerTitle: 'Meu perfil', tabBarIcon: icon('person-circle-outline') }} />
    </Tabs>
  );
}
