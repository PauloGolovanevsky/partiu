import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  LEVEL_LABELS,
  PERIODS,
  PROFILE_PROMPTS,
  WEEKDAYS_SHORT,
  firstError,
  fullProfileSchema,
  isUsernameAvailable,
  listSports,
  saveFullProfile,
  savePrompts,
  saveProfileSports,
  type FullProfileInput,
  type Sport,
  type SportPick,
} from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { pickAndUpload } from '../../src/lib/media';
import { Avatar, Button, Chip, Divider, ErrorText, Field, Section, Txt } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

type Period = 'manha' | 'tarde' | 'noite';
const LEVELS = ['iniciante', 'intermediario', 'avancado'] as const;

/** Edição completa do perfil, organizada em seções curtas. */
export default function EditarPerfil() {
  const { user, profile, refreshProfile } = useAuth();
  const [f, setF] = useState<FullProfileInput | null>(null);
  const [sports, setSports] = useState<Sport[]>([]);
  const [picks, setPicks] = useState<SportPick[]>([]);
  const [prompts, setPrompts] = useState<{ prompt_key: string; answer: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile || !user) return;
    setF({
      full_name: profile.full_name,
      username: profile.username ?? '',
      city: profile.city,
      bio: profile.bio,
      tagline: profile.tagline,
      current_goal: profile.current_goal,
      pronouns: profile.pronouns,
      instagram: profile.instagram,
      strava_url: profile.strava_url,
      avatar_url: profile.avatar_url,
      cover_url: profile.cover_url,
      preferred_days: profile.preferred_days,
      preferred_periods: profile.preferred_periods as Period[],
      visibility: profile.visibility,
    });
    listSports(supabase).then(setSports);
    supabase
      .from('profile_sports')
      .select('sport_id, level, since_year, is_primary')
      .eq('profile_id', user.id)
      .then(({ data }) => setPicks(((data ?? []) as SportPick[]).sort((a, b) => Number(b.is_primary) - Number(a.is_primary))));
    supabase
      .from('profile_prompts')
      .select('prompt_key, answer')
      .eq('profile_id', user.id)
      .order('sort')
      .then(({ data }) => setPrompts(data ?? []));
  }, [profile, user]);

  if (!f || !user) return <Txt muted style={{ padding: 24 }}>Carregando…</Txt>;

  const set = <K extends keyof FullProfileInput>(k: K, v: FullProfileInput[K]) => setF((p) => (p ? { ...p, [k]: v } : p));

  async function upload(kind: 'avatars' | 'covers') {
    try {
      const url = await pickAndUpload(user!.id, kind, kind === 'covers' ? [16, 9] : [1, 1]);
      if (url) set(kind === 'avatars' ? 'avatar_url' : 'cover_url', url);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function save() {
    setError('');
    const parsed = fullProfileSchema.safeParse(f);
    if (!parsed.success) return setError(firstError(parsed.error));
    if (!(await isUsernameAvailable(supabase, parsed.data.username, user!.id))) return setError('Esse @ já está em uso.');
    setBusy(true);
    try {
      await saveFullProfile(supabase, user!.id, f!);
      await saveProfileSports(supabase, user!.id, picks.map((p, i) => ({ ...p, is_primary: i === 0 })));
      await savePrompts(supabase, user!.id, prompts);
      await refreshProfile();
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const usedPrompts = new Set(prompts.map((p) => p.prompt_key));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <Section title="Fotos">
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <Pressable onPress={() => upload('avatars')} style={{ alignItems: 'center', gap: 6 }}>
              <Avatar name={f.full_name} url={f.avatar_url} size={80} />
              <Txt weight="semibold" style={{ color: colors.quadra, fontSize: 14 }}>
                Perfil
              </Txt>
            </Pressable>
            <Pressable onPress={() => upload('covers')} style={{ flex: 1, gap: 6 }}>
              <View style={{ height: 80, borderRadius: radius.md, backgroundColor: colors.concreto, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                {f.cover_url ? (
                  <Image source={{ uri: f.cover_url }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Txt muted>Sem capa</Txt>
                )}
              </View>
              <Txt weight="semibold" style={{ color: colors.quadra, fontSize: 14, textAlign: 'center' }}>
                Capa
              </Txt>
            </Pressable>
          </View>
        </Section>
        <Divider />

        <Section title="Quem é você">
          <Field label="Nome" value={f.full_name} onChangeText={(v) => set('full_name', v)} />
          <Field label="@ de usuário" value={f.username} onChangeText={(v) => set('username', v.toLowerCase().replace(/\s/g, ''))} autoCapitalize="none" autoCorrect={false} />
          <Field label="Lema" value={f.tagline ?? ''} onChangeText={(v) => set('tagline', v)} maxLength={80} placeholder="Ex.: Nenhum treino é perdido" />
          <Field label="Sobre você" value={f.bio ?? ''} onChangeText={(v) => set('bio', v)} multiline maxLength={500} placeholder="Há quanto tempo treina, o que te move, o que procura num grupo" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Cidade" value={f.city ?? ''} onChangeText={(v) => set('city', v)} />
            </View>
            <View style={{ width: 120 }}>
              <Field label="Pronomes" value={f.pronouns ?? ''} onChangeText={(v) => set('pronouns', v)} placeholder="ela/dela" maxLength={20} />
            </View>
          </View>
          <Field label="Meta atual" value={f.current_goal ?? ''} onChangeText={(v) => set('current_goal', v)} maxLength={140} placeholder="Ex.: Pedalar 100 km num dia até julho" />
        </Section>
        <Divider />

        <Section title="Esportes" action={`${picks.length} escolhido${picks.length === 1 ? '' : 's'}`}>
          <Txt muted style={{ fontSize: 14 }}>
            O primeiro da lista é o principal. Toque para adicionar ou remover.
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {sports.map((s) => {
              const on = picks.some((p) => p.sport_id === s.id);
              return (
                <Chip
                  key={s.id}
                  label={`${s.emoji} ${s.name}`}
                  active={on}
                  onPress={() => setPicks((p) => (on ? p.filter((x) => x.sport_id !== s.id) : [...p, { sport_id: s.id, level: 'iniciante' }]))}
                />
              );
            })}
          </View>
          {picks.map((pk, idx) => {
            const sp = sports.find((s) => s.id === pk.sport_id);
            if (!sp) return null;
            return (
              <View key={pk.sport_id} style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.linha, paddingTop: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Txt weight="bold">
                    {sp.emoji} {sp.name}
                    {idx === 0 ? '  · principal' : ''}
                  </Txt>
                  {idx > 0 && (
                    <Pressable onPress={() => setPicks((p) => [pk, ...p.filter((x) => x.sport_id !== pk.sport_id)])}>
                      <Txt weight="semibold" style={{ color: colors.quadra, fontSize: 14 }}>
                        Tornar principal
                      </Txt>
                    </Pressable>
                  )}
                </View>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {LEVELS.map((l) => (
                    <Chip key={l} label={LEVEL_LABELS[l]} active={pk.level === l} onPress={() => setPicks((p) => p.map((x) => (x.sport_id === pk.sport_id ? { ...x, level: l } : x)))} />
                  ))}
                </View>
                <Field
                  label="Pratica desde (ano)"
                  value={pk.since_year ? String(pk.since_year) : ''}
                  onChangeText={(v) => {
                    const n = Number(v.replace(/\D/g, '').slice(0, 4));
                    setPicks((p) => p.map((x) => (x.sport_id === pk.sport_id ? { ...x, since_year: n >= 1950 && n <= 2100 ? n : null } : x)));
                  }}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="2019"
                />
              </View>
            );
          })}
        </Section>
        <Divider />

        <Section title="Rotina de treino">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {WEEKDAYS_SHORT.map((d, i) => (
              <Chip
                key={d}
                label={d}
                active={(f.preferred_days ?? []).includes(i)}
                onPress={() => set('preferred_days', (f.preferred_days ?? []).includes(i) ? f.preferred_days!.filter((x) => x !== i) : [...(f.preferred_days ?? []), i].sort())}
              />
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {PERIODS.map((p) => {
              const cur = (f.preferred_periods ?? []) as Period[];
              return (
                <Chip key={p.key} label={p.label} active={cur.includes(p.key)} onPress={() => set('preferred_periods', cur.includes(p.key) ? cur.filter((x) => x !== p.key) : [...cur, p.key])} />
              );
            })}
          </View>
        </Section>
        <Divider />

        <Section title="Perguntas" action={`${prompts.length} de 3`}>
          <Txt muted style={{ fontSize: 14 }}>
            Respostas curtas e específicas puxam mais conversa no grupo.
          </Txt>
          {prompts.map((q, i) => (
            <View key={q.prompt_key} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Txt weight="bold" style={{ flex: 1 }}>
                  {PROFILE_PROMPTS.find((x) => x.key === q.prompt_key)?.label}
                </Txt>
                <Pressable onPress={() => setPrompts((p) => p.filter((_, j) => j !== i))}>
                  <Txt weight="semibold" style={{ color: colors.alerta, fontSize: 14 }}>
                    Remover
                  </Txt>
                </Pressable>
              </View>
              <Field
                label="Sua resposta"
                value={q.answer}
                onChangeText={(v) => setPrompts((p) => p.map((x, j) => (j === i ? { ...x, answer: v } : x)))}
                maxLength={240}
                placeholder={PROFILE_PROMPTS.find((x) => x.key === q.prompt_key)?.placeholder}
                multiline
              />
            </View>
          ))}
          {prompts.length < 3 && (
            <View style={{ gap: 6 }}>
              <Txt weight="semibold">Escolha uma pergunta</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {PROFILE_PROMPTS.filter((x) => !usedPrompts.has(x.key)).map((x) => (
                  <Chip key={x.key} label={x.label} onPress={() => setPrompts((p) => [...p, { prompt_key: x.key, answer: '' }])} />
                ))}
              </View>
            </View>
          )}
        </Section>
        <Divider />

        <Section title="Redes">
          <Field label="Instagram" value={f.instagram ?? ''} onChangeText={(v) => set('instagram', v)} autoCapitalize="none" placeholder="@seuperfil" />
          <Field label="Perfil no Strava" value={f.strava_url ?? ''} onChangeText={(v) => set('strava_url', v)} autoCapitalize="none" placeholder="https://www.strava.com/athletes/…" />
        </Section>
        <Divider />

        <Section title="Privacidade">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt weight="semibold">Perfil completo só para minha turma</Txt>
              <Txt muted style={{ fontSize: 13 }}>
                Recordes, fotos e estatísticas ficam visíveis só para quem está nos mesmos grupos. Nome, foto e cidade continuam públicos.
              </Txt>
            </View>
            <Switch
              value={f.visibility === 'groups'}
              onValueChange={(v) => set('visibility', v ? 'groups' : 'public')}
              trackColor={{ true: colors.quadra, false: colors.linha }}
              thumbColor="#fff"
            />
          </View>
        </Section>

        <View style={{ padding: 16, gap: 10 }}>
          <ErrorText>{error}</ErrorText>
          <Button label="Salvar perfil" onPress={save} loading={busy} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

