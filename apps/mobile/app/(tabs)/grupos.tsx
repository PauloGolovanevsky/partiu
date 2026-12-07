import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { Link, router, useFocusEffect } from 'expo-router';
import { ROLE_LABELS, getMyGroups } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { Button, H, Tag, Txt } from '../../src/components/ui';
import { colors } from '../../src/theme';

type Item = Awaited<ReturnType<typeof getMyGroups>>[number];

export default function Grupos() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return setItems([]);
    setItems(await getMyGroups(supabase, user.id).catch(() => []));
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user)
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <H>Seus grupos aparecem aqui</H>
        <Button label="Entrar" onPress={() => router.push('/entrar')} />
      </View>
    );

  return (
    <FlatList
      data={(items ?? []).filter((i) => i.group)}
      keyExtractor={(i) => i.group!.id}
      contentContainerStyle={{ paddingBottom: 24 }}
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.linha, marginLeft: 76 }} />}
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
      ListHeaderComponent={
        <View style={{ padding: 16, flexDirection: 'row', gap: 8 }}>
          <Button label="Encontrar grupos" variant="outline" small onPress={() => router.push('/explorar')} style={{ flex: 1 }} />
          <Button label="Criar grupo" small onPress={() => router.push('/criar')} style={{ flex: 1 }} />
        </View>
      }
      ListEmptyComponent={
        items ? (
          <View style={{ padding: 16, gap: 8 }}>
            <H size={24}>Nenhum grupo ainda</H>
            <Txt muted>Entre em um grupo para ver a agenda e conversar com a turma.</Txt>
          </View>
        ) : undefined
      }
      renderItem={({ item }) => {
        const g = item.group!;
        return (
          <Link href={`/g/${g.slug}`} asChild>
            <Pressable style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: pressed ? colors.concreto : colors.papel })}>
              <View style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: colors.concreto, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 26 }}>{g.sport?.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Txt weight="bold" numberOfLines={1}>
                  {g.name}
                </Txt>
                <Txt muted style={{ fontSize: 13 }}>
                  {g.neighborhood || g.city} · {g.member_count} membros
                </Txt>
              </View>
              {item.status === 'pending' ? <Tag label="Aguardando" tone="yellow" /> : item.role !== 'member' ? <Tag label={ROLE_LABELS[item.role]} tone="green" /> : null}
            </Pressable>
          </Link>
        );
      }}
    />
  );
}
