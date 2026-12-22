import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAthleteProfile, type AthleteProfile } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { Alert } from '../../src/lib/alert';
import { useAuth } from '../../src/lib/auth';
import { AthleteProfileView } from '../../src/components/AthleteProfileView';
import { Button, H, Section, Txt } from '../../src/components/ui';
import { colors } from '../../src/theme';

/** Aba "Você": o próprio perfil + atalhos de conta. */
export default function Voce() {
  const { user, profile, refreshProfile } = useAuth();
  const [data, setData] = useState<AthleteProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);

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
      <SafeAreaView style={{ flex: 1, padding: 24, gap: 12, justifyContent: 'center', backgroundColor: colors.papel }}>
        <H size={36}>Seu perfil de atleta</H>
        <Txt muted>Mostre seus esportes, recordes e fotos para a turma.</Txt>
        <Button label="Criar conta grátis" onPress={() => router.push('/cadastro')} />
        <Button label="Entrar" variant="outline" onPress={() => router.push('/entrar')} />
      </SafeAreaView>
    );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.papel }} edges={['top']}>
      <ScrollView
        style={{ backgroundColor: colors.concreto }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshProfile();
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        {data ? (
          <AthleteProfileView
            data={data}
            isMe
            onChanged={async () => {
              await refreshProfile();
              await load();
            }}
          />
        ) : (
          <Txt muted style={{ padding: 24 }}>
            Carregando…
          </Txt>
        )}
        <Section title="Conta">
          <Pressable onPress={() => router.push('/agenda')} style={{ paddingVertical: 6 }}>
            <Txt weight="semibold">Minha agenda</Txt>
          </Pressable>
          <Pressable onPress={() => router.push('/perfil/editar')} style={{ paddingVertical: 6 }}>
            <Txt weight="semibold">Privacidade do perfil</Txt>
          </Pressable>
          <Pressable
            onPress={() =>
              Alert.alert('Sair da conta?', undefined, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Sair', style: 'destructive', onPress: () => supabase.auth.signOut() },
              ])
            }
            style={{ paddingVertical: 6 }}
          >
            <Txt weight="semibold" style={{ color: colors.alerta }}>
              Sair
            </Txt>
          </Pressable>
        </Section>
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}
