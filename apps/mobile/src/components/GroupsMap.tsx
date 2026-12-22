import MapView, { Marker, Callout } from 'react-native-maps';
import { router } from 'expo-router';
import { View } from 'react-native';
import type { GroupSearchResult } from '@partiu/shared';
import { useTheme } from '../theme';
import { SportIcon } from './Icon';
import { Txt } from './ui';

export function GroupsMap({ groups, center }: { groups: GroupSearchResult[]; center: { lat: number; lng: number } }) {
  const { colors, modo } = useTheme();
  return (
    <MapView
      style={{ flex: 1, minHeight: 420, borderRadius: 8 }}
      userInterfaceStyle={modo === 'escuro' ? 'dark' : 'light'}
      initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: 0.18, longitudeDelta: 0.18 }}
      showsUserLocation
    >
      {groups
        .filter((g) => g.lat != null && g.lng != null)
        .map((g) => (
          <Marker key={g.id} coordinate={{ latitude: g.lat!, longitude: g.lng! }} onCalloutPress={() => router.push(`/g/${g.slug}`)}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.acao,
                borderWidth: 2,
                borderColor: colors.sobreAcao,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SportIcon slug={g.sport_slug} size={20} color={colors.sobreAcao} />
            </View>
            <Callout>
              <View style={{ maxWidth: 220, padding: 4 }}>
                {/* o balão nativo é sempre branco */}
                <Txt weight="bold" style={{ color: '#0D1014' }}>{g.name}</Txt>
                <Txt size={14} style={{ color: '#545D67' }}>
                  Toque para abrir
                </Txt>
              </View>
            </Callout>
          </Marker>
        ))}
    </MapView>
  );
}

export function PointPicker({
  value,
  onChange,
  fallback,
}: {
  value: { lat: number; lng: number } | null;
  onChange: (v: { lat: number; lng: number }) => void;
  fallback: { lat: number; lng: number };
}) {
  const { colors, modo } = useTheme();
  const c = value ?? fallback;
  return (
    <MapView
      style={{ height: 260, borderRadius: 8 }}
      userInterfaceStyle={modo === 'escuro' ? 'dark' : 'light'}
      region={{ latitude: c.lat, longitude: c.lng, latitudeDelta: value ? 0.01 : 0.15, longitudeDelta: value ? 0.01 : 0.15 }}
      onPress={(e) => onChange({ lat: +e.nativeEvent.coordinate.latitude.toFixed(6), lng: +e.nativeEvent.coordinate.longitude.toFixed(6) })}
    >
      {value && <Marker coordinate={{ latitude: value.lat, longitude: value.lng }} pinColor={colors.luz.entardecer} />}
    </MapView>
  );
}
