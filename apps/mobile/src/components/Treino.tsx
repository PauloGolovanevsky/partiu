import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { formatClock, formatDayPart, luzDe, type RsvpStatus } from '@partiu/shared';
import { GUTTER, SobreFoto, useColors } from '../theme';
import { Button, Foto, H, MarcaLuz, Numero, Txt } from './ui';

/** Quantos vão, sem inventar nomes: "Só você por enquanto", "Você e mais 3", "12 pessoas vão". */
export function quemVai(total: number, eu: boolean): string {
  if (eu) return total <= 1 ? 'Só você por enquanto' : `Você e mais ${total - 1}`;
  if (total === 0) return 'Ninguém confirmou ainda';
  return total === 1 ? '1 pessoa vai' : `${total} pessoas vão`;
}

/** Topo com foto e a hora em destaque. Usado no Início e na tela do encontro. */
export function HeroTreino({ startsAt, cover, topo, titulo, lugar, children, onPress }: { startsAt: string; cover?: string | null; topo: ReactNode; titulo: string; lugar?: string | null; children?: ReactNode; onPress?: () => void }) {
  return (
    <SobreFoto>
      <Hero {...{ startsAt, cover, topo, titulo, lugar, children, onPress }} />
    </SobreFoto>
  );
}

function Hero({ startsAt, cover, topo, titulo, lugar, children, onPress }: Parameters<typeof HeroTreino>[0]) {
  const colors = useColors();
  const luz = luzDe(startsAt);
  return (
    <View style={{ backgroundColor: colors.fundo, minHeight: 580, justifyContent: 'space-between', paddingBottom: 28, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 430, overflow: 'hidden' }}>
        <Foto url={cover} luz={luz} style={{ width: '100%', height: luz === 'noite' && !cover ? 580 : 430 }} />
      </View>
      <LinearGradient pointerEvents="none" colors={['rgba(13,16,20,0.75)', 'rgba(13,16,20,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 140 }} />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(13,16,20,0)', 'rgba(13,16,20,0.82)', colors.fundo]}
        locations={[0, 0.5, 0.9]}
        style={{ position: 'absolute', left: 0, right: 0, top: 170, height: 262 }}
      />
      {topo}
      <View style={{ paddingHorizontal: GUTTER, gap: 20 }}>
        <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'link' : undefined} style={{ gap: 4 }}>
          <Txt weight="semibold" size={18}>
            {formatDayPart(startsAt)}
          </Txt>
          <Numero size={104} style={{ marginLeft: -5 }}>
            {formatClock(startsAt)}
          </Numero>
          <H size={20} style={{ marginTop: 6 }}>
            {titulo}
          </H>
          {lugar ? <Txt style={{ color: '#C3C8CE' }}>{lugar}</Txt> : null}
        </Pressable>
        {children}
      </View>
    </View>
  );
}

/** "Vou" → "Você vai", na cor da hora do treino. */
export function BotaoVou({ startsAt, status, onPress, lotado, small, style }: { startsAt: string; status: RsvpStatus | null | undefined; onPress: () => void; lotado?: boolean; small?: boolean; style?: object }) {
  const vai = status === 'going';
  return <Button small={small} label={vai ? 'Você vai' : lotado ? 'Lotado' : 'Vou'} luz={vai ? luzDe(startsAt) : undefined} pressed={vai} disabled={lotado && !vai} onPress={onPress} style={style} />;
}

/** Linha de encontro: hora grande, grupo e botão. */
export function LinhaTreino({ id, startsAt, titulo, detalhe, direita, cancelado }: { id: string; startsAt: string; titulo: string; detalhe?: string | null; direita?: ReactNode; cancelado?: boolean }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: cancelado ? 0.6 : 1 }}>
      <Pressable accessibilityRole="link" onPress={() => router.push(`/e/${id}`)} style={({ pressed }) => ({ flex: 1, gap: 3, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
          <Numero size={28}>{formatClock(startsAt)}</Numero>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
            <MarcaLuz luz={luzDe(startsAt)} />
            <Txt muted size={14} numberOfLines={1} style={{ flexShrink: 1 }}>
              {formatDayPart(startsAt)}
            </Txt>
          </View>
        </View>
        <Txt weight="semibold" numberOfLines={1}>
          {titulo}
        </Txt>
        <Txt size={14} numberOfLines={1} style={{ color: cancelado ? colors.erro : colors.apoio }}>
          {cancelado ? 'Cancelado' : detalhe}
        </Txt>
      </Pressable>
      {direita}
    </View>
  );
}
