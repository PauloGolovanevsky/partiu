import * as Location from 'expo-location';
import { useCallback, useState } from 'react';

export type Coords = { lat: number; lng: number };

export function useLocation() {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'denied' | 'error'>('idle');

  const request = useCallback(async (): Promise<Coords | null> => {
    setStatus('loading');
    try {
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== 'granted') {
        setStatus('denied');
        return null;
      }
      const pos = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setCoords(c);
      setStatus('ok');
      return c;
    } catch {
      setStatus('error');
      return null;
    }
  }, []);

  return { coords, status, request };
}
