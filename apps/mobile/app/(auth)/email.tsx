import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { authRedirect, friendlyAuthError, sendEmailCode, verifyEmailCode } from '../../src/lib/socialAuth';
import { Button, ErrorText, Field, H, Notice, Txt, s } from '../../src/components/ui';
import { colors, fonts } from '../../src/theme';

type Step = 'email' | 'password' | 'code' | 'reset';

/**
 * Fluxo de e-mail em etapas curtas (uma decisão por tela):
 * e-mail → senha (ou código de 6 dígitos) → pronto.
 */
export default function EmailAuth() {
  const { mode = 'login' } = useLocalSearchParams<{ mode?: 'signup' | 'login' }>();
  const isSignup = mode === 'signup';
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
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
        {step === 'email' && (
          <>
            <H size={34}>Qual é o seu e-mail?</H>
            <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" autoFocus textContentType="emailAddress" />
            <Button label="Continuar" disabled={!validEmail} onPress={() => setStep('password')} />
            <Button label="Prefiro receber um código por e-mail" variant="ghost" disabled={!validEmail} loading={busy} onPress={doSendCode} />
            <Txt muted style={{ fontSize: 13 }}>
              Com o código você entra sem senha. Se ainda não tiver conta, ela é criada na hora.
            </Txt>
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
              <Pressable onPress={() => setShowPass((v) => !v)} style={{ alignSelf: 'flex-start' }}>
                <Txt weight="semibold" style={{ color: colors.quadra, fontSize: 14 }}>
                  {showPass ? 'Ocultar senha' : 'Mostrar senha'}
                </Txt>
              </Pressable>
            </View>
            <ErrorText>{error}</ErrorText>
            <Button label={isSignup ? 'Criar conta' : 'Entrar'} loading={busy} disabled={!password} onPress={doPassword} />
            {!isSignup && (
              <>
                <Button label="Entrar com código por e-mail" variant="ghost" onPress={doSendCode} />
                <Pressable onPress={() => setStep('reset')} style={{ paddingVertical: 6 }}>
                  <Txt muted>Esqueci minha senha</Txt>
                </Pressable>
              </>
            )}
          </>
        )}

        {step === 'code' && (
          <>
            <H size={34}>Confira seu e-mail</H>
            <Notice>{notice}</Notice>
            <TextInput
              accessibilityLabel="Código de 6 dígitos"
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              autoFocus
              maxLength={6}
              style={[s.input, { fontFamily: fonts.displayHeavy, fontSize: 36, letterSpacing: 12, textAlign: 'center', paddingVertical: 14 }]}
            />
            <ErrorText>{error}</ErrorText>
            <Button label="Confirmar" loading={busy} disabled={code.length < 6} onPress={doVerify} />
            {password ? <Button label="Já toquei no link, entrar" variant="outline" loading={busy} onPress={doEnter} /> : null}
            <Pressable disabled={cooldown > 0} onPress={doSendCode} style={{ paddingVertical: 6 }}>
              <Txt muted>{cooldown > 0 ? `Reenviar código em ${cooldown}s` : 'Reenviar código'}</Txt>
            </Pressable>
          </>
        )}

        {step === 'reset' && (
          <>
            <H size={34}>Recuperar acesso</H>
            <Txt muted>Vamos mandar um link para {email}.</Txt>
            <Notice>{notice}</Notice>
            <ErrorText>{error}</ErrorText>
            <Button label="Enviar link" loading={busy} onPress={doReset} />
            <Button label="Entrar com código" variant="ghost" onPress={doSendCode} />
          </>
        )}

        {step === 'email' ? null : (
          <Pressable onPress={() => setStep('email')} style={{ paddingVertical: 6 }}>
            <Txt weight="semibold" style={{ color: colors.quadra }}>
              Usar outro e-mail
            </Txt>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
