import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  GENERIC_RECORDS,
  RECORD_TEMPLATES,
  addRecord,
  listSports,
  parseDuration,
  type RecordKind,
  type RecordTemplate,
  type Sport,
} from '@partiu/shared';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { Button, Chip, ErrorText, Field, Section, Txt } from '../../src/components/ui';
import { colors } from '../../src/theme';

const KIND_LABEL: Record<RecordKind, string> = { time: 'Tempo', distance: 'Distância', elevation: 'Altimetria', milestone: 'Conquista' };

/** Registrar recorde ou conquista: modalidade → modelo pronto → valor → detalhes. */
export default function NovoRecorde() {
  const { user } = useAuth();
  const [sports, setSports] = useState<Sport[]>([]);
  const [sportId, setSportId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<RecordKind>('time');
  const [value, setValue] = useState('');
  const [eventName, setEventName] = useState('');
  const [date, setDate] = useState('');
  const [proof, setProof] = useState('');
  const [featured, setFeatured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    Promise.all([listSports(supabase), supabase.from('profile_sports').select('sport_id, is_primary').eq('profile_id', user.id)]).then(([all, mine]) => {
      const mineIds = new Set((mine.data ?? []).map((m) => m.sport_id));
      setSports([...all.filter((s) => mineIds.has(s.id)), ...all.filter((s) => !mineIds.has(s.id))]);
      const primary = (mine.data ?? []).find((m) => m.is_primary)?.sport_id ?? mine.data?.[0]?.sport_id ?? null;
      setSportId(primary);
    });
  }, [user]);

  const sport = sports.find((s) => s.id === sportId);
  const templates: RecordTemplate[] = useMemo(() => (sport && RECORD_TEMPLATES[sport.slug]) || GENERIC_RECORDS, [sport]);

  function pickTemplate(t: RecordTemplate) {
    setTitle(t.title === 'Conquista' ? '' : t.title);
    setKind(t.kind);
    setValue('');
  }

  // data no formato DD/MM/AAAA → AAAA-MM-DD
  function isoDate(v: string): string | null {
    const m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
  }

  async function save() {
    if (!user) return;
    setError('');
    let value_seconds: number | null = null;
    let value_meters: number | null = null;
    if (kind === 'time') {
      value_seconds = parseDuration(value);
      if (!value_seconds) return setError('Informe o tempo como 52:30 ou 1:45:00.');
    } else if (kind === 'distance') {
      const km = Number(value.replace(',', '.'));
      if (!km || km <= 0) return setError('Informe a distância em km, ex.: 21,1');
      value_meters = Math.round(km * 1000);
    } else if (kind === 'elevation') {
      const m = Number(value.replace(/\D/g, ''));
      if (!m) return setError('Informe a altimetria em metros, ex.: 1200');
      value_meters = m;
    }
    if (date && !isoDate(date)) return setError('Use a data no formato DD/MM/AAAA.');
    setBusy(true);
    try {
      await addRecord(supabase, user.id, {
        sport_id: sportId,
        kind,
        title,
        value_seconds,
        value_meters,
        event_name: eventName,
        achieved_on: date ? isoDate(date) : null,
        proof_url: proof,
        featured,
      });
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <Section title="Modalidade">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {sports.map((s) => (
              <Chip key={s.id} label={`${s.emoji} ${s.name}`} active={s.id === sportId} onPress={() => setSportId(s.id)} />
            ))}
          </ScrollView>
        </Section>
        <Section title="O que você quer registrar?">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {templates.map((t) => (
              <Chip key={t.title} label={t.title} active={title === t.title && kind === t.kind} onPress={() => pickTemplate(t)} />
            ))}
            <Chip label="Conquista livre" active={kind === 'milestone'} onPress={() => pickTemplate({ title: 'Conquista', kind: 'milestone' })} />
          </View>
          <Field label="Nome" value={title} onChangeText={setTitle} maxLength={80} placeholder={kind === 'milestone' ? 'Ex.: Terminei minha primeira prova de 21 km' : ''} />
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {(['time', 'distance', 'elevation', 'milestone'] as RecordKind[]).map((k) => (
              <Chip key={k} label={KIND_LABEL[k]} active={kind === k} onPress={() => setKind(k)} />
            ))}
          </View>
          {kind !== 'milestone' && (
            <Field
              label={kind === 'time' ? 'Tempo (h:mm:ss ou mm:ss)' : kind === 'distance' ? 'Distância (km)' : 'Altimetria (m)'}
              value={value}
              onChangeText={setValue}
              keyboardType={kind === 'time' ? 'numbers-and-punctuation' : 'decimal-pad'}
              placeholder={kind === 'time' ? '52:30' : kind === 'distance' ? '21,1' : '1200'}
            />
          )}
        </Section>
        <Section title="Detalhes (opcional)">
          <Field label="Prova ou evento" value={eventName} onChangeText={setEventName} maxLength={120} placeholder="Ex.: Meia Maratona do Rio 2026" />
          <Field label="Data" value={date} onChangeText={setDate} keyboardType="numbers-and-punctuation" placeholder="DD/MM/AAAA" maxLength={10} />
          <Field label="Link de comprovação" value={proof} onChangeText={setProof} autoCapitalize="none" placeholder="Atividade no Strava, resultado oficial…" hint="Ajuda a turma a confiar nos recordes." />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt weight="semibold">Destacar no topo do perfil</Txt>
            <Switch value={featured} onValueChange={setFeatured} trackColor={{ true: colors.quadra, false: colors.linha }} thumbColor="#fff" />
          </View>
        </Section>
        <View style={{ padding: 16, gap: 10 }}>
          <ErrorText>{error}</ErrorText>
          <Button label="Salvar recorde" onPress={save} loading={busy} disabled={title.trim().length < 2} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
