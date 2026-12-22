import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, ScrollView as HScroll, View } from 'react-native';
import { router } from 'expo-router';
import {
  DEFAULT_CENTER,
  LEVELS,
  LEVEL_LABELS,
  WEEKDAYS_SHORT,
  addSchedule,
  createGroup,
  firstError,
  groupSchema,
  listSports,
  setGroupWhatsapp,
  type GroupInput,
  type Sport,
} from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { useLocation } from '../../src/lib/location';
import { Button, Chip, Chips, ErrorText, Field, Section, TextButton, Toggle, Txt, Vazio } from '../../src/components/ui';
import { PointPicker } from '../../src/components/GroupsMap';
import { GUTTER } from '../../src/theme';

type Slot = { weekday: number; start_time: string; title: string };

export default function Criar() {
  const { user } = useAuth();
  const loc = useLocation();
  const [sports, setSports] = useState<Sport[]>([]);
  const [f, setF] = useState<GroupInput>({
    name: '',
    description: '',
    sport_id: 0,
    level: 'todos',
    city: '',
    neighborhood: '',
    meeting_point: '',
    lat: null,
    lng: null,
    beginner_friendly: true,
    women_only: false,
    is_free: true,
    pace_info: '',
    instagram: '',
    join_policy: 'open',
    is_public: true,
  });
  const [whatsapp, setWhatsapp] = useState('');
  const [slots, setSlots] = useState<Slot[]>([{ weekday: 6, start_time: '07:00', title: 'Treino' }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listSports(supabase)
      .then((sp) => {
        setSports(sp);
        setF((p) => ({ ...p, sport_id: sp.find((x) => x.slug === 'corrida')?.id ?? sp[0]?.id ?? 0 }));
      })
      .catch(() => {});
  }, []);

  const set = <K extends keyof GroupInput>(k: K, v: GroupInput[K]) => setF((p) => ({ ...p, [k]: v }));

  if (!user)
    return (
      <View style={{ padding: GUTTER }}>
        <Vazio title="Cadastre a sua turma" text="Entre na sua conta para criar um grupo, publicar a agenda e receber novos membros.">
          <Button label="Entrar" onPress={() => router.push('/entrar')} />
        </Vazio>
      </View>
    );

  async function useMyLocation() {
    const c = await loc.request();
    if (c) setF((p) => ({ ...p, lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) }));
  }

  async function submit() {
    setError('');
    const parsed = groupSchema.safeParse(f);
    if (!parsed.success) return setError(firstError(parsed.error));
    for (const sl of slots) if (!/^\d{2}:\d{2}$/.test(sl.start_time)) return setError('Use o formato HH:MM nos horários, ex.: 07:00');
    setBusy(true);
    try {
      const g = await createGroup(supabase, user!.id, f);
      if (whatsapp.trim()) await setGroupWhatsapp(supabase, g.id, whatsapp);
      for (const sl of slots) await addSchedule(supabase, g.id, { ...sl, duration_min: 60 });
      router.push(`/g/${g.slug}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const point = f.lat != null && f.lng != null ? { lat: Number(f.lat), lng: Number(f.lng) } : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ gap: 40, paddingTop: 8, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <Section title="Sobre o grupo" style={{ gap: 18 }}>
          <Field label="Nome do grupo" value={f.name} onChangeText={(v) => set('name', v)} maxLength={80} />
          <Txt weight="semibold" size={15}>
            Modalidade
          </Txt>
          <HScroll horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER }}>
            {sports.map((sp) => (
              <Chip key={sp.id} sport={sp.slug} label={sp.name} active={f.sport_id === sp.id} onPress={() => set('sport_id', sp.id)} />
            ))}
          </HScroll>
          <Txt weight="semibold" size={15}>
            Nível
          </Txt>
          <Chips>
            {LEVELS.map((l) => (
              <Chip key={l} label={LEVEL_LABELS[l]} active={f.level === l} onPress={() => set('level', l)} />
            ))}
          </Chips>
          <Field
            label="Descrição"
            value={f.description}
            onChangeText={(v) => set('description', v)}
            multiline
            placeholder="Como é o treino, o que levar, regras do grupo."
          />
          <Field label="Ritmo ou pace" value={f.pace_info ?? ''} onChangeText={(v) => set('pace_info', v)} placeholder="Ex.: pace 5:30 a 7:00/km" />
          <Toggle label="Aceita iniciantes" value={!!f.beginner_friendly} onChange={(v) => set('beginner_friendly', v)} />
          <Toggle label="Só mulheres" value={!!f.women_only} onChange={(v) => set('women_only', v)} />
          <Toggle label="Gratuito" value={!!f.is_free} onChange={(v) => set('is_free', v)} />
          {!f.is_free && <Field label="Valor" value={f.price_info ?? ''} onChangeText={(v) => set('price_info', v)} placeholder="Ex.: R$ 120/mês" />}
          <Toggle label="Aprovar quem entra" value={f.join_policy === 'approval'} onChange={(v) => set('join_policy', v ? 'approval' : 'open')} />
        </Section>

        <Section title="Onde vocês se encontram" style={{ gap: 18 }}>
          <Field label="Cidade" value={f.city} onChangeText={(v) => set('city', v)} />
          <Field label="Bairro" value={f.neighborhood ?? ''} onChangeText={(v) => set('neighborhood', v)} />
          <Field label="Ponto de encontro" value={f.meeting_point ?? ''} onChangeText={(v) => set('meeting_point', v)} placeholder="Ex.: Portão 3 do parque" />
          <Txt muted size={14}>
            {Platform.OS === 'web' ? 'Marque o ponto exato' : 'Toque no mapa para marcar o ponto exato'}. É assim que o grupo aparece nas buscas por proximidade.
          </Txt>
          <PointPicker value={point} fallback={loc.coords ?? DEFAULT_CENTER} onChange={(v) => setF((p) => ({ ...p, lat: v.lat, lng: v.lng }))} />
          <Button label="Usar minha localização" variant="outline" small onPress={useMyLocation} style={{ alignSelf: 'flex-start' }} />
        </Section>

        <Section title="Agenda fixa" style={{ gap: 18 }}>
          <Txt muted size={14}>
            Os encontros das próximas 4 semanas são criados automaticamente.
          </Txt>
          {slots.map((sl, i) => (
            <View key={i} style={{ gap: 14, paddingTop: i ? 14 : 0 }}>
              <HScroll horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER }}>
                {WEEKDAYS_SHORT.map((d, k) => (
                  <Chip key={d} label={d} active={sl.weekday === k} onPress={() => setSlots((a) => a.map((x, j) => (j === i ? { ...x, weekday: k } : x)))} />
                ))}
              </HScroll>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ width: 104 }}>
                  <Field
                    label="Horário"
                    value={sl.start_time}
                    onChangeText={(v) => setSlots((a) => a.map((x, j) => (j === i ? { ...x, start_time: v } : x)))}
                    placeholder="07:00"
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Nome" value={sl.title} onChangeText={(v) => setSlots((a) => a.map((x, j) => (j === i ? { ...x, title: v } : x)))} />
                </View>
              </View>
              {slots.length > 1 && (
                <TextButton label="Remover horário" danger onPress={() => setSlots((a) => a.filter((_, j) => j !== i))} style={{ alignSelf: 'flex-start' }} />
              )}
            </View>
          ))}
          <Button
            label="Adicionar horário"
            variant="outline"
            small
            onPress={() => setSlots((a) => [...a, { weekday: 2, start_time: '19:00', title: 'Treino' }])}
            style={{ alignSelf: 'flex-start' }}
          />
        </Section>

        <Section title="Contato" style={{ gap: 18 }}>
          <Field
            label="Link do grupo de WhatsApp"
            value={whatsapp}
            onChangeText={setWhatsapp}
            autoCapitalize="none"
            placeholder="https://chat.whatsapp.com/…"
            hint="Só aparece para quem já é membro."
          />
          <Field label="Instagram" value={f.instagram ?? ''} onChangeText={(v) => set('instagram', v)} autoCapitalize="none" placeholder="@seugrupo" />
        </Section>

        <Section>
          <ErrorText>{error}</ErrorText>
          <Button label="Publicar grupo" onPress={submit} loading={busy} />
        </Section>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
