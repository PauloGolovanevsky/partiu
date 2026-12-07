import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { friendlyError } from '@partiu/shared';
import { supabase } from '../src/lib/supabase';
import { Button, ErrorText, Field, H, Notice, Txt } from '../src/components/ui';
import { colors } from '../src/theme';

type Mode = 'entrar' | 'cadastrar' | 'recuperar';

export default function Entrar() {
  const [mode, setMode] = useState<Mode>('entrar');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.back();
      } else if (mode === 'cadastrar') {
        if (name.trim().length < 2) throw new Error('Informe seu nome.');
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() } } });
        if (error) throw error;
        if (data.session) router.back();
        else setNotice(`Enviamos um link de confirmação para ${email}. Confirme e volte para entrar.`);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (error) throw error;
        setNotice('Se houver uma conta com esse e-mail, você vai receber um link para trocar a senha.');
      }
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <H size={36}>{mode === 'entrar' ? 'Entrar no Partiu' : mode === 'cadastrar' ? 'Criar sua conta' : 'Recuperar acesso'}</H>
        {mode === 'cadastrar' && <Field label="Nome" value={name} onChangeText={setName} autoComplete="name" />}
        <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        {mode !== 'recuperar' && (
          <Field
            label="Senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'}
            hint={mode === 'cadastrar' ? 'Mínimo de 6 caracteres.' : undefined}
          />
        )}
        <ErrorText>{error}</ErrorText>
        <Notice>{notice}</Notice>
        <Button label={mode === 'entrar' ? 'Entrar' : mode === 'cadastrar' ? 'Criar conta' : 'Enviar link'} onPress={submit} loading={busy} />
        {mode !== 'entrar' && (
          <Pressable onPress={() => setMode('entrar')}>
            <Txt weight="semibold" style={{ color: colors.quadra }}>
              Já tenho conta
            </Txt>
          </Pressable>
        )}
        {mode !== 'cadastrar' && (
          <Pressable onPress={() => setMode('cadastrar')}>
            <Txt weight="semibold" style={{ color: colors.quadra }}>
              Criar uma conta
            </Txt>
          </Pressable>
        )}
        {mode === 'entrar' && (
          <Pressable onPress={() => setMode('recuperar')}>
            <Txt muted>Esqueci minha senha</Txt>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
