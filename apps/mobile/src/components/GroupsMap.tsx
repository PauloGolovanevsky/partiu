import MapView, { Marker, Callout } from 'react-native-maps';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import type { GroupSearchResult } from '@partiu/shared';
import { colors } from '../theme';
import { Txt } from './ui';

export function GroupsMap({ groups, center }: { groups: GroupSearchResult[]; center: { lat: number; lng: number } }) {
  return (
    <MapView
      style={{ flex: 1, minHeight: 420, borderRadius: 16 }}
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
                backgroundColor: colors.quadra,
                borderWidth: 2,
                borderColor: '#fff',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 17 }}>{g.sport_emoji}</Text>
            </View>
            <Callout>
              <View style={{ maxWidth: 220, padding: 4 }}>
                <Txt weight="bold">{g.name}</Txt>
                <Txt muted style={{ fontSize: 13 }}>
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
  const c = value ?? fallback;
  return (
    <MapView
      style={{ height: 260, borderRadius: 12 }}
      region={{ latitude: c.lat, longitude: c.lng, latitudeDelta: value ? 0.01 : 0.15, longitudeDelta: value ? 0.01 : 0.15 }}
      onPress={(e) => onChange({ lat: +e.nativeEvent.coordinate.latitude.toFixed(6), lng: +e.nativeEvent.coordinate.longitude.toFixed(6) })}
    >
      {value && <Marker coordinate={{ latitude: value.lat, longitude: value.lng }} pinColor={colors.faixa} />}
    </MapView>
  );
}
