import { useState } from 'react';
import { Image, Linking, Modal, Pressable, Share, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  LEVEL_LABELS,
  PERIODS,
  WEEKDAYS,
  addPhoto,
  computeBadges,
  deletePhoto,
  deleteRecord,
  formatRecordValue,
  luzDaHora,
  normalizeInstagram,
  paceFor,
  profileCompleteness,
  promptLabel,
  type AthleteProfile,
} from '@partiu/shared';
import { supabase } from '../lib/supabase';
import { Alert } from '../lib/alert';
import { pickAndUpload } from '../lib/media';
import { GUTTER, SobreFoto, fotos, useColors } from '../theme';
import { GraficoHoras, horaPreferida } from './Graficos';
import { Icon, SportIcon } from './Icon';
import { Button, H, IconButton, Numero, ProgressBar, Section, TextButton, Txt } from './ui';

const SITE = 'https://partiu.app';
const monthYear = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const lista = typeof Intl.ListFormat === 'function' ? new Intl.ListFormat('pt-BR') : null;
const juntar = (xs: string[]) => (lista ? lista.format(xs) : xs.join(', '));

type Props = { data: AthleteProfile; isMe: boolean; onChanged: () => void; voltar?: boolean };

/** Perfil do atleta: foto, frase dos treinos com o gráfico de horas, esportes, recordes, galeria e respostas. */
export function AthleteProfileView({ data, isMe, onChanged, voltar }: Props) {
  const { width: win } = useWindowDimensions();
  const colors = useColors();
  const { profile: p, stats, sports, prompts, records, photos, groups, hours } = data;
  const [viewer, setViewer] = useState<number | null>(null);
  const width = Math.min(win, 520);
  const badges = computeBadges(stats);
  const earned = badges.filter((b) => b.earned);
  const completeness = profileCompleteness(p, { sports: sports.length, prompts: prompts.length, photos: photos.length, records: records.length });
  const ig = normalizeInstagram(p.instagram);
  const restricted = p.visibility === 'groups' && !isMe && stats === null;
  const treinos = hours.length;
  const pico = horaPreferida(hours);
  const dias = p.preferred_days.length === 7 ? 'todos os dias' : juntar(p.preferred_days.map((d) => WEEKDAYS[d].toLowerCase()));
  const periodos = juntar(PERIODS.filter((x) => p.preferred_periods.includes(x.key)).map((x) => x.label.toLowerCase()));

  async function addGalleryPhoto() {
    try {
      const url = await pickAndUpload(p.id, 'gallery', [4, 5]);
      if (url) {
        await addPhoto(supabase, p.id, url);
        onChanged();
      }
    } catch (e) {
      Alert.alert('Não foi possível enviar a foto', (e as Error).message);
    }
  }

  const removerRecorde = (id: string, title: string) =>
    Alert.alert('Remover recorde?', title, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () =>
          deleteRecord(supabase, id)
            .then(onChanged)
            .catch((e) => Alert.alert('Não foi possível remover', (e as Error).message)),
      },
    ]);

  return (
    <View style={{ gap: 44, paddingBottom: 48 }}>
      <SobreFoto>
        <Topo data={data} isMe={isMe} voltar={voltar} />
      </SobreFoto>

      {(p.bio || isMe || ig || p.strava_url) && (
        <Section style={{ marginTop: -24 }}>
          {p.bio ? <Txt size={17}>{p.bio}</Txt> : null}
          {(ig || p.strava_url) && (
            <View style={{ flexDirection: 'row', gap: 20 }}>
              {ig && <TextButton label="Instagram" onPress={() => Linking.openURL(`https://instagram.com/${ig}`)} />}
              {p.strava_url && <TextButton label="Strava" onPress={() => Linking.openURL(p.strava_url!)} />}
            </View>
          )}
          {isMe && <Button label="Editar perfil" variant="outline" small onPress={() => router.push('/perfil/editar')} style={{ minHeight: 50 }} />}
        </Section>
      )}

      {isMe && completeness.score < 100 && (
        <Section>
          <Txt weight="bold" size={17}>
            Seu perfil está {completeness.score}% completo
          </Txt>
          <ProgressBar value={completeness.score} />
          <Txt muted size={15}>
            Falta: {completeness.missing.slice(0, 3).join(', ').toLowerCase()}.
          </Txt>
        </Section>
      )}

      {restricted && (
        <Section>
          <Txt muted>Recordes, fotos e números deste perfil aparecem só para quem treina nos mesmos grupos.</Txt>
        </Section>
      )}

      {treinos > 0 ? (
        <Section style={{ gap: 20 }}>
          <H size={28}>
            {`${treinos} treino${treinos === 1 ? '' : 's'} em turma${pico != null ? `, mais vezes às ${pico}h` : ''}`}
          </H>
          <GraficoHoras hours={hours} />
        </Section>
      ) : isMe ? (
        <Section>
          <H size={28}>Seus horários de treino vão aparecer aqui</H>
          <Txt muted>Confirme presença nos encontros e o gráfico se forma sozinho.</Txt>
        </Section>
      ) : null}

      {(sports.length > 0 || dias || periodos) && (
        <Section title="Esportes" style={{ gap: 18 }}>
          {sports.map((s) => (
            <View key={s.sport_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <SportIcon slug={s.sport?.slug} size={30} />
              <Txt weight="bold" size={17} style={{ flex: 1 }}>
                {s.sport?.name}
              </Txt>
              <Txt muted size={15}>
                {s.since_year ? `desde ${s.since_year}` : LEVEL_LABELS[s.level].toLowerCase()}
              </Txt>
            </View>
          ))}
          {dias || periodos ? <Txt muted size={15}>{`Costuma treinar ${[dias, periodos && `de ${periodos}`].filter(Boolean).join(', ')}.`}</Txt> : null}
        </Section>
      )}

      {p.current_goal ? (
        <Section title="Meta atual">
          <H size={28}>{p.current_goal}</H>
        </Section>
      ) : null}

      {(records.length > 0 || isMe) && (
        <Section title="Recordes" action={isMe ? 'Adicionar' : undefined} onAction={() => router.push('/perfil/recorde')} style={{ gap: 20 }}>
          {records.length === 0 && <Txt muted>Registre seu melhor tempo, a maior distância ou uma conquista.</Txt>}
          {records.map((r) => {
            const value = formatRecordValue(r);
            const pace = paceFor(r.title, r.value_seconds);
            const sub = [r.event_name, r.achieved_on ? monthYear.format(new Date(r.achieved_on + 'T12:00:00')) : null, pace].filter(Boolean).join(', ');
            return (
              <Pressable
                key={r.id}
                disabled={!isMe}
                onLongPress={() => removerRecorde(r.id, r.title)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, opacity: pressed ? 0.6 : 1 })}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt weight="bold" size={17}>
                    {r.title}
                  </Txt>
                  {sub ? (
                    <Txt muted size={14}>
                      {sub}
                    </Txt>
                  ) : null}
                </View>
                {value ? <Numero size={value.length > 7 ? 32 : 44}>{value}</Numero> : <Icon name="flag" size={28} />}
              </Pressable>
            );
          })}
          {isMe && records.length > 0 && (
            <Txt muted size={14}>
              Toque e segure um recorde para remover.
            </Txt>
          )}
        </Section>
      )}

      {(photos.length > 0 || isMe) && (
        <Section title="Galeria" action={isMe && photos.length < 12 ? 'Adicionar' : undefined} onAction={addGalleryPhoto}>
          {photos.length === 0 ? (
            <Txt muted>Mostre seus treinos, provas e lugares favoritos.</Txt>
          ) : (
            <View style={{ flexDirection: 'row', gap: 6, marginHorizontal: -GUTTER }}>
              {[0, 1].map((col) => (
                <View key={col} style={{ flex: 1, gap: 6 }}>
                  {photos.map((ph, i) =>
                    i % 2 === col ? (
                      <Pressable key={ph.id} onPress={() => setViewer(i)} accessibilityRole="imagebutton" accessibilityLabel={ph.caption ?? `Foto ${i + 1}`}>
                        <Image source={{ uri: ph.url }} style={{ width: '100%', height: (width / 2) * ((i + (i >> 1)) % 2 ? 0.8 : 1.3) }} />
                      </Pressable>
                    ) : null,
                  )}
                </View>
              ))}
            </View>
          )}
        </Section>
      )}

      {prompts.length > 0 && (
        <Section title="Como é treinar comigo" style={{ gap: 24 }}>
          {prompts.map((q) => (
            <View key={q.id} style={{ gap: 6 }}>
              <Txt muted size={15}>
                {promptLabel(q.prompt_key)}
              </Txt>
              <Txt weight="semibold" size={22} style={{ lineHeight: 28, letterSpacing: -0.2 }}>
                {q.answer}
              </Txt>
            </View>
          ))}
        </Section>
      )}

      {earned.length > 0 && (
        <Section title="Conquistas" style={{ gap: 18 }}>
          {earned.map((b) => (
            <View key={b.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Icon name={b.icon} size={30} />
              <View style={{ flex: 1 }}>
                <Txt weight="bold" size={17}>
                  {b.title}
                </Txt>
                <Txt muted size={14}>
                  {b.description}
                </Txt>
              </View>
            </View>
          ))}
        </Section>
      )}

      {groups.length > 0 && (
        <Section title="Grupos" style={{ gap: 6 }}>
          {groups.map((g) => (
              <Pressable key={g.id} accessibilityRole="link" onPress={() => router.push(`/g/${g.slug}`)} style={({ pressed }) => ({ flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 48, opacity: pressed ? 0.6 : 1 })}>
                <SportIcon slug={g.sport?.slug} size={26} />
                <Txt weight="semibold" size={17} style={{ flex: 1 }}>
                  {g.name}
                </Txt>
                <Icon name="caret-right" size={18} color={colors.apoio} />
              </Pressable>
          ))}
        </Section>
      )}

      <Modal visible={viewer !== null} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <SobreFoto>
          <Pressable accessibilityLabel="Fechar foto" style={{ flex: 1, backgroundColor: 'rgba(13,16,20,0.96)', justifyContent: 'center', alignItems: 'center' }} onPress={() => setViewer(null)}>
            {viewer !== null && photos[viewer] && (
              <View style={{ gap: 16 }}>
                <Image source={{ uri: photos[viewer].url }} style={{ width, height: width * 1.25 }} resizeMode="contain" />
                {photos[viewer].caption ? <Txt style={{ textAlign: 'center' }}>{photos[viewer].caption}</Txt> : null}
                {isMe && (
                  <Button
                    small
                    variant="danger"
                    label="Remover foto"
                    style={{ alignSelf: 'center' }}
                    onPress={() => {
                      const id = photos[viewer].id;
                      Alert.alert('Remover foto?', undefined, [
                        { text: 'Cancelar', style: 'cancel' },
                        {
                          text: 'Remover',
                          style: 'destructive',
                          onPress: () => {
                            setViewer(null);
                            deletePhoto(supabase, id)
                              .then(onChanged)
                              .catch((e) => Alert.alert('Não foi possível remover', (e as Error).message));
                          },
                        },
                      ]);
                    }}
                  />
                )}
              </View>
            )}
          </Pressable>
        </SobreFoto>
      </Modal>
    </View>
  );
}

