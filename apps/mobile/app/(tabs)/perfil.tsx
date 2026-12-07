import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {
  ROLE_LABELS,
  getMyGroups,
  getProfile,
  getProfileSports,
  listSports,
  setProfileSports,
  updateProfile,
  uploadMedia,
  type Profile,
  type Sport,
} from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { Avatar, Button, Card, Chip, ErrorText, Field, H, Notice, Txt } from '../../src/components/ui';
import { colors } from '../../src/theme';

type MyGroup = Awaited<ReturnType<typeof getMyGroups>>[number];

export default function Perfil() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [sports, setSports] = useState<Sport[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [groups, setGroups] = useState<MyGroup[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    const [p, sp, mine, g] = await Promise.all([
      getProfile(supabase, user.id),
      listSports(supabase),
      getProfileSports(supabase, user.id),
      getMyGroups(supabase, user.id),
    ]).catch((e) => {
      setError(e.message);
      return [null, [], [], []] as const;
    });
    setProfile(p);
    setName(p?.full_name ?? '');
    setCity(p?.city ?? '');
    setBio(p?.bio ?? '');
    setAvatar(p?.avatar_url ?? null);
    setSports([...sp]);
    setSelected([...mine]);
    setGroups([...g]);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user)
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <H>Sua conta no Partiu</H>
        <Txt muted>Entre para entrar em grupos, confirmar presença e conversar com a turma.</Txt>
        <Link href="/entrar" asChild>
          <Button label="Entrar ou criar conta" />
        </Link>
      </View>
    );

  async function pickAvatar() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (res.canceled || !res.assets[0]) return;
    try {
      const asset = res.assets[0];
      const buf = await (await fetch(asset.uri)).arrayBuffer();
      setAvatar(await uploadMedia(supabase, user!.id, buf, asset.mimeType ?? 'image/jpeg', 'avatars'));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function save() {
    setBusy(true);
    setError('');
    setOk('');
    try {
      await updateProfile(supabase, user!.id, { full_name: name, city, bio, avatar_url: avatar });
      await setProfileSports(supabase, user!.id, selected);
      setOk('Perfil salvo.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable accessibilityLabel="Trocar foto" onPress={pickAvatar}>
            <Avatar name={name || '?'} url={avatar} size={72} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <H size={26}>{profile?.full_name || 'Atleta'}</H>
            <Txt muted style={{ fontSize: 14 }}>
              {user.email}
            </Txt>
          </View>
        </View>
        <Field label="Nome" value={name} onChangeText={setName} />
        <Field label="Cidade" value={city} onChangeText={setCity} />
        <Field label="Sobre você" value={bio} onChangeText={setBio} multiline maxLength={500} />
        <Txt weight="semibold" style={{ fontSize: 15 }}>
          O que você pratica
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {sports.map((sp) => {
            const on = selected.includes(sp.id);
            return (
              <Chip
                key={sp.id}
                label={`${sp.emoji} ${sp.name}`}
                active={on}
                onPress={() => setSelected((a) => (on ? a.filter((x) => x !== sp.id) : [...a, sp.id]))}
              />
            );
          })}
        </View>
        <ErrorText>{error}</ErrorText>
        <Notice>{ok}</Notice>
        <Button label="Salvar perfil" onPress={save} loading={busy} />
      </Card>

      <H size={28}>Meus grupos</H>
      {groups.length === 0 && <Txt muted>Você ainda não entrou em nenhum grupo.</Txt>}
      {groups.map(
        (m) =>
          m.group && (
            <Link key={m.group.id} href={`/g/${m.group.slug}`} asChild>
              <Pressable>
                <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Text style={{ fontSize: 26 }}>{m.group.sport?.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Txt weight="bold">{m.group.name}</Txt>
                    <Txt muted style={{ fontSize: 13 }}>
                      {m.status === 'pending' ? 'Aguardando aprovação' : ROLE_LABELS[m.role]} · {m.group.neighborhood || m.group.city}
                    </Txt>
                  </View>
                </Card>
              </Pressable>
            </Link>
          ),
      )}

      <Pressable onPress={() => supabase.auth.signOut()} style={{ paddingVertical: 12 }}>
        <Txt weight="semibold" style={{ color: colors.alerta }}>
          Sair da conta
        </Txt>
      </Pressable>
    </ScrollView>
  );
}
