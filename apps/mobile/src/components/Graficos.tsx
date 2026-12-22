import { Pressable, View } from 'react-native';
import { WEEKDAYS, dayKey, formatClock, hourOf, luzDaHora, luzDe, type RsvpStatus } from '@partiu/shared';
import { radius, useColors } from '../theme';
import { Txt } from './ui';

type Bloco = { id: string; starts_at: string; ends_at?: string | null; my_status: RsvpStatus | null; group?: { name: string } | null };

const H0 = 5;
const ALTURA_HORA = 9;
const TOPO = 30;
const EIXO = 36;

/** Os próximos sete dias por hora. Bloco cheio: você vai. Bloco vazado: falta responder. */
export function GraficoSemana({ items, onPress }: { items: Bloco[]; onPress: (id: string) => void }) {
  const colors = useColors();
  const dias = Array.from({ length: 7 }, (_, i) => new Date(Date.now() + i * 86_400_000));
  const keys = dias.map(dayKey);
  const y = (h: number) => TOPO + (Math.max(H0, Math.min(22.5, h)) - H0) * ALTURA_HORA;
  const visiveis = items.filter((e) => e.my_status !== 'not_going' && keys.includes(dayKey(e.starts_at)));

  return (
    <View style={{ gap: 14 }}>
      <View style={{ height: TOPO + 18 * ALTURA_HORA }}>
        {[6, 12, 18].map((h) => (
          <View key={h} style={{ position: 'absolute', left: 0, right: 0, top: y(h) - 8, flexDirection: 'row', alignItems: 'center' }}>
            <Txt muted size={12} style={{ width: EIXO - 4, lineHeight: 16 }}>
              {h}h
            </Txt>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.linha }} />
          </View>
        ))}
        <View style={{ position: 'absolute', left: EIXO, right: 0, top: 0, bottom: 0, flexDirection: 'row' }}>
          {dias.map((d, i) => {
            const wd = new Date(keys[i] + 'T12:00:00Z').getUTCDay();
            const doDia = visiveis.filter((e) => dayKey(e.starts_at) === keys[i]);
            return (
              <View key={keys[i]} style={{ flex: 1 }}>
                <Txt weight={i === 0 ? 'bold' : 'medium'} muted={i > 0} size={13} style={{ textAlign: 'center', lineHeight: 18 }} accessibilityLabel={`${WEEKDAYS[wd]}, dia ${Number(keys[i].slice(8))}`}>
                  {WEEKDAYS[wd][0]} {Number(keys[i].slice(8))}
                </Txt>
                {doDia.map((e) => {
                  const cor = colors.luz[luzDe(e.starts_at)];
                  const dur = e.ends_at ? (Date.parse(e.ends_at) - Date.parse(e.starts_at)) / 3_600_000 : 1;
                  const vai = e.my_status === 'going';
                  return (
                    <Pressable
                      key={e.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${e.group?.name ?? 'Treino'}, ${WEEKDAYS[wd]} às ${formatClock(e.starts_at)}, ${vai ? 'você vai' : 'falta responder'}`}
                      onPress={() => onPress(e.id)}
                      hitSlop={{ top: 14, bottom: 14 }}
                      style={{
                        position: 'absolute',
                        left: 3,
                        right: 3,
                        top: y(hourOf(e.starts_at)),
                        height: Math.max(12, Math.min(4, dur) * ALTURA_HORA),
                        borderRadius: radius.bloco,
                        borderWidth: 2,
                        borderColor: cor,
                        backgroundColor: vai ? cor : colors.fundo,
                      }}
                    />
                  );
                })}
              </View>
            );
          })}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 20 }}>
        {(['Você vai', 'Falta responder'] as const).map((l, i) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 16, height: 10, borderRadius: 3, borderWidth: 2, borderColor: colors.texto, backgroundColor: i ? 'transparent' : colors.texto }} />
            <Txt muted size={14}>
              {l}
            </Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Em que horas a pessoa treina, das 5h às 22h. */
export function GraficoHoras({ hours }: { hours: number[] }) {
  const colors = useColors();
  const conta = Array.from({ length: 18 }, (_, i) => hours.filter((h) => Math.floor(h) === i + 5).length);
  const max = Math.max(1, ...conta);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Treinos por hora do dia. Pico às ${conta.indexOf(max) + 5}h.`}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 112, gap: 3 }}>
        {conta.map((n, i) => (
          <View key={i} style={{ flex: 1, height: n ? Math.max(6, (n / max) * 112) : 3, borderRadius: 3, backgroundColor: n ? colors.luz[luzDaHora(i + 5)] : colors.linha }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 3, marginTop: 8 }}>
        {conta.map((_, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center' }}>
            {[6, 12, 18].includes(i + 5) ? (
              <Txt muted size={13} style={{ width: 40, textAlign: 'center' }}>
                {i + 5}h
              </Txt>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Faixa de horas mais frequente, para a frase do perfil. */
export function horaPreferida(hours: number[]): number | null {
  if (hours.length < 3) return null;
  const c = new Map<number, number>();
  hours.forEach((h) => c.set(Math.floor(h), (c.get(Math.floor(h)) ?? 0) + 1));
  const [h, n] = [...c].sort((a, b) => b[1] - a[1])[0];
  return n / hours.length >= 0.2 ? h : null;
}
