/**
 * Tema do app. Princípios (referência: Strava, Nike Run Club):
 * - Uma única cor de ação (verde-quadra) para o botão principal de cada tela; o resto é neutro e plano.
 * - Amarelo-faixa só para conquistas: troféus, sequência, recordes.
 * - Números de desempenho grandes, em fonte condensada.
 * - Seções de largura total sobre fundo cinza claro, sem sombras.
 */
export const colors = {
  quadra: '#0b8457',
  quadraEscuro: '#086a45',
  quadraClaro: '#e3f3ec',
  faixa: '#f5c518',
  faixaClaro: '#fff6d6',
  asfalto: '#1f2427',
  asfaltoLinha: '#343a3f',
  concreto: '#f2f3f2', // fundo das telas
  papel: '#ffffff',
  meioFio: '#5e6a66',
  apagado: '#9aa3a0',
  linha: '#e3e6e4',
  alerta: '#c0392b',
};

export const fonts = {
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  semibold: 'Barlow_600SemiBold',
  bold: 'Barlow_700Bold',
  display: 'BarlowCondensed_700Bold',
  displayHeavy: 'BarlowCondensed_800ExtraBold',
};

export const radius = { sm: 6, md: 10, lg: 14, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
