import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatClock, getMessages, sendMessage, subscribeMessages, type MessageWithAuthor } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { Icon } from '../../src/components/Icon';
import { Avatar, Input, Txt, Vazio } from '../../src/components/ui';
import { radius, useColors } from '../../src/theme';

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [messages, setMessages] = useState<MessageWithAuthor[]>([]);
  const [text, setText] = useState('');
  const authors = useRef(new Map<string, MessageWithAuthor['author']>());
  const list = useRef<FlatList<MessageWithAuthor>>(null);

  useEffect(() => {
    getMessages(supabase, id).then((m) => {
      m.forEach((x) => x.author && authors.current.set(x.author.id, x.author));
      setMessages(m);
    });
    const ch = subscribeMessages(supabase, id, async (m) => {
      let author = m.user_id ? authors.current.get(m.user_id) ?? null : null;
      if (!author && m.user_id) {
        const { data } = await supabase.from('profiles').select('id, full_name, avatar_url, username').eq('id', m.user_id).maybeSingle();
        author = data;
        if (data) authors.current.set(data.id, data);
      }
      setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, { ...m, author }]));
    });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [id]);

  async function send() {
    if (!user || !text.trim()) return;
    const body = text;
    setText('');
    await sendMessage(supabase, id, user.id, body).catch(() => setText(body));
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={<Vazio title="Comece a conversa" text="Combine o ritmo, a carona ou o café depois do treino." />}
        renderItem={({ item: m }) => {
          const mine = m.user_id === user?.id;
          const fg = mine ? colors.sobreAcao : colors.texto;
          return (
            <View style={{ flexDirection: 'row', gap: 10, maxWidth: '85%', alignSelf: mine ? 'flex-end' : 'flex-start', alignItems: 'flex-end' }}>
              {!mine && (
                <Pressable accessibilityLabel={`Perfil de ${m.author?.full_name ?? 'atleta'}`} onPress={() => m.author?.username && router.push(`/u/${m.author.username}`)}>
                  <Avatar name={m.author?.full_name ?? '?'} url={m.author?.avatar_url} size={32} />
                </Pressable>
              )}
              <View style={{ flexShrink: 1, backgroundColor: mine ? colors.acao : colors.superficie, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, gap: 2 }}>
                {!mine && (
                  <Txt weight="bold" size={14}>
                    {m.author?.full_name || 'Atleta'}
                  </Txt>
                )}
                <Txt style={{ color: fg }}>{m.body}</Txt>
                <Txt size={12} style={{ textAlign: 'right', color: fg, opacity: 0.75, lineHeight: 15 }}>
                  {formatClock(m.created_at)}
                </Txt>
              </View>
            </View>
          );
        }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, paddingBottom: Math.max(insets.bottom, 12), borderTopWidth: 1, borderTopColor: colors.linha }}>
        <Input accessibilityLabel="Mensagem" style={{ flex: 1, minHeight: 48, maxHeight: 140 }} value={text} onChangeText={setText} placeholder="Mensagem" maxLength={2000} multiline rows={1} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          disabled={!text.trim()}
          onPress={send}
          style={{ width: 48, height: 48, borderRadius: radius.controle, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.acao, opacity: text.trim() ? 1 : 0.45 }}
        >
          <Icon name="paper-plane-right" size={22} color={colors.sobreAcao} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
