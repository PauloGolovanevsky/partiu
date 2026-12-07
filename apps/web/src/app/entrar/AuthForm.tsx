'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { friendlyError } from '@partiu/shared';
import { supabaseBrowser } from '@/lib/supabase';
import { ErrorText } from '@/components/ui';

type Mode = 'entrar' | 'cadastrar' | 'recuperar';

export function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/explorar';
  const [mode, setMode] = useState<Mode>('entrar');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get('erro') === 'link' ? 'O link expirou ou já foi usado. Entre com e-mail e senha.' : '');
  const [notice, setNotice] = useState('');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const sb = supabaseBrowser();
    try {
      if (mode === 'entrar') {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(next);
        router.refresh();
      } else if (mode === 'cadastrar') {
        if (name.trim().length < 2) throw new Error('Informe seu nome.');
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
        });
        if (error) throw error;
        if (data.session) {
          router.push(next);
          router.refresh();
        } else {
          setNotice(`Enviamos um link de confirmação para ${email}. Abra o e-mail para ativar sua conta.`);
        }
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/perfil` });
        if (error) throw error;
        setNotice('Se houver uma conta com esse e-mail, você vai receber um link para entrar e trocar a senha.');
      }
    } catch (err) {
      setError(friendlyError((err as Error).message));
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Mode, string> = {
    entrar: 'Entrar no Partiu',
    cadastrar: 'Criar sua conta',
    recuperar: 'Recuperar acesso',
  };
  const cta: Record<Mode, string> = { entrar: 'Entrar', cadastrar: 'Criar conta', recuperar: 'Enviar link' };

  return (
    <div className="panel p-7">
      <h1 className="text-4xl">{titles[mode]}</h1>
      <p className="mt-1 text-meio-fio">
        {mode === 'cadastrar' ? 'Grátis. Leva menos de um minuto.' : mode === 'recuperar' ? 'Informe o e-mail da sua conta.' : 'Bom te ver de novo.'}
      </p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        {mode === 'cadastrar' && (
          <label className="field">
            <span>Nome</span>
            <input className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
        )}
        <label className="field">
          <span>E-mail</span>
          <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        {mode !== 'recuperar' && (
          <label className="field">
            <span>Senha</span>
            <input
              className="input"
              type="password"
              minLength={6}
              autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {mode === 'cadastrar' && <small>Mínimo de 6 caracteres.</small>}
          </label>
        )}
        <ErrorText>{error}</ErrorText>
        {notice && <p className="rounded-lg bg-quadra-claro px-3 py-2 text-sm font-medium text-quadra">{notice}</p>}
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Aguarde…' : cta[mode]}
        </button>
      </form>
      <div className="mt-5 flex flex-col gap-1 text-sm">
        {mode !== 'entrar' && (
          <button className="text-left font-semibold text-quadra" onClick={() => setMode('entrar')}>
            Já tenho conta
          </button>
        )}
        {mode !== 'cadastrar' && (
          <button className="text-left font-semibold text-quadra" onClick={() => setMode('cadastrar')}>
            Criar uma conta
          </button>
        )}
        {mode === 'entrar' && (
          <button className="text-left text-meio-fio" onClick={() => setMode('recuperar')}>
            Esqueci minha senha
          </button>
        )}
      </div>
    </div>
  );
}
