import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
  type ImageStyle,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import {
  formatDistance,
  formatMembers,
  formatRelativeDay,
  formatWeekdays,
  initials,
  luzDe,
  type GroupSearchResult,
  type IconName,
  type Luz,
  type Palette,
} from '@partiu/shared';
import { GUTTER, fonts, fotos, radius, useColors, useTheme } from '../theme';
import { Icon, SportIcon } from './Icon';

type Weight = 'regular' | 'medium' | 'semibold' | 'bold';

export function Txt({ style, weight = 'regular', muted, size = 16, ...rest }: TextProps & { weight?: Weight; muted?: boolean; size?: number }) {
  const colors = useColors();
  return <Text {...rest} style={[{ fontFamily: fonts[weight], fontSize: size, lineHeight: Math.round(size * 1.4), color: muted ? colors.apoio : colors.texto }, style]} />;
}

/** Títulos: 46 (nome, abertura), 34 (tela), 28 (frase de destaque), 22 (seção). */
export function H({ size = 28, style, ...rest }: TextProps & { size?: number }) {
  const colors = useColors();
  return (
    <Text
      accessibilityRole="header"
      {...rest}
      style={[{ fontFamily: fonts.titulo, fontSize: size, lineHeight: Math.round(size * 1.12), letterSpacing: size * -0.022, color: colors.texto }, style]}
    />
  );
}

/** Números de destaque: hora do treino, recordes. */
export function Numero({ size = 44, style, ...rest }: TextProps & { size?: number }) {
  const colors = useColors();
  return <Text {...rest} style={[{ fontFamily: fonts.bold, fontSize: size, lineHeight: Math.round(size * 1.05), letterSpacing: size * -0.045, color: colors.texto }, style]} />;
}

type BtnVariant = 'primary' | 'outline' | 'danger';
export function Button({
  label,
  onPress,
  variant = 'primary',
  luz,
  icon,
  disabled,
  loading,
  small,
  pressed: isOn,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: BtnVariant;
  /** estado confirmado: o botão assume a cor da hora do treino */
  luz?: Luz;
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  pressed?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const bg = luz ? colors.luz[luz] : variant === 'primary' ? colors.acao : 'transparent';
  const fg = luz ? colors.sobreLuz : variant === 'primary' ? colors.sobreAcao : variant === 'danger' ? colors.erro : colors.texto;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading, selected: isOn }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          minHeight: small ? 44 : 54,
          paddingHorizontal: small ? 16 : 20,
          borderRadius: radius.controle,
          backgroundColor: bg,
          borderWidth: variant === 'primary' || luz ? 0 : 1,
          borderColor: variant === 'danger' ? colors.erro : colors.contorno,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {luz ? <Icon name="check-bold" size={small ? 14 : 18} color={fg} /> : icon}
          <Txt weight="bold" size={small ? 15 : 17} style={{ color: fg }} numberOfLines={1}>
            {label}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, size = 44, outline, sobreFoto, style }: { icon: IconName; label: string; onPress?: () => void; size?: number; outline?: boolean; sobreFoto?: boolean; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: outline ? radius.controle : size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: outline ? 1 : 0,
          borderColor: colors.contorno,
          backgroundColor: sobreFoto ? 'rgba(13,16,20,0.55)' : 'transparent',
          opacity: pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Icon name={icon} size={outline ? 24 : 22} />
    </Pressable>
  );
}

/** Ação em texto. A área de toque tem 44 de altura. */
export function TextButton({ label, onPress, muted, danger, style }: { label: string; onPress?: () => void; muted?: boolean; danger?: boolean; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 }, style]}>
      <Txt weight="semibold" size={15} style={{ color: danger ? colors.erro : muted ? colors.apoio : colors.texto }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Chip({ label, sport, active, onPress, disabled }: { label: string; sport?: string; active?: boolean; onPress?: () => void; disabled?: boolean }) {
  const colors = useColors();
  const fg = active ? colors.sobreAcao : colors.texto;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: 44,
        paddingHorizontal: 14,
        borderRadius: radius.controle,
        borderWidth: 1,
        borderColor: active ? colors.acao : colors.contorno,
        backgroundColor: active ? colors.acao : 'transparent',
        opacity: disabled ? 0.45 : 1,
      }}
    >
      {sport ? <SportIcon slug={sport} size={20} color={fg} /> : null}
      <Txt weight="semibold" size={15} style={{ color: fg }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export const Chips = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

/** Estilo dos campos de texto. */
export const inputStyle = (colors: Palette): TextStyle => ({
  backgroundColor: colors.superficie,
  borderRadius: radius.controle,
  borderWidth: 1,
  borderColor: colors.superficie,
  minHeight: 52,
  paddingHorizontal: 16,
  paddingVertical: 12,
  fontFamily: fonts.regular,
  fontSize: 17,
  color: colors.texto,
});

export function Input({ style, onFocus, onBlur, ...props }: TextInputProps) {
  const { colors, modo } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.apoio}
      selectionColor={colors.luz.noite}
      keyboardAppearance={modo === 'escuro' ? 'dark' : 'light'}
      {...props}
      onFocus={(e) => {
        setFocus(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocus(false);
        onBlur?.(e);
      }}
      style={[inputStyle(colors), props.multiline && { minHeight: 104, textAlignVertical: 'top' }, focus && { borderColor: colors.texto }, { outlineWidth: 0 } as TextStyle, style]}
    />
  );
}

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt weight="semibold" size={15}>
        {label}
      </Txt>
      <Input accessibilityLabel={label} {...props} />
      {hint ? (
        <Txt muted size={14}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, minHeight: 44 }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Txt weight="semibold">{label}</Txt>
        {hint ? (
          <Txt muted size={14}>
            {hint}
          </Txt>
        ) : null}
      </View>
      <View
        style={{
          width: 50,
          height: 30,
          borderRadius: 15,
          borderWidth: 2,
          borderColor: value ? colors.acao : colors.contorno,
          backgroundColor: value ? colors.acao : 'transparent',
          padding: 3,
          alignItems: value ? 'flex-end' : 'flex-start',
        }}
      >
        <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: value ? colors.sobreAcao : colors.apoio }} />
      </View>
    </Pressable>
  );
}

