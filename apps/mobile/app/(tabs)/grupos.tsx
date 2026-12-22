import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ROLE_LABELS, formatMembers, getMyGroups } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { SportIcon } from '../../src/components/Icon';
import { Button, Foto, Txt, Vazio } from '../../src/components/ui';
import { GUTTER, radius, useColors } from '../../src/theme';

type Item = Awaited<ReturnType<typeof getMyGroups>>[number];

export default function Grupos() {
  const colors = useColors();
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
      <View style={{ padding: GUTTER }}>
        <Vazio title="Seus grupos aparecem aqui" text="Entre na sua conta para ver a agenda e conversar com a turma.">
          <Button label="Entrar" onPress={() => router.push('/entrar')} />
        </Vazio>
      </View>
    );

  const list = (items ?? []).filter((i) => i.group);

  return (
    <FlatList
      data={list}
      keyExtractor={(i) => i.group!.id}
      contentContainerStyle={{ padding: GUTTER, gap: 20 }}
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
      ListFooterComponent={list.length ? <Button label="Encontrar mais grupos" variant="outline" onPress={() => router.push('/explorar')} style={{ marginTop: 12 }} /> : undefined}
      ListEmptyComponent={
        items ? (
          <Vazio title="Você ainda não tem turma" text="Entre em um grupo para ver a agenda, confirmar presença e conversar.">
            <Button label="Explorar grupos" onPress={() => router.push('/explorar')} />
            <Button label="Criar um grupo" variant="outline" onPress={() => router.push('/criar')} />
          </Vazio>
        ) : undefined
      }
      renderItem={({ item }) => {
        const g = item.group!;
        const papel = item.status === 'pending' ? 'Aguardando aprovação' : item.role !== 'member' ? ROLE_LABELS[item.role] : null;
        return (
            <Pressable accessibilityRole="link" onPress={() => router.push(`/g/${g.slug}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, opacity: pressed ? 0.7 : 1 })}>
              {g.cover_url ? (
                <Foto url={g.cover_url} luz="dia" style={{ width: 64, height: 64, borderRadius: radius.foto }} />
              ) : (
                <View style={{ width: 64, height: 64, borderRadius: radius.foto, backgroundColor: colors.superficie, alignItems: 'center', justifyContent: 'center' }}>
                  <SportIcon slug={g.sport?.slug} size={30} />
                </View>
              )}
              <View style={{ flex: 1, gap: 3 }}>
                <Txt weight="bold" size={18} numberOfLines={1}>
                  {g.name}
                </Txt>
                <Txt muted size={15} numberOfLines={1}>
                  {[g.neighborhood || g.city, formatMembers(g.member_count)].join(', ')}
                </Txt>
                {papel ? (
                  <Txt weight="semibold" size={14}>
                    {papel}
                  </Txt>
                ) : null}
              </View>
            </Pressable>
        );
      }}
    />
  );
}
