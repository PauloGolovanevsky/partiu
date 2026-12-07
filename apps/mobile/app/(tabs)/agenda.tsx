import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import { RSVP_LABELS, formatRelativeDay, getMyUpcomingEvents } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { Button, Card, H, Tag, Txt } from '../../src/components/ui';

type Item = Awaited<ReturnType<typeof getMyUpcomingEvents>>[number];

export default function Agenda() {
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
      <View style={{ padding: 20, gap: 12 }}>
        <H>Seus treinos aparecem aqui</H>
        <Txt muted>Entre na sua conta para ver os encontros em que você confirmou presença.</Txt>
        <Link href="/entrar" asChild>
          <Button label="Entrar" />
        </Link>
      </View>
    );

  return (
    <FlatList
      data={items ?? []}
      keyExtractor={(i) => i.event.id}
      contentContainerStyle={{ padding: 16, gap: 10 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
      ListEmptyComponent={
        items ? (
          <Card style={{ gap: 8 }}>
            <H size={22}>Nada marcado por enquanto</H>
            <Txt muted>Encontre um grupo na aba Explorar e confirme presença no próximo treino.</Txt>
          </Card>
        ) : undefined
      }
      renderItem={({ item: { status, event: e } }) => (
        <Link href={`/e/${e.id}`} asChild>
          <Pressable>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: e.cancelled ? 0.6 : 1 }}>
              <Text style={{ fontSize: 28 }}>{e.group?.sport?.emoji}</Text>
              <View style={{ flex: 1 }}>
                <H size={22}>{formatRelativeDay(e.starts_at)}</H>
                <Txt weight="semibold">
                  {e.title}, {e.group?.name}
                </Txt>
                {e.cancelled && <Txt style={{ color: '#b3261e', fontSize: 13 }}>Cancelado</Txt>}
              </View>
              <Tag label={RSVP_LABELS[status]} />
            </Card>
          </Pressable>
        </Link>
      )}
    />
  );
}
