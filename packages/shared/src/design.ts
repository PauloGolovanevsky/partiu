/**
 * Design system do Partiu: fonte única de cor para o app e a web.
 * A ideia central: a base é neutra e a cor só aparece para dizer a HORA do treino.
 * Documentação: docs/design-system.md
 */
export type Luz = 'amanhecer' | 'dia' | 'entardecer' | 'noite';

export type Palette = {
  /** fundo das telas */
  fundo: string;
  /** campos, balões, áreas de toque */
  superficie: string;
  /** linhas finas de apoio */
  linha: string;
  /** contorno de botões e campos (3:1 com o fundo) */
  contorno: string;
  texto: string;
  /** texto secundário (4.5:1 com fundo e superfície) */
  apoio: string;
  /** botão principal da tela */
  acao: string;
  sobreAcao: string;
  erro: string;
  luz: Record<Luz, string>;
  /** texto sobre qualquer cor de luz */
  sobreLuz: string;
};

export const PALETTES: Record<'escuro' | 'claro', Palette> = {
  escuro: {
    fundo: '#0D1014',
    superficie: '#1A1F26',
    linha: '#2B323B',
    contorno: '#6B747F',
    texto: '#F3F4F2',
    apoio: '#A7AEB7',
    acao: '#F3F4F2',
    sobreAcao: '#0D1014',
    erro: '#FF9A8F',
    luz: { amanhecer: '#FFB59A', dia: '#F4DE7C', entardecer: '#FF7A57', noite: '#8DB4F5' },
    sobreLuz: '#0D1014',
  },
  claro: {
    fundo: '#F5F6F5',
    superficie: '#E8EAEA',
    linha: '#D5D9DC',
    contorno: '#7D8791',
    texto: '#0D1014',
    apoio: '#545D67',
    acao: '#0D1014',
    sobreAcao: '#F5F6F5',
    erro: '#B3261E',
    luz: { amanhecer: '#CF6480', dia: '#A68400', entardecer: '#EA5226', noite: '#4C82DC' },
    sobreLuz: '#0D1014',
  },
};

export const LUZES: { key: Luz; label: string; de: number; ate: number }[] = [
  { key: 'amanhecer', label: 'Amanhecer', de: 5, ate: 8 },
  { key: 'dia', label: 'Dia', de: 8, ate: 16 },
  { key: 'entardecer', label: 'Entardecer', de: 16, ate: 19 },
  { key: 'noite', label: 'Noite', de: 19, ate: 5 },
];

/** Luz de uma hora decimal (0 a 24). */
export function luzDaHora(hora: number): Luz {
  if (hora >= 5 && hora < 8) return 'amanhecer';
  if (hora >= 8 && hora < 16) return 'dia';
  if (hora >= 16 && hora < 19) return 'entardecer';
  return 'noite';
}
