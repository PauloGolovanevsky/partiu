import Svg, { Circle, Path } from 'react-native-svg';
import { ICONS, WORDMARK, sportIcon, type IconName, type Luz } from '@partiu/shared';
import { useColors } from '../theme';

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const colors = useColors();
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" accessibilityElementsHidden importantForAccessibility="no">
      <Path d={ICONS[name]} fill={color ?? colors.texto} />
    </Svg>
  );
}

export const SportIcon = ({ slug, ...p }: { slug?: string | null; size?: number; color?: string }) => <Icon name={sportIcon(slug)} {...p} />;

/** Marca. O pingo do "i" acende na cor da hora em que a turma se encontra. */
export function Wordmark({ width = 94, luz = 'noite' }: { width?: number; luz?: Luz }) {
  const colors = useColors();
  return (
    <Svg width={width} height={width * WORDMARK.ratio} viewBox={WORDMARK.viewBox} accessibilityLabel="Partiu" accessibilityRole="image">
      <Path d={WORDMARK.path} fill={colors.texto} />
      <Circle {...WORDMARK.dot} fill={colors.luz[luz]} />
    </Svg>
  );
}
