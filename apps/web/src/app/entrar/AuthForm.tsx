'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { friendlyError } from '@partiu/shared';
import { socialProviders, supabaseBrowser } from '@/lib/supabase';
import { ErrorText } from '@/components/ui';

type Mode = 'entrar' | 'cadastrar';
type Step = 'escolha' | 'senha' | 'codigo' | 'recuperar';

const ERROS: Record<string, string> = {
  link: 'O link expirou ou já foi usado. Tente de novo.',
  cancelado: 'Você cancelou o login. Tente de novo ou use seu e-mail.',
};

function authError(msg: string) {
  if (/provider is not enabled|Unsupported provider/i.test(msg)) return 'Esse método de login ainda não foi ativado. Use o e-mail por enquanto.';
  if (/Token has expired|Invalid token|otp/i.test(msg)) return 'Código inválido ou expirado. Peça um novo.';
  if (/rate limit|too many/i.test(msg)) return 'Muitas tentativas. Aguarde um minuto.';
  return friendlyError(msg);
}

/** Google, Apple, e-mail com senha ou código de 6 dígitos (sem senha). */
export function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/explorar';
  const [mode, setMode] = useState<Mode>(params.get('modo') === 'cadastro' ? 'cadastrar' : 'entrar');
  const [step, setStep] = useState<Step>('escolha');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(ERROS[params.get('erro') ?? ''] ?? '');
  const [notice, setNotice] = useState('');
  // só mostra o que está ativado no Supabase; sem resposta, fica o Google
  const [ativos, setAtivos] = useState({ google: true, apple: false });
  const sb = supabaseBrowser();

  useEffect(() => {
    socialProviders().then(setAtivos).catch(() => {});
  }, []);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const callback = `${origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (e) {
      setError(authError((e as Error).message));
    } finally {
      setBusy(false);
    }
  }

  const social = (provider: 'google' | 'apple') =>
    run(async () => {
      const { error } = await sb.auth.signInWithOAuth({
        provider,
        options: { redirectTo: callback, queryParams: provider === 'google' ? { prompt: 'select_account' } : undefined },
      });
      if (error) throw error;
    });

  const withPassword = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (mode === 'entrar') {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(next);
        router.refresh();
      } else {
        if (name.trim().length < 2) throw new Error('Informe seu nome.');
        if (password.length < 8) throw new Error('Use uma senha com pelo menos 8 caracteres.');
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: callback } });
        if (error) throw error;
        if (data.session) {
          router.push(next);
          router.refresh();
        } else {
          setStep('codigo');
          setNotice(`Enviamos um código de confirmação para ${email}. Você também pode clicar no link do e-mail.`);
        }
      }
    });
  };

  const sendCode = () =>
    run(async () => {
      const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: callback } });
      if (error) throw error;
      setStep('codigo');
      setNotice(`Enviamos um código de 6 dígitos para ${email}.`);
    });

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' });
      if (error) throw error;
      router.push(next);
      router.refresh();
    });
  };

  const reset = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/perfil` });
      if (error) throw error;
      setNotice('Se houver uma conta com esse e-mail, você vai receber um link para entrar e trocar a senha.');
    });
  };

  const isSignup = mode === 'cadastrar';
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  return (
    <div>
      <h1 className="text-4xl">{isSignup ? 'Crie sua conta' : 'Entrar no Partiu'}</h1>
      <p className="mt-1 text-apoio">{isSignup ? 'Grátis. Depois é só escolher seus esportes.' : 'Entre do mesmo jeito que criou a conta.'}</p>

      {step === 'escolha' && (
        <div className="mt-6 flex flex-col gap-3">
          {ativos.google && (
            <button type="button" onClick={() => social('google')} disabled={busy} className="btn btn-primary w-full">
              <GoogleMark /> Continuar com Google
            </button>
          )}
          {ativos.apple && (
            <button type="button" onClick={() => social('apple')} disabled={busy} className="btn btn-primary w-full">
              <AppleMark /> Continuar com Apple
            </button>
          )}
          {(ativos.google || ativos.apple) && (
            <div className="my-2 flex items-center gap-3 text-sm text-apoio">
              <span className="h-px flex-1 bg-linha" /> ou com e-mail <span className="h-px flex-1 bg-linha" />
            </div>
          )}
          <label className="field">
            <span>E-mail</span>
            <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button type="button" className="btn btn-ghost w-full" disabled={!validEmail} onClick={() => setStep('senha')}>
            {isSignup ? 'Continuar' : 'Entrar com senha'}
          </button>
          <button type="button" className="btn btn-ghost w-full" disabled={!validEmail || busy} onClick={sendCode}>
            Receber código por e-mail
          </button>
          <p className="text-xs text-apoio">Com o código você entra sem senha. Se ainda não tiver conta, ela é criada na hora.</p>
        </div>
      )}

      {step === 'senha' && (
        <form onSubmit={withPassword} className="mt-6 flex flex-col gap-4">
          <p className="text-sm text-apoio">{email}</p>
          {isSignup && (
            <label className="field">
              <span>Seu nome</span>
              <input className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
          )}
          <label className="field">
            <span>{isSignup ? 'Crie uma senha' : 'Senha'}</span>
            <input
              className="input"
              type="password"
              minLength={isSignup ? 8 : 6}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
            />
            {isSignup && <small>Mínimo de 8 caracteres.</small>}
          </label>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Aguarde…' : isSignup ? 'Criar conta' : 'Entrar'}
          </button>
          {!isSignup && (
            <button type="button" className="text-left text-sm text-apoio underline" onClick={() => setStep('recuperar')}>
              Esqueci minha senha
            </button>
          )}
        </form>
      )}

      {step === 'codigo' && (
        <form onSubmit={verify} className="mt-6 flex flex-col gap-4">
          <label className="field">
            <span>Código de 6 dígitos</span>
            <input
              className="input text-center font-titulo text-4xl tracking-[0.5em]"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              autoFocus
            />
          </label>
          <button className="btn btn-primary" disabled={busy || code.length < 6}>
            Confirmar
          </button>
          <button type="button" className="text-left text-sm text-apoio underline" onClick={sendCode} disabled={busy}>
            Reenviar código
          </button>
        </form>
      )}

      {step === 'recuperar' && (
        <form onSubmit={reset} className="mt-6 flex flex-col gap-4">
          <p>Vamos enviar um link para {email}.</p>
          <button className="btn btn-primary" disabled={busy}>
            Enviar link
          </button>
        </form>
      )}

      <div className="mt-4 flex flex-col gap-3">
        <ErrorText>{error}</ErrorText>
        {notice && <p className="rounded-lg bg-superficie px-3 py-2 text-sm font-semibold">{notice}</p>}
      </div>

      <div className="mt-5 flex flex-col gap-1 text-sm">
        {step !== 'escolha' && (
          <button className="text-left link" onClick={() => setStep('escolha')}>
            Voltar para as opções
          </button>
        )}
        <button
          className="text-left"
          onClick={() => {
            setMode(isSignup ? 'entrar' : 'cadastrar');
            setStep('escolha');
          }}
        >
          {isSignup ? 'Já tem conta? ' : 'Ainda não tem conta? '}
          <strong className="text-texto underline">{isSignup ? 'Entrar' : 'Criar conta'}</strong>
        </button>
      </div>
      {isSignup && (
        <p className="mt-4 text-xs text-apoio">
          Ao continuar, você concorda com os <a href="/termos" className="underline">Termos e a Política de Privacidade</a>.
        </p>
      )}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg width="16" height="18" viewBox="0 0 384 512" aria-hidden fill="currentColor">
      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  );
}
