import { useState } from 'react';
import { Image, Linking, Modal, Pressable, Share, Text, useWindowDimensions, View } from 'react-native';
import { Link, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  LEVEL_LABELS,
  PERIODS,
  WEEKDAYS_SHORT,
  addPhoto,
  computeBadges,
  deletePhoto,
  deleteRecord,
  formatRecordValue,
  normalizeInstagram,
  paceFor,
  profileCompleteness,
  promptLabel,
  type AthleteProfile,
} from '@partiu/shared';
import { supabase } from '../lib/supabase';
import { Alert } from '../lib/alert';
import { pickAndUpload } from '../lib/media';
import { Avatar, Button, Chip, Divider, H, ProgressBar, Section, Stat, Tag, Txt } from './ui';
import { colors, fonts, radius } from '../theme';

const SITE = 'https://partiu.app';
const monthYear = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric' });

/**
 * Perfil do atleta. Estrutura inspirada em Strava (capa, números grandes, troféus, recordes),
 * Instagram (galeria em grade) e Hinge (perguntas que abrem conversa).
 */
export function AthleteProfileView({ data, isMe, onChanged }: { data: AthleteProfile; isMe: boolean; onChanged: () => void }) {
  const { width } = useWindowDimensions();
  const { profile: p, stats, sports, prompts, records, photos, groups } = data;
  const [viewer, setViewer] = useState<number | null>(null);
  const badges = computeBadges(stats);
  const earned = badges.filter((b) => b.earned);
  const completeness = profileCompleteness(p, { sports: sports.length, prompts: prompts.length, photos: photos.length, records: records.length });
  const ig = normalizeInstagram(p.instagram);
  const tile = (width - 4) / 3;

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

  async function changeCover() {
    try {
      const url = await pickAndUpload(p.id, 'covers', [16, 9]);
      if (url) {
        await supabase.from('profiles').update({ cover_url: url }).eq('id', p.id);
        onChanged();
      }
    } catch (e) {
      Alert.alert('Não foi possível trocar a capa', (e as Error).message);
    }
  }

  return (
    <View>
      {/* Capa + avatar */}
      <Pressable disabled={!isMe} onPress={changeCover} accessibilityLabel={isMe ? 'Trocar foto de capa' : undefined}>
        {p.cover_url ? (
          <Image source={{ uri: p.cover_url }} style={{ width: '100%', height: 170 }} />
        ) : (
          <LinearGradient colors={[colors.quadra, colors.asfalto]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 170, justifyContent: 'flex-end', padding: 12 }}>
            {isMe && <Txt style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, textAlign: 'right' }}>Toque para adicionar uma capa</Txt>}
          </LinearGradient>
        )}
      </Pressable>
      <View style={{ backgroundColor: colors.papel, paddingHorizontal: 16, paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: -44 }}>
          <View style={{ borderWidth: 4, borderColor: colors.papel, borderRadius: 52 }}>
            <Avatar name={p.full_name} url={p.avatar_url} size={96} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 4 }}>
            {isMe ? (
              <Button small variant="ghost" label="Editar perfil" onPress={() => router.push('/perfil/editar')} />
            ) : null}
            <Button
              small
              variant="ghost"
              label="Compartilhar"
              onPress={() => Share.share({ message: `${p.full_name} no Partiu: ${SITE}/u/${p.username}` })}
            />
          </View>
        </View>
        <View style={{ gap: 2, marginTop: 10 }}>
          <H size={30}>{p.full_name || 'Atleta'}</H>
          <Txt muted>
            @{p.username}
            {p.pronouns ? ` · ${p.pronouns}` : ''}
            {p.city ? ` · ${p.city}` : ''}
          </Txt>
        </View>
        {p.tagline ? (
          <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.asfalto, marginTop: 10, lineHeight: 26 }}>“{p.tagline}”</Text>
        ) : null}
        {p.bio ? <Txt style={{ marginTop: 8 }}>{p.bio}</Txt> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
          {sports.map((s) => (
            <Tag key={s.sport_id} label={`${s.sport?.emoji ?? ''} ${s.sport?.name ?? ''}${s.is_primary ? ' · principal' : ''}`} tone={s.is_primary ? 'green' : undefined} />
          ))}
        </View>
        {(ig || p.strava_url) && (
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 12 }}>
            {ig && (
              <Pressable onPress={() => Linking.openURL(`https://instagram.com/${ig}`)}>
                <Txt weight="semibold" style={{ color: colors.quadra }}>
                  Instagram
                </Txt>
              </Pressable>
            )}
            {p.strava_url && (
              <Pressable onPress={() => Linking.openURL(p.strava_url!)}>
                <Txt weight="semibold" style={{ color: colors.quadra }}>
                  Strava
                </Txt>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* Números */}
      <View style={{ flexDirection: 'row', backgroundColor: colors.papel, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.linha, gap: 8 }}>
        <Stat value={Math.max(stats?.checkins_total ?? 0, stats?.events_going ?? 0)} label="treinos em grupo" />
        <Stat value={stats?.week_streak ?? 0} label="semanas seguidas" accent={(stats?.week_streak ?? 0) > 0} />
        <Stat value={stats?.groups ?? 0} label="grupos" />
      </View>

      {isMe && completeness.score < 100 && (
        <>
          <Divider />
          <Section title={`Seu perfil está ${completeness.score}% completo`}>
            <ProgressBar value={completeness.score} />
            <Txt muted style={{ fontSize: 14 }}>
              Perfis completos recebem mais boas-vindas nos grupos. Falta: {completeness.missing.slice(0, 3).join(', ').toLowerCase()}.
            </Txt>
            <Button small variant="outline" label="Completar perfil" onPress={() => router.push('/perfil/editar')} style={{ alignSelf: 'flex-start' }} />
          </Section>
        </>
      )}

      {p.current_goal ? (
        <>
          <Divider />
          <Section title="Meta atual">
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Text style={{ fontSize: 28 }}>🎯</Text>
              <Txt weight="semibold" style={{ flex: 1, fontSize: 17 }}>
                {p.current_goal}
              </Txt>
            </View>
          </Section>
        </>
      ) : null}

      {/* Troféus */}
      <Divider />
      <Section title="Troféus" action={`${earned.length} de ${badges.length}`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {badges.map((b) => (
            <View key={b.key} accessibilityLabel={`${b.title}: ${b.earned ? 'conquistado' : 'ainda não conquistado'}. ${b.description}`} style={{ width: (width - 32 - 30) / 4, alignItems: 'center', gap: 4, opacity: b.earned ? 1 : 0.35 }}>
              <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: b.earned ? colors.faixaClaro : colors.concreto, borderWidth: b.earned ? 2 : 0, borderColor: colors.faixa, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 24 }}>{b.emoji}</Text>
              </View>
              <Txt style={{ fontSize: 11, lineHeight: 13, textAlign: 'center' }} numberOfLines={2}>
                {b.title}
              </Txt>
            </View>
          ))}
        </View>
      </Section>

      {/* Recordes */}
      <Divider />
      <Section title="Recordes e conquistas" action={isMe ? 'Adicionar' : undefined} onAction={() => router.push('/perfil/recorde')}>
        {records.length === 0 && (
          <Txt muted>{isMe ? 'Registre seu melhor 5 km, seu maior pedal ou aquela prova inesquecível.' : 'Nenhum recorde registrado ainda.'}</Txt>
        )}
        {records.map((r) => {
          const value = formatRecordValue(r);
          const pace = r.kind === 'time' ? paceFor(r.title, r.value_seconds) : '';
          return (
            <Pressable
              key={r.id}
              disabled={!isMe}
              onLongPress={() =>
                Alert.alert('Remover recorde?', r.title, [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Remover', style: 'destructive', onPress: () => deleteRecord(supabase, r.id).then(onChanged) },
                ])
              }
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.linha }}
            >
              <Text style={{ fontSize: 26 }}>{r.kind === 'milestone' ? '🏁' : r.sport?.emoji ?? '⏱️'}</Text>
              <View style={{ flex: 1 }}>
                <Txt weight="bold">
                  {r.title}
                  {r.featured ? '  ⭐' : ''}
                </Txt>
                <Txt muted style={{ fontSize: 13 }} numberOfLines={1}>
                  {[r.event_name, r.achieved_on ? monthYear.format(new Date(r.achieved_on + 'T12:00:00')) : null].filter(Boolean).join(' · ')}
                </Txt>
              </View>
              {value ? (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 24, color: colors.asfalto }}>{value}</Text>
                  {pace ? <Txt muted style={{ fontSize: 12 }}>{pace}</Txt> : null}
                </View>
              ) : null}
            </Pressable>
          );
        })}
        {isMe && records.length > 0 && (
          <Txt muted style={{ fontSize: 12 }}>
            Toque e segure um recorde para remover.
          </Txt>
        )}
      </Section>

      {/* Galeria */}
      <Divider />
      <Section title="Fotos" action={isMe && photos.length < 12 ? 'Adicionar' : undefined} onAction={addGalleryPhoto}>
        {photos.length === 0 ? (
          <Txt muted>
            {isMe ? 'Mostre seus treinos, provas e lugares favoritos.' : 'Nenhuma foto ainda.'}
          </Txt>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginHorizontal: -16 }}>
            {photos.map((ph, i) => (
              <Pressable key={ph.id} onPress={() => setViewer(i)} accessibilityLabel={ph.caption ?? `Foto ${i + 1}`}>
                <Image source={{ uri: ph.url }} style={{ width: tile, height: tile * 1.25 }} />
              </Pressable>
            ))}
          </View>
        )}
      </Section>

      {/* Perguntas */}
      {prompts.length > 0 && (
        <>
          <Divider />
          <Section title="Sobre mim">
            {prompts.map((q) => (
              <View key={q.id} style={{ borderRadius: radius.md, backgroundColor: colors.concreto, padding: 14, gap: 4 }}>
                <Txt muted weight="semibold" style={{ fontSize: 14 }}>
                  {promptLabel(q.prompt_key)}
                </Txt>
                <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, color: colors.asfalto }}>{q.answer}</Text>
              </View>
            ))}
          </Section>
        </>
      )}

      {/* Esportes em detalhe e rotina */}
      {(sports.length > 0 || p.preferred_days.length > 0) && (
        <>
          <Divider />
          <Section title="Como treino">
            {sports.map((s) => (
              <View key={s.sport_id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Txt weight="semibold">
                  {s.sport?.emoji} {s.sport?.name}
                </Txt>
                <Txt muted style={{ fontSize: 14 }}>
                  {LEVEL_LABELS[s.level]}
                  {s.since_year ? ` · desde ${s.since_year}` : ''}
                </Txt>
              </View>
            ))}
            {p.preferred_days.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                {WEEKDAYS_SHORT.map((d, i) => (
                  <Chip key={d} label={d} active={p.preferred_days.includes(i)} />
                ))}
              </View>
            )}
            {p.preferred_periods.length > 0 && (
              <Txt muted style={{ fontSize: 14 }}>
                Prefere treinar de {PERIODS.filter((x) => p.preferred_periods.includes(x.key)).map((x) => x.label.toLowerCase()).join(', ')}.
              </Txt>
            )}
          </Section>
        </>
      )}

      {groups.length > 0 && (
        <>
          <Divider />
          <Section title="Grupos">
            {groups.map((g) => (
              <Link key={g.id} href={`/g/${g.slug}`} asChild>
                <Pressable style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 4 }}>
                  <Text style={{ fontSize: 22 }}>{g.sport?.emoji}</Text>
                  <Txt weight="semibold">{g.name}</Txt>
                </Pressable>
              </Link>
            ))}
          </Section>
        </>
      )}

      <View style={{ height: 32 }} />

      {/* Visualizador de foto */}
      <Modal visible={viewer !== null} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center' }} onPress={() => setViewer(null)}>
          {viewer !== null && photos[viewer] && (
            <View style={{ gap: 12 }}>
              <Image source={{ uri: photos[viewer].url }} style={{ width, height: width * 1.25 }} resizeMode="contain" />
              {photos[viewer].caption ? <Txt style={{ color: '#fff', textAlign: 'center' }}>{photos[viewer].caption}</Txt> : null}
              {isMe && (
                <Button
                  small
                  variant="danger"
                  label="Remover foto"
                  style={{ alignSelf: 'center' }}
                  onPress={() => {
                    const id = photos[viewer].id;
                    setViewer(null);
                    deletePhoto(supabase, id).then(onChanged);
                  }}
                />
              )}
            </View>
          )}
        </Pressable>
      </Modal>
    </View>
  );
}
