import { PALETTES, type Palette } from '@partiu/shared';

const vars = (p: Palette) =>
  Object.entries({
    fundo: p.fundo,
    superficie: p.superficie,
    linha: p.linha,
    contorno: p.contorno,
    texto: p.texto,
    apoio: p.apoio,
    acao: p.acao,
    'sobre-acao': p.sobreAcao,
    erro: p.erro,
    'sobre-luz': p.sobreLuz,
    'luz-amanhecer': p.luz.amanhecer,
    'luz-dia': p.luz.dia,
    'luz-entardecer': p.luz.entardecer,
    'luz-noite': p.luz.noite,
  })
    .map(([k, v]) => `--${k}:${v}`)
    .join(';');

const escuro = `color-scheme:dark;${vars(PALETTES.escuro)}`;
const claro = `color-scheme:light;${vars(PALETTES.claro)}`;

/** Variáveis de cor geradas dos tokens compartilhados. `.sobre-foto` fica no escuro em qualquer tema. */
export const TEMA_CSS = `:root,.sobre-foto{${escuro}}:root[data-tema=claro]{${claro}}@media (prefers-color-scheme:light){:root[data-tema=sistema]{${claro}}}.sobre-foto.sobre-foto{${escuro};color:var(--texto)}`;

export const TEMA_KEY = 'partiu.tema';
/** Roda antes da primeira pintura, para não piscar no tema errado. */
export const TEMA_SCRIPT = `try{var t=localStorage.getItem('${TEMA_KEY}');if(t==='claro'||t==='sistema')document.documentElement.dataset.tema=t}catch(e){}`;
