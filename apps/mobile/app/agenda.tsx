import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { RSVP_LABELS, getMyUpcomingEvents } from '@partiu/shared';
import { supabase } from '../src/lib/supabase';
import { useAuth } from '../src/lib/auth';
import { LinhaTreino } from '../src/components/Treino';
import { Button, Txt, Vazio } from '../src/components/ui';
import { GUTTER, useColors } from '../src/theme';

type Item = Awaited<ReturnType<typeof getMyUpcomingEvents>>[number];

export default function Agenda() {
  const colors = useColors();
  const { user } = useAuth();
  const [items, setItems] = useState<Item[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return setItems([]);
    setItems(await getMyUpcomingEvents(supabase, user.id, 40).catch(() => []));
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user)
    return (
      <View style={{ padding: GUTTER }}>
        <Vazio title="Seus treinos aparecem aqui" text="Entre na sua conta para ver os encontros que você confirmou.">
          <Button label="Entrar" onPress={() => router.push('/entrar')} />
        </Vazio>
      </View>
    );

  return (
    <FlatList
      data={items ?? []}
      keyExtractor={(i) => i.event.id}
      contentContainerStyle={{ padding: GUTTER, gap: 24 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.apoio}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
      ListEmptyComponent={
        items ? (
          <Vazio title="Nada marcado por enquanto" text="Confirme presença em um treino e ele aparece aqui.">
            <Button label="Explorar grupos" onPress={() => router.push('/explorar')} />
          </Vazio>
        ) : undefined
      }
      renderItem={({ item: { status, event: e } }) => (
        <LinhaTreino
          id={e.id}
          startsAt={e.starts_at}
          titulo={e.group?.name ?? e.title}
          detalhe={[e.title, e.meeting_point].filter(Boolean).join(', ')}
          cancelado={e.cancelled}
          direita={
            <Txt weight="semibold" size={15} muted={status !== 'going'}>
              {status === 'going' ? 'Você vai' : RSVP_LABELS[status]}
            </Txt>
          }
        />
      )}
    />
  );
}
