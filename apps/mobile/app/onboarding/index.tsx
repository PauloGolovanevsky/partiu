import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { isUsernameAvailable, saveFullProfile, usernameSchema } from '@partiu/shared';
import { useAuth } from '../../src/lib/auth';
import { supabase } from '../../src/lib/supabase';
import { pickAndUpload } from '../../src/lib/media';
import { OnboardingFrame } from '../../src/components/OnboardingFrame';
import { Avatar, ErrorText, Field, Txt } from '../../src/components/ui';
import { colors } from '../../src/theme';

/** Etapa 1: quem é você (foto, nome, @ e lema). */
export default function StepPerfil() {
  const { user, profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [tagline, setTagline] = useState(profile?.tagline ?? '');
  const [avatar, setAvatar] = useState<string | null>(profile?.avatar_url ?? null);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile) return;
    setName((n) => n || profile.full_name);
    setUsername((u) => u || profile.username || '');
    setAvatar((a) => a ?? profile.avatar_url);
  }, [profile]);

  useEffect(() => {
    const parsed = usernameSchema.safeParse(username);
    if (!parsed.success) return setAvailable(null);
    const t = setTimeout(() => isUsernameAvailable(supabase, parsed.data, user?.id).then(setAvailable), 400);
    return () => clearTimeout(t);
  }, [username, user?.id]);

  async function pick() {
    if (!user) return;
    try {
      const url = await pickAndUpload(user.id, 'avatars');
      if (url) setAvatar(url);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function next() {
    if (!user || !profile) return;
    setBusy(true);
    setError('');
    try {
      await saveFullProfile(supabase, user.id, { ...profile, full_name: name, username, tagline, avatar_url: avatar, preferred_periods: profile.preferred_periods as ('manha' | 'tarde' | 'noite')[] });
      await refreshProfile();
      router.push('/onboarding/esportes');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const usernameHint =
    available === false ? 'Esse @ já está em uso.' : available ? 'Disponível.' : 'Letras sem acento, números, ponto ou _ (3 a 24).';

  return (
    <OnboardingFrame
      step={1}
      title="Monte seu perfil de atleta"
      subtitle="É assim que a turma vai te reconhecer nos treinos."
      cta="Continuar"
      onNext={next}
      busy={busy}
      disabled={name.trim().length < 2 || available === false || !usernameSchema.safeParse(username).success}
    >
      <Pressable accessibilityRole="button" accessibilityLabel="Escolher foto de perfil" onPress={pick} style={{ alignSelf: 'center', alignItems: 'center', gap: 8 }}>
        <Avatar name={name || '?'} url={avatar} size={104} />
        <Txt weight="semibold" style={{ color: colors.quadra }}>
          {avatar ? 'Trocar foto' : 'Adicionar foto'}
        </Txt>
      </Pressable>
      <Field label="Nome" value={name} onChangeText={setName} autoComplete="name" />
      <View>
        <Field
          label="Seu @"
          value={username}
          onChangeText={(v) => setUsername(v.toLowerCase().replace(/\s/g, ''))}
          autoCapitalize="none"
          autoCorrect={false}
          hint={usernameHint}
        />
      </View>
      <Field
        label="Seu lema (opcional)"
        value={tagline}
        onChangeText={setTagline}
        maxLength={80}
        placeholder="Ex.: Devagar e sempre, mas sempre"
      />
      <ErrorText>{error}</ErrorText>
    </OnboardingFrame>
  );
}
