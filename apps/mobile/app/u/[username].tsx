import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAthleteProfile, getProfileByUsername, type AthleteProfile } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { AthleteProfileView } from '../../src/components/AthleteProfileView';
import { Button, Carregando, Vazio } from '../../src/components/ui';
import { GUTTER, useBarraClara, useColors } from '../../src/theme';

/** Perfil público de outro atleta (aberto também por link compartilhado). */
export default function PerfilPublico() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { username } = useLocalSearchParams<{ username: string }>();
  const { user } = useAuth();
  const [data, setData] = useState<AthleteProfile | null | undefined>(undefined);

  useBarraClara(!!data);

  const load = useCallback(async () => {
    const p = await getProfileByUsername(supabase, username).catch(() => null);
    setData(p ? await getAthleteProfile(supabase, p) : null);
  }, [username]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data)
    return (
      <View style={{ paddingTop: insets.top }}>
        {data === undefined ? (
          <Carregando />
        ) : (
          <View style={{ padding: GUTTER }}>
            <Vazio title="Perfil não encontrado">
              <Button label="Voltar ao início" onPress={() => router.replace('/')} />
            </Vazio>
          </View>
        )}
      </View>
    );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.fundo }}>
      <AthleteProfileView data={data} isMe={data.profile.id === user?.id} onChanged={load} voltar />
    </ScrollView>
  );
}
