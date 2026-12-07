'use client';

import { useEffect, useRef, useState } from 'react';
import { getMessages, sendMessage, subscribeMessages, type MessageWithAuthor } from '@partiu/shared';
import { supabaseBrowser } from '@/lib/supabase';
import { Avatar } from '@/components/ui';

const timeFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function GroupChat({ groupId, userId }: { groupId: string; userId: string }) {
  const sb = supabaseBrowser();
  const [messages, setMessages] = useState<MessageWithAuthor[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const authors = useRef(new Map<string, MessageWithAuthor['author']>());

  useEffect(() => {
    let active = true;
    getMessages(sb, groupId).then((m) => {
      if (!active) return;
      m.forEach((x) => x.author && authors.current.set(x.author.id, x.author));
      setMessages(m);
    });
    const channel = subscribeMessages(sb, groupId, async (m) => {
      let author = m.user_id ? authors.current.get(m.user_id) ?? null : null;
      if (!author && m.user_id) {
        const { data } = await sb.from('profiles').select('id, full_name, avatar_url, username').eq('id', m.user_id).maybeSingle();
        author = data;
        if (data) authors.current.set(data.id, data);
      }
      setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, { ...m, author }]));
    });
    return () => {
      active = false;
      sb.removeChannel(channel);
    };
  }, [sb, groupId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await sendMessage(sb, groupId, userId, text);
      setText('');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="panel flex flex-col">
      <ol ref={listRef} className="flex h-96 flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && <li className="m-auto text-meio-fio">Comece a conversa com a turma.</li>}
        {messages.map((m) => {
          const mine = m.user_id === userId;
          return (
            <li key={m.id} className={`flex max-w-[85%] gap-2 ${mine ? 'self-end flex-row-reverse' : ''}`}>
              {!mine && <Avatar name={m.author?.full_name ?? '?'} url={m.author?.avatar_url} size={30} />}
              <div className={`rounded-2xl px-3 py-2 ${mine ? 'bg-quadra text-white' : 'bg-concreto'}`}>
                {!mine && <p className="text-sm font-semibold">{m.author?.full_name || 'Atleta'}</p>}
                <p className="whitespace-pre-line break-words">{m.body}</p>
                <p className={`text-right text-xs ${mine ? 'text-white/70' : 'text-meio-fio'}`}>{timeFmt.format(new Date(m.created_at))}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <form onSubmit={submit} className="flex gap-2 border-t border-linha p-3">
        <label htmlFor="chat-input" className="sr-only">
          Mensagem
        </label>
        <input id="chat-input" className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Escreva uma mensagem" />
        <button className="btn btn-primary" disabled={sending || !text.trim()}>
          Enviar
        </button>
      </form>
    </div>
  );
}