/** Lista curta de características, em texto corrido. */
export const Detalhes = ({ items, size = 15 }: { items: (string | false | null | undefined)[]; size?: number }) => {
  const list = items.filter(Boolean);
  return list.length ? (
    <Txt muted size={size}>
      {list.join(', ')}
    </Txt>
  ) : null;
};

export function ErrorText({ children }: { children?: string }) {
  const colors = useColors();
  if (!children) return null;
  return (
    <Txt accessibilityRole="alert" weight="semibold" size={15} style={{ color: colors.erro }}>
      {children}
    </Txt>
  );
}

export function Notice({ children }: { children?: string }) {
  const colors = useColors();
  if (!children) return null;
  return (
    <View style={{ backgroundColor: colors.superficie, borderRadius: radius.controle, padding: 16 }}>
      <Txt size={15}>{children}</Txt>
    </View>
  );
}

export function Avatar({ name, url, size = 36, ring }: { name: string; url?: string | null; size?: number; ring?: string }) {
  const colors = useColors();
  const box: ViewStyle = { width: size, height: size, borderRadius: size / 2, ...(ring ? { borderWidth: 2, borderColor: ring } : null) };
  if (url) return <Image source={{ uri: url }} style={box as ImageStyle} />;
  return (
    <View style={[box, { backgroundColor: colors.apoio, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ fontFamily: fonts.bold, color: colors.fundo, fontSize: size * 0.36 }}>{initials(name)}</Text>
    </View>
  );
}

/** Capa do grupo ou, na falta dela, a foto da luz em que ele treina. */
export function Foto({ url, luz, style }: { url?: string | null; luz: Luz; style?: StyleProp<ImageStyle> }) {
  return <Image source={url ? { uri: url } : fotos[luz]} style={style} resizeMode="cover" accessibilityIgnoresInvertColors />;
}

export function MarcaLuz({ luz }: { luz: Luz }) {
  const colors = useColors();
  return <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: colors.luz[luz] }} />;
}

/** Linha de grupo: foto, nome, quando e onde. */
export function GroupCard({ g }: { g: GroupSearchResult }) {
  const colors = useColors();
  const luz = g.next_event_at ? luzDe(g.next_event_at) : 'dia';
  const quando = g.next_event_at ? formatRelativeDay(g.next_event_at) : g.weekdays?.length ? formatWeekdays(g.weekdays) : 'Sem horário fixo';
  return (
      <Pressable accessibilityRole="link" onPress={() => router.push(`/g/${g.slug}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, opacity: pressed ? 0.7 : 1 })}>
        <Foto url={g.cover_url} luz={luz} style={{ width: 96, height: 96, borderRadius: radius.foto }} />
        <View style={{ flex: 1, gap: 5 }}>
          <Txt weight="bold" size={18} style={{ lineHeight: 22 }} numberOfLines={2}>
            {g.name}
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {g.next_event_at ? <MarcaLuz luz={luz} /> : null}
            <Txt size={15} numberOfLines={1} style={{ flexShrink: 1 }}>
              {quando}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <SportIcon slug={g.sport_slug} size={18} color={colors.apoio} />
            <Txt muted size={14} style={{ flexShrink: 1, lineHeight: 18 }}>
              {[g.neighborhood || g.city, formatDistance(g.distance_km), g.is_claimed ? formatMembers(g.member_count) : null].filter(Boolean).join(', ')}
            </Txt>
          </View>
        </View>
      </Pressable>
  );
}

/** Bloco de conteúdo direto sobre o fundo, sem caixa. */
export function Section({ title, action, onAction, children, style }: { title?: string; action?: string; onAction?: () => void; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ paddingHorizontal: GUTTER, gap: 14 }, style]}>
      {(title || action) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 44 }}>
          {title ? (
            <H size={22} style={{ flexShrink: 1 }}>
              {title}
            </H>
          ) : (
            <View />
          )}
          {action && onAction ? <TextButton label={action} onPress={onAction} muted /> : action ? <Txt muted size={15}>{action}</Txt> : null}
        </View>
      )}
      {children}
    </View>
  );
}

/** Estado vazio: diz o que falta e oferece o próximo passo. */
export function Vazio({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <View style={{ gap: 12, paddingVertical: 8 }}>
      <H size={28}>{title}</H>
      {text ? <Txt muted size={17}>{text}</Txt> : null}
      {children ? <View style={{ gap: 10, marginTop: 8 }}>{children}</View> : null}
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const colors = useColors();
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: value }} style={{ height: 4, borderRadius: 2, backgroundColor: colors.linha, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: '100%', backgroundColor: colors.texto }} />
    </View>
  );
}

export const Carregando = () => (
  <Txt muted style={{ padding: GUTTER }}>
    Carregando…
  </Txt>
);
