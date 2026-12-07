import { Image, Pressable, StyleSheet, Text, TextInput, View, ActivityIndicator, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import { Link } from 'expo-router';
import {
  LEVEL_LABELS,
  formatDistance,
  formatMembers,
  formatRelativeDay,
  formatWeekdays,
  initials,
  type GroupSearchResult,
} from '@partiu/shared';
import { colors, fonts } from '../theme';

export function Txt({ style, weight = 'regular', muted, ...rest }: TextProps & { weight?: keyof typeof fonts; muted?: boolean }) {
  return <Text {...rest} style={[{ fontFamily: fonts[weight], fontSize: 16, color: muted ? colors.meioFio : colors.asfalto, lineHeight: 22 }, style]} />;
}

export function H({ size = 28, style, light, ...rest }: TextProps & { size?: number; light?: boolean }) {
  return (
    <Text
      accessibilityRole="header"
      {...rest}
      style={[{ fontFamily: fonts.display, fontSize: size, lineHeight: size * 1.05, color: light ? '#fff' : colors.asfalto }, style]}
    />
  );
}

type BtnVariant = 'primary' | 'faixa' | 'ghost' | 'danger';
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  small,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: BtnVariant;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  style?: ViewStyle;
}) {
  const bg = { primary: colors.quadra, faixa: colors.faixa, ghost: colors.papel, danger: colors.alerta }[variant];
  const fg = variant === 'ghost' || variant === 'faixa' ? colors.asfalto : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSm,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        variant === 'ghost' && { borderWidth: 1.5, borderColor: colors.linha },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Txt weight="semibold" style={{ color: fg, fontSize: small ? 14 : 16 }}>{label}</Txt>}
    </Pressable>
  );
}

export function Chip({ label, active, onPress, disabled }: { label: string; active?: boolean; onPress?: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={[s.chip, active && { backgroundColor: colors.asfalto, borderColor: colors.asfalto }, disabled && { opacity: 0.5 }]}
    >
      <Txt weight="medium" style={{ fontSize: 14, color: active ? '#fff' : colors.asfalto }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Tag({ label, tone }: { label: string; tone?: 'green' | 'yellow' }) {
  const bg = tone === 'green' ? colors.quadraClaro : tone === 'yellow' ? '#fbeab0' : colors.concreto;
  const fg = tone === 'green' ? colors.quadra : tone === 'yellow' ? colors.asfalto : colors.meioFio;
  return (
    <View style={[s.tag, { backgroundColor: bg }]}>
      <Txt weight="semibold" style={{ fontSize: 12, color: fg, lineHeight: 16 }}>
        {label}
      </Txt>
    </View>
  );
}

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt weight="semibold" style={{ fontSize: 15 }}>
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#8a948f"
        {...props}
        style={[s.input, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, props.style]}
      />
      {hint ? (
        <Txt muted style={{ fontSize: 13 }}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function ErrorText({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <View accessibilityRole="alert" style={s.error}>
      <Txt weight="medium" style={{ color: colors.alerta, fontSize: 14 }}>
        {children}
      </Txt>
    </View>
  );
}

export function Notice({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <View style={[s.error, { backgroundColor: colors.quadraClaro }]}>
      <Txt weight="medium" style={{ color: colors.quadra, fontSize: 14 }}>
        {children}
      </Txt>
    </View>
  );
}

export function Avatar({ name, url, size = 36 }: { name: string; url?: string | null; size?: number }) {
  if (url) return <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.quadraClaro, alignItems: 'center', justifyContent: 'center' }}>
      <Txt weight="semibold" style={{ color: colors.quadra, fontSize: size * 0.38, lineHeight: size * 0.5 }}>
        {initials(name)}
      </Txt>
    </View>
  );
}

export function GroupCard({ g }: { g: GroupSearchResult }) {
  return (
    <Link href={`/g/${g.slug}`} asChild>
      <Pressable accessibilityRole="link" style={({ pressed }) => [s.card, { gap: 10, opacity: pressed ? 0.9 : 1 }]}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={s.emoji}>
            <Text style={{ fontSize: 24 }}>{g.sport_emoji}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <H size={24}>{g.name}</H>
            <Txt muted style={{ fontSize: 14 }}>
              {g.sport_name} em {g.neighborhood ? `${g.neighborhood}, ` : ''}
              {g.city}
              {g.distance_km != null ? ` (${formatDistance(g.distance_km)})` : ''}
            </Txt>
          </View>
        </View>
        {g.description ? (
          <Txt numberOfLines={2} style={{ fontSize: 15 }}>
            {g.description}
          </Txt>
        ) : null}
        <View style={s.tags}>
          <Tag label={LEVEL_LABELS[g.level]} />
          {g.beginner_friendly && <Tag label="Aceita iniciantes" />}
          {g.women_only && <Tag label="Só mulheres" />}
          {!g.is_free && <Tag label="Pago" />}
          {g.verified && <Tag label="Verificado" tone="green" />}
        </View>
        <View style={s.cardFoot}>
          <Txt weight="semibold" style={{ fontSize: 14 }}>
            {g.next_event_at ? `Próximo: ${formatRelativeDay(g.next_event_at)}` : g.weekdays?.length ? formatWeekdays(g.weekdays) : 'Sem agenda fixa'}
          </Txt>
          <Txt muted style={{ fontSize: 13 }}>
            {g.is_claimed ? formatMembers(g.member_count) : 'Sem organizador'}
          </Txt>
        </View>
      </Pressable>
    </Link>
  );
}

export const s = StyleSheet.create({
  btn: { borderRadius: 999, paddingVertical: 13, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  btnSm: { paddingVertical: 8, paddingHorizontal: 14 },
  chip: { borderRadius: 999, borderWidth: 1.5, borderColor: colors.linha, backgroundColor: colors.papel, paddingVertical: 6, paddingHorizontal: 14 },
  tag: { borderRadius: 6, paddingVertical: 2, paddingHorizontal: 8 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.linha,
    backgroundColor: colors.papel,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.asfalto,
  },
  card: { backgroundColor: colors.papel, borderRadius: 16, borderWidth: 1, borderColor: colors.linha, padding: 16 },
  error: { backgroundColor: '#fdecea', borderRadius: 10, padding: 10 },
  emoji: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.concreto, alignItems: 'center', justifyContent: 'center' },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.linha, paddingTop: 10, gap: 8, flexWrap: 'wrap' },
});
