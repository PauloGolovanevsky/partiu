import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { authRedirect, friendlyAuthError, sendEmailCode, verifyEmailCode } from '../../src/lib/socialAuth';
import { Button, ErrorText, Field, H, Input, Notice, TextButton, Txt } from '../../src/components/ui';
import { GUTTER, fonts } from '../../src/theme';

type Step = 'email' | 'password' | 'code' | 'reset';

/**
 * Fluxo de e-mail em etapas curtas (uma decisão por tela):
 * e-mail → senha (ou código de 6 dígitos) → pronto.
 */
export default function EmailAuth() {
  const { mode } = useLocalSearchParams<{ mode?: 'signup' | 'login' }>();
  const [isSignup, setIsSignup] = useState(mode === 'signup');
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  async function wrap(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (e) {
      setError(friendlyAuthError((e as Error).message));
    } finally {
      setBusy(false);
    }
  }

  const doPassword = () =>
    wrap(async () => {
      if (isSignup) {
        if (name.trim().length < 2) throw new Error('Informe seu nome.');
        if (password.length < 8) throw new Error('Use uma senha com pelo menos 8 caracteres.');
        const { data, error } = await supabase.auth.signUp({ email: email.trim().toLowerCase(), password, options: { data: { full_name: name.trim() }, emailRedirectTo: authRedirect } });
        if (error) throw error;
        if (data.session) router.replace('/');
        else {
          setStep('code');
          setNotice(`Enviamos um e-mail de confirmação para ${email}. Toque no link do e-mail ou digite aqui o código, se ele vier.`);
          setCooldown(60);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (error) throw error;
        router.replace('/');
      }
    });

  const doSendCode = () =>
    wrap(async () => {
      await sendEmailCode(email);
      setStep('code');
      setNotice(`Enviamos um e-mail para ${email}. Toque no link ou digite aqui o código de 6 dígitos, se ele vier.`);
      setCooldown(60);
    });

  const doVerify = () =>
    wrap(async () => {
      await verifyEmailCode(email, code);
      router.replace('/');
    });

  const doEnter = () =>
    wrap(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw error;
      router.replace('/');
    });

  const doReset = () =>
    wrap(async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
      if (error) throw error;
      setNotice('Se houver uma conta com esse e-mail, você vai receber um link para criar uma nova senha.');
    });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: GUTTER, gap: 20 }} keyboardShouldPersistTaps="handled">
        {step === 'email' && (
          <>
            <H size={34}>Qual é o seu e-mail?</H>
            <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" autoFocus textContentType="emailAddress" />
            <ErrorText>{error}</ErrorText>
            <View style={{ gap: 10 }}>
              <Button
                label="Já tenho conta"
                disabled={!validEmail}
                onPress={() => {
                  setIsSignup(false);
                  setStep('password');
                }}
              />
              <Button
                label="Criar conta"
                variant="outline"
                disabled={!validEmail}
                onPress={() => {
                  setIsSignup(true);
                  setStep('password');
                }}
              />
            </View>
            <TextButton label="Receber um código e entrar sem senha" muted onPress={() => (validEmail ? doSendCode() : setError('Digite seu e-mail primeiro.'))} style={{ alignSelf: 'center' }} />
          </>
        )}

        {step === 'password' && (
          <>
            <H size={34}>{isSignup ? 'Crie uma senha' : 'Digite sua senha'}</H>
            <Txt muted>{email}</Txt>
            {isSignup && <Field label="Seu nome" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />}
            <View style={{ gap: 6 }}>
              <Field
                label="Senha"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                textContentType={isSignup ? 'newPassword' : 'password'}
                hint={isSignup ? 'Mínimo de 8 caracteres.' : undefined}
              />
              <TextButton label={showPass ? 'Ocultar senha' : 'Mostrar senha'} muted onPress={() => setShowPass((v) => !v)} style={{ alignSelf: 'flex-start' }} />
            </View>
            <ErrorText>{error}</ErrorText>
            <Button label={isSignup ? 'Criar conta' : 'Entrar'} loading={busy} disabled={!password} onPress={doPassword} />
            {!isSignup && (
              <>
                <Button label="Entrar com código por e-mail" variant="outline" onPress={doSendCode} />
                <TextButton label="Esqueci minha senha" muted onPress={() => setStep('reset')} />
              </>
            )}
          </>
        )}

        {step === 'code' && (
          <>
            <H size={34}>Confira seu e-mail</H>
            <Notice>{notice}</Notice>
            <Input
              accessibilityLabel="Código de 6 dígitos"
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              autoFocus
              maxLength={6}
              style={{ fontFamily: fonts.bold, fontSize: 36, letterSpacing: 12, textAlign: 'center', paddingVertical: 14 }}
            />
            <ErrorText>{error}</ErrorText>
            <Button label="Confirmar" loading={busy} disabled={code.length < 6} onPress={doVerify} />
            {password ? <Button label="Já toquei no link, entrar" variant="outline" loading={busy} onPress={doEnter} /> : null}
            <TextButton muted label={cooldown > 0 ? `Reenviar código em ${cooldown}s` : 'Reenviar código'} onPress={() => cooldown <= 0 && doSendCode()} />
          </>
        )}

        {step === 'reset' && (
          <>
            <H size={34}>Recuperar acesso</H>
            <Txt muted>Vamos mandar um link para {email}.</Txt>
            <Notice>{notice}</Notice>
            <ErrorText>{error}</ErrorText>
            <Button label="Enviar link" loading={busy} onPress={doReset} />
            <Button label="Entrar com código" variant="outline" onPress={doSendCode} />
          </>
        )}

        {step === 'email' ? null : (
          <TextButton
            label="Usar outro e-mail"
            onPress={() => {
              setError('');
              setNotice('');
              setStep('email');
            }}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