function Topo({ data: { profile: p, hours }, isMe, voltar }: Pick<Props, 'data' | 'isMe' | 'voltar'>) {
  const insets = useSafeAreaInsets();
  const nome = p.full_name || 'Atleta';
  // sem foto própria, a capa é a luz em que a pessoa mais treina
  const luz = hours.length ? luzDaHora(horaPreferida(hours) ?? hours[0]) : 'entardecer';
  const foto = p.cover_url ?? p.avatar_url;
  return (
    <View style={{ backgroundColor: '#0D1014', minHeight: 520, justifyContent: 'space-between', paddingBottom: 24 }}>
      <Image source={foto ? { uri: foto } : fotos[luz]} accessibilityLabel={foto ? `Foto de ${nome}` : undefined} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: 470 }} />
      <LinearGradient pointerEvents="none" colors={['rgba(13,16,20,0.5)', 'rgba(13,16,20,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 120 }} />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(13,16,20,0)', 'rgba(13,16,20,0.85)', '#0D1014']}
        locations={[0, 0.62, 0.96]}
        style={{ position: 'absolute', left: 0, right: 0, top: 220, height: 252 }}
      />
      <View style={{ flexDirection: 'row', justifyContent: voltar ? 'space-between' : 'flex-end', paddingHorizontal: 12, paddingTop: insets.top + 6 }}>
        {voltar && <IconButton sobreFoto icon="caret-left" label="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <IconButton sobreFoto icon="export" label="Compartilhar perfil" onPress={() => Share.share({ message: `${nome} no Partiu: ${SITE}/u/${p.username}` })} />
          {isMe && <IconButton sobreFoto icon="gear-six" label="Ajustes" onPress={() => router.push('/ajustes')} />}
        </View>
      </View>
      <View style={{ paddingHorizontal: GUTTER, gap: 8 }}>
        <H size={nome.length > 16 ? 38 : 46}>{nome}</H>
        <Txt style={{ color: '#C3C8CE' }}>{[`@${p.username}`, p.pronouns, p.city].filter(Boolean).join(', ')}</Txt>
        {p.tagline ? <Txt size={17}>{p.tagline}</Txt> : null}
      </View>
    </View>
  );
}
