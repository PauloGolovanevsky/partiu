import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, useColorScheme, type ImageSourcePropType } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setStatusBarStyle } from 'expo-status-bar';
import { useFocusEffect } from 'expo-router';
import { PALETTES, type Luz, type Palette } from '@partiu/shared';

/** Tema do app. As cores vêm de `packages/shared/src/design.ts`; regras de uso em docs/design-system.md. */
export type Modo = 'escuro' | 'claro';
export type Preferencia = Modo | 'sistema';

const KEY = 'partiu.tema';

type Theme = { colors: Palette; modo: Modo; preferencia: Preferencia; setPreferencia: (p: Preferencia) => void };
const Ctx = createContext<Theme>({ colors: PALETTES.escuro, modo: 'escuro', preferencia: 'escuro', setPreferencia: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  // null enquanto lê a escolha salva, para não piscar no tema errado
  const [preferencia, setPref] = useState<Preferencia | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => setPref(v === 'claro' || v === 'sistema' ? v : 'escuro'))
      .catch(() => setPref('escuro'));
  }, []);

  const setPreferencia = useCallback((p: Preferencia) => {
    setPref(p);
    AsyncStorage.setItem(KEY, p).catch(() => {});
  }, []);

  const modo: Modo = preferencia === 'sistema' ? (system === 'light' ? 'claro' : 'escuro') : (preferencia ?? 'escuro');

  useEffect(() => {
    setStatusBarStyle(modo === 'escuro' ? 'light' : 'dark');
    if (Platform.OS !== 'web') return;
    // cor atrás da página e da barra do navegador do celular
    const fundo = PALETTES[modo].fundo;
    document.documentElement.lang = 'pt-BR';
    document.documentElement.style.colorScheme = modo === 'escuro' ? 'dark' : 'light';
    document.body.style.backgroundColor = fundo;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = fundo;
  }, [modo]);

  const value = useMemo(() => ({ colors: PALETTES[modo], modo, preferencia: preferencia ?? 'escuro', setPreferencia }), [modo, preferencia, setPreferencia]);
  if (preferencia === null) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
export const useColors = () => useContext(Ctx).colors;

/** Força o escuro num trecho: texto sobre foto é sempre claro, em qualquer tema. */
export function SobreFoto({ children }: { children: ReactNode }) {
  const t = useTheme();
  const value = useMemo(() => ({ ...t, colors: PALETTES.escuro, modo: 'escuro' as const }), [t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Telas que abrem com foto no topo usam barra de status clara enquanto estão em foco. */
export function useBarraClara(ativo = true) {
  const { modo } = useTheme();
  useFocusEffect(
    useCallback(() => {
      if (ativo) setStatusBarStyle('light');
      return () => setStatusBarStyle(modo === 'escuro' ? 'light' : 'dark');
    }, [modo, ativo]),
  );
}

export const fonts = {
  regular: 'MonaSans-Regular',
  medium: 'MonaSans-Medium',
  semibold: 'MonaSans-SemiBold',
  bold: 'MonaSans-Bold',
  titulo: 'MonaSans-Titulo',
};

export const fontAssets = {
  'MonaSans-Regular': require('../assets/fonts/MonaSans-Regular.ttf'),
  'MonaSans-Medium': require('../assets/fonts/MonaSans-Medium.ttf'),
  'MonaSans-SemiBold': require('../assets/fonts/MonaSans-SemiBold.ttf'),
  'MonaSans-Bold': require('../assets/fonts/MonaSans-Bold.ttf'),
  'MonaSans-Titulo': require('../assets/fonts/MonaSans-Titulo.ttf'),
};

/** Fotos usadas quando o grupo ainda não enviou uma capa (Unsplash, licença livre). */
export const fotos: Record<Luz | 'entrada', ImageSourcePropType> = {
  entrada: require('../assets/fotos/entrada.jpg'),
  amanhecer: require('../assets/fotos/amanhecer.jpg'),
  dia: require('../assets/fotos/dia.jpg'),
  entardecer: require('../assets/fotos/entardecer.jpg'),
  noite: require('../assets/fotos/noite.jpg'),
};

export const radius = { bloco: 4, foto: 8, controle: 12 };
/** Margem lateral das telas. */
export const GUTTER = 24;
