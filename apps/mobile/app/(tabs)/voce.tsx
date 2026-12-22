import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAthleteProfile, type AthleteProfile } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { AthleteProfileView } from '../../src/components/AthleteProfileView';
import { Button, Carregando, Vazio } from '../../src/components/ui';
import { GUTTER, useBarraClara, useColors } from '../../src/theme';

/** Aba "Você": o próprio perfil. Conta, tema e sair ficam em Ajustes. */
export default function Voce() {
  const colors = useColors();
  const { user, profile, refreshProfile } = useAuth();
  const [data, setData] = useState<AthleteProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  useBarraClara(!!user && !!data);

  const load = useCallback(async () => {
    if (!profile) return;
    setData(await getAthleteProfile(supabase, profile));
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user)
    return (
      <SafeAreaView style={{ flex: 1, padding: GUTTER, justifyContent: 'center', backgroundColor: colors.fundo }}>
        <Vazio title="Seu perfil de atleta" text="Mostre seus esportes, recordes e fotos para a turma.">
          <Button label="Criar conta ou entrar" onPress={() => router.push('/cadastro')} />
          <Button label="Mudar o tema do app" variant="outline" onPress={() => router.push('/ajustes')} />
        </Vazio>
      </SafeAreaView>
    );

  async function reload() {
    await refreshProfile();
    await load();
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.fundo }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.apoio}
          onRefresh={async () => {
            setRefreshing(true);
            await reload();
            setRefreshing(false);
          }}
        />
      }
    >
      {data ? (
        <AthleteProfileView data={data} isMe onChanged={reload} />
      ) : (
        <SafeAreaView>
          <Carregando />
        </SafeAreaView>
      )}
    </ScrollView>
  );
}
