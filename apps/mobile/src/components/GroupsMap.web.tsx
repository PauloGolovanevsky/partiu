import { View } from 'react-native';
import type { GroupSearchResult } from '@partiu/shared';
import { Txt } from './ui';

// No navegador o mapa fica na versão web (Next.js). Aqui só um aviso.
export function GroupsMap(_: { groups: GroupSearchResult[]; center: { lat: number; lng: number } }) {
  return (
    <View style={{ padding: 24 }}>
      <Txt muted>O mapa está disponível no app para iOS e Android.</Txt>
    </View>
  );
}

export function PointPicker(_: {
  value: { lat: number; lng: number } | null;
  onChange: (v: { lat: number; lng: number }) => void;
  fallback: { lat: number; lng: number };
}) {
  return (
    <View style={{ padding: 12 }}>
      <Txt muted>Use o botão &quot;Usar minha localização&quot; para marcar o ponto.</Txt>
    </View>
  );
}
