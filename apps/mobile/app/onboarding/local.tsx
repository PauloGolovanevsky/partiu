import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { useAuth } from '../../src/lib/auth';
import { supabase } from '../../src/lib/supabase';
import { OnboardingFrame } from '../../src/components/OnboardingFrame';
import { Button, ErrorText, Field, Notice, Txt } from '../../src/components/ui';
import { colors } from '../../src/theme';

/**
 * Etapa 4: localização. Explica o porquê ANTES do pedido do sistema
 * (padrão recomendado e usado por Strava/Nike para aumentar a aceitação).
 */
export default function StepLocal() {
  const { user, profile } = useAuth();
  const [city, setCity] = useState(profile?.city ?? '');
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'denied'>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function allow() {
    setStatus('loading');
    try {
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== 'granted') return setStatus('denied');
      const pos = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const [place] = await Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }).catch(() => []);
      if (place?.city || place?.subregion) setCity(place.city ?? place.subregion ?? '');
      setStatus('ok');
    } catch {
      setStatus('denied');
    }
  }

  async function next() {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from('profiles').update({ city: city.trim() || null }).eq('id', user.id);
    setBusy(false);
    if (error) return setError(error.message);
    router.push('/onboarding/grupos');
  }

  return (
    <OnboardingFrame step={4} title="Onde você treina?" cta="Continuar" onNext={next} busy={busy} disabled={!city.trim()}>
      <View style={{ alignItems: 'center', paddingVertical: 12, gap: 8 }}>
        <Text style={{ fontSize: 64 }}>📍</Text>
        <Txt style={{ fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
          Usamos sua localização só para mostrar grupos e treinos perto de você. Ela não aparece no seu perfil.
        </Txt>
      </View>
      {status !== 'ok' && <Button label={status === 'loading' ? 'Localizando…' : 'Permitir localização'} onPress={allow} disabled={status === 'loading'} />}
      {status === 'ok' && <Notice>Localização ativada.</Notice>}
      {status === 'denied' && (
        <Txt muted style={{ fontSize: 14 }}>
          Sem problema. Informe sua cidade abaixo; você pode ativar a localização depois nos ajustes do celular.
        </Txt>
      )}
      <Field label="Cidade" value={city} onChangeText={setCity} placeholder="Ex.: Curitiba" autoComplete="postal-address-locality" />
      <Txt muted style={{ fontSize: 13, color: colors.meioFio }}>
        A cidade aparece no seu perfil.
      </Txt>
      <ErrorText>{error}</ErrorText>
    </OnboardingFrame>
  );
}
