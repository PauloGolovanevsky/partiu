import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { getMessages, sendMessage, subscribeMessages, type MessageWithAuthor } from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { Avatar, Button, Txt, s } from '../../src/components/ui';
import { colors } from '../../src/theme';

const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

export default function ChatScreen() {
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
        contentContainerStyle={{ padding: 16, gap: 10 }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={<Txt muted>Comece a conversa com a turma.</Txt>}
        renderItem={({ item: m }) => {
          const mine = m.user_id === user?.id;
          return (
            <View style={{ flexDirection: mine ? 'row-reverse' : 'row', gap: 8, maxWidth: '85%', alignSelf: mine ? 'flex-end' : 'flex-start' }}>
              {!mine && (
                <Pressable accessibilityLabel={`Perfil de ${m.author?.full_name ?? 'atleta'}`} onPress={() => m.author?.username && router.push(`/u/${m.author.username}`)}>
                  <Avatar name={m.author?.full_name ?? '?'} url={m.author?.avatar_url} size={30} />
                </Pressable>
              )}
              <View style={{ backgroundColor: mine ? colors.quadra : colors.papel, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
                {!mine && (
                  <Txt weight="semibold" style={{ fontSize: 13 }}>
                    {m.author?.full_name || 'Atleta'}
                  </Txt>
                )}
                <Txt style={{ color: mine ? '#fff' : colors.asfalto }}>{m.body}</Txt>
                <Txt style={{ fontSize: 11, textAlign: 'right', color: mine ? 'rgba(255,255,255,0.7)' : colors.meioFio }}>
                  {timeFmt.format(new Date(m.created_at))}
                </Txt>
              </View>
            </View>
          );
        }}
      />
      <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colors.linha, backgroundColor: colors.papel }}>
        <TextInput
          accessibilityLabel="Mensagem"
          style={[s.input, { flex: 1 }]}
          value={text}
          onChangeText={setText}
          placeholder="Escreva uma mensagem"
          placeholderTextColor="#8a948f"
          maxLength={2000}
          multiline
        />
        <Button label="Enviar" onPress={send} disabled={!text.trim()} small />
      </View>
    </KeyboardAvoidingView>
  );
}
