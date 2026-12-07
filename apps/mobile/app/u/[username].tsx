import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { getAthleteProfile, getProfileByUsername, type AthleteProfile } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { AthleteProfileView } from '../../src/components/AthleteProfileView';
import { H, Txt } from '../../src/components/ui';

/** Perfil público de outro atleta (aberto também por link compartilhado). */
export default function PerfilPublico() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { user } = useAuth();
  const [data, setData] = useState<AthleteProfile | null | undefined>(undefined);

  const load = useCallback(async () => {
    const p = await getProfileByUsername(supabase, username).catch(() => null);
    setData(p ? await getAthleteProfile(supabase, p) : null);
  }, [username]);

  useEffect(() => {
    load();
  }, [load]);

  if (data === undefined) return <Txt muted style={{ padding: 24 }}>Carregando…</Txt>;
  if (data === null)
    return (
      <View style={{ padding: 24 }}>
        <H>Perfil não encontrado</H>
      </View>
    );

  const restricted = data.profile.visibility === 'groups' && data.profile.id !== user?.id && data.stats === null;

  return (
    <>
      <Stack.Screen options={{ title: `@${data.profile.username}` }} />
      <ScrollView>
        <AthleteProfileView data={data} isMe={data.profile.id === user?.id} onChanged={load} />
        {restricted && (
          <Txt muted style={{ padding: 16 }}>
            Este atleta mostra recordes, fotos e estatísticas só para quem treina nos mesmos grupos.
          </Txt>
        )}
      </ScrollView>
    </>
  );
}
