/**
 * Traduit les classes Tailwind du site en styles React Native.
 * Seules les classes utilisées par l'app sont connues : une classe inconnue est signalée
 * en développement et fait échouer le test `styles.test.ts`.
 */
import type { TextStyle, ViewStyle as ViewStyleRN } from 'react-native';
import { avecAlpha, MARQUE, OMBRES, PALETTES, type Couleurs, type ModeTheme } from './theme';

/** Style de bloc que l'on complète au fil de la lecture des classes. */
export type ViewStyle = { -readonly [K in keyof ViewStyleRN]: ViewStyleRN[K] };

/** Propriétés de texte : un bloc les transmet à tout ce qu'il contient, comme en CSS. */
export interface StyleTexte {
  famille?: 'corps' | 'titre' | 'mono';
  graisse?: 400 | 500 | 600 | 700;
  italique?: boolean;
  taille?: number;
  /** Interligne en multiple de la taille… */
  ratio?: number;
  /** … ou fixe, en points. */
  interligne?: number;
  couleur?: string;
  align?: 'left' | 'center' | 'right';
  espacementEm?: number;
  tabulaire?: boolean;
  souligne?: boolean;
  barre?: boolean;
  insecable?: boolean;
  /** Titre réparti sur des lignes de longueur proche. */
  equilibre?: boolean;
}

export interface Grille {
  /** Une part (fr) ou une largeur fixe en points. */
  colonnes: { part?: number; fixe?: number }[];
}

export interface StyleResolu {
  boite: ViewStyle;
  texte: StyleTexte;
  affichage: 'bloc' | 'rangee' | 'colonne' | 'grille' | 'cache';
  /** inline-flex, inline-block : le bloc prend la largeur de son contenu. */
  serre: boolean;
  /** `hidden` : seul un autre affichage (`lg:flex`) l'annule, pas `flex-col`. */
  masque: boolean;
  /** Présent dans le texte, à la suite des mots (icône ou mot). */
  dansLaLigne: boolean;
  explicitementBloc: boolean;
  /** Fond, bordure, taille… : l'élément doit être un bloc, pas un morceau de texte. */
  estBoite: boolean;
  grille?: Grille;
  etendue: number;
  separateur?: { couleur: string };
  tronque: boolean;
  defileX: boolean;
  defileY: boolean;
  fixe: boolean;
  plein: boolean;
  entree: boolean;
  tourne: boolean;
  image?: 'cover' | 'contain';
  degrade?: { sens: 'bas' | 'diagonale'; arrets: { couleur: string; opacite: number }[] };
  anneaux: string[];
  puces: boolean;
  appui: { fond?: string; opacite?: number };
  focus: { bordure?: string; anneau?: string };
  focusDedans: { bordure?: string; anneau?: string };
  inactif: { opacite?: number };
  couleurPlaceholder?: string;
  sansOmbreBouton: boolean;
  /** Élément arrondi ou bordé : un bouton reçoit alors l'ombre douce du site. */
  relief: boolean;
  premier: ViewStyle;
  dernier: ViewStyle;
  inconnues: string[];
}

export interface Contexte {
  mode: ModeTheme;
  largeur: number;
  hauteur: number;
}

const SEUILS: Record<string, number> = { sm: 640, md: 768, lg: 1024, xl: 1280 };
const CONTENEURS: Record<string, number | '100%'> = {
  xs: 320, sm: 384, md: 448, lg: 512, xl: 576, '2xl': 672, '3xl': 768, '4xl': 896, '5xl': 1024, prose: 560, full: '100%',
};
const ARRONDIS: Record<string, number> = {
  '': 4, xs: 2, sm: 4, md: 6, lg: 8, xl: 12, '2xl': 16, '3xl': 24, full: 9999, none: 0,
};
const INTERLIGNES: Record<string, number> = { none: 1, tight: 1.25, snug: 1.375, normal: 1.5, relaxed: 1.625 };
const GRAISSES: Record<string, 400 | 500 | 600 | 700> = { normal: 400, medium: 500, semibold: 600, bold: 700 };

function tailles(largeur: number): Record<string, [number, number]> {
  const telephone = largeur < SEUILS.lg;
  return {
    xs: [telephone ? 13 : 12, 1.3334],
    sm: [telephone ? 15 : 14, 1.4286],
    base: [16, 1.5],
    lg: [18, 1.5556],
    xl: [20, 1.4],
    '2xl': [24, 1.3334],
    '3xl': [30, 1.2],
    '4xl': [36, 1.1112],
  };
}

function longueur(brut: string, ctx: Contexte): number | `${number}%` | 'auto' | null {
  const crochet = /^\[(.+)\]$/.exec(brut);
  if (crochet) {
    const v = crochet[1];
    let m: RegExpExecArray | null;
    if ((m = /^(-?[\d.]+)px$/.exec(v))) return Number(m[1]);
    if ((m = /^(-?[\d.]+)rem$/.exec(v))) return Number(m[1]) * 16;
    if ((m = /^([\d.]+)vh$/.exec(v))) return (Number(m[1]) / 100) * ctx.hauteur;
    if ((m = /^([\d.]+)%$/.exec(v))) return `${Number(m[1])}%`;
    return null;
  }
  if (brut === 'px') return 1;
  if (brut === 'full') return '100%';
  if (brut === 'auto') return 'auto';
  if (brut === 'screen') return ctx.hauteur;
  const fraction = /^(\d+)\/(\d+)$/.exec(brut);
  if (fraction) return `${(Number(fraction[1]) / Number(fraction[2])) * 100}%`;
  return /^[\d.]+$/.test(brut) ? Number(brut) * 4 : null;
}

/** « ink-soft », « danger/30 », « [#0B2B2E]/55 », « [var(--bft-on-vigilance)] ». */
function couleur(brut: string, ctx: Contexte): string | null {
  const m = /^(.+?)(?:\/(\d+))?$/.exec(brut);
  if (!m) return null;
  let base: string | undefined;
  if (m[1] === 'current') return avecAlpha(PALETTES[ctx.mode].ink, m[2] ? Number(m[2]) / 100 : 1);
  const crochet = /^\[(.+)\]$/.exec(m[1]);
  if (crochet) {
    const v = /^var\(--bft-(.+)\)$/.exec(crochet[1]);
    base = v ? PALETTES[ctx.mode][v[1] as keyof Couleurs] : crochet[1].startsWith('#') ? crochet[1] : undefined;
  } else {
    base = PALETTES[ctx.mode][m[1] as keyof Couleurs] ?? MARQUE[m[1]];
  }
  if (!base) return null;
  return m[2] ? avecAlpha(base, Number(m[2]) / 100) : base;
}

/** Classes sans effet sur un téléphone (survol à la souris, transitions CSS, sélection…). */
const SANS_EFFET =
  /^(transition(-.*)?|duration-.*|ease-.*|cursor-.*|select-.*|touch-.*|outline-.*|backdrop-.*|underline-offset-.*|z-.*|bft-(bar-transition|slider|tabs-scroll)|group|appearance-.*|mix-blend-.*|object-center|border-collapse|align-.*|text-wrap|break-(words|all)|scale-.*|accent-.*|order-.*|galet-sm|shrink|will-change.*|sticky|grow-0|token:.*)$/;

function appliquer(c: string, r: StyleResolu, ctx: Contexte): boolean {
  const b = r.boite as Record<string, unknown>;
  const t = r.texte;
  let m: RegExpExecArray | null;

  switch (c) {
    case 'flex': r.affichage = r.affichage === 'colonne' ? 'colonne' : 'rangee'; r.serre = false; r.masque = false; return true;
    case 'inline-flex': r.affichage = r.affichage === 'colonne' ? 'colonne' : 'rangee'; r.serre = true; r.masque = false; return true;
    case 'flex-col': r.affichage = 'colonne'; return true;
    case 'flex-row': r.affichage = 'rangee'; return true;
    case 'grid': r.affichage = 'grille'; r.masque = false; return true;
    case 'block': r.affichage = 'bloc'; r.explicitementBloc = true; r.masque = false; return true;
    case 'inline-block': r.serre = true; r.estBoite = true; r.masque = false; return true;
    case 'inline': r.dansLaLigne = true; r.masque = false; return true;
    case 'hidden': case 'sr-only': r.masque = true; return true;
    case 'flex-wrap': b.flexWrap = 'wrap'; return true;
    case 'flex-1': b.flexGrow = 1; b.flexShrink = 1; b.flexBasis = 0; return true;
    case 'flex-none': b.flexGrow = 0; b.flexShrink = 0; b.flexBasis = 'auto'; return true;
    case 'shrink-0': b.flexShrink = 0; return true;
    case 'items-center': b.alignItems = 'center'; return true;
    case 'items-start': b.alignItems = 'flex-start'; return true;
    case 'items-end': b.alignItems = 'flex-end'; return true;
    case 'items-baseline': b.alignItems = 'baseline'; return true;
    case 'items-stretch': b.alignItems = 'stretch'; return true;
    case 'justify-center': b.justifyContent = 'center'; return true;
    case 'justify-between': b.justifyContent = 'space-between'; return true;
    case 'justify-end': b.justifyContent = 'flex-end'; return true;
    case 'justify-start': b.justifyContent = 'flex-start'; return true;
    case 'self-start': b.alignSelf = 'flex-start'; return true;
    case 'self-end': b.alignSelf = 'flex-end'; return true;
    case 'self-center': b.alignSelf = 'center'; return true;
    case 'self-auto': b.alignSelf = 'auto'; return true;
    case 'relative': return true;
    case 'absolute': b.position = 'absolute'; r.estBoite = true; return true;
    case 'fixed': b.position = 'absolute'; r.fixe = true; r.estBoite = true; return true;
    case 'overflow-hidden': b.overflow = 'hidden'; return true;
    case 'overflow-x-auto': r.defileX = true; return true;
    case 'overflow-y-auto': r.defileY = true; return true;
    case 'pointer-events-none': b.pointerEvents = 'box-none'; return true;
    case 'pointer-events-auto': b.pointerEvents = 'auto'; return true;
    case 'truncate': r.tronque = true; return true;
    case 'whitespace-nowrap': t.insecable = true; return true;
    case 'whitespace-normal': t.insecable = false; return true;
    case 'italic': t.italique = true; return true;
    case 'not-italic': t.italique = false; return true;
    case 'underline': t.souligne = true; return true;
    case 'line-through': t.barre = true; return true;
    case 'tabular-nums': t.tabulaire = true; return true;
    case 'font-body': t.famille = 'corps'; return true;
    case 'font-headline': case 'font-display': t.famille = 'titre'; return true;
    case 'font-mono': t.famille = 'mono'; return true;
    case 'text-left': t.align = 'left'; return true;
    case 'text-center': t.align = 'center'; return true;
    case 'text-right': t.align = 'right'; return true;
    case 'text-balance': t.equilibre = true; return true;
    case 'list-disc': r.puces = true; return true;
    case 'surface-elevated': r.anneaux.push(OMBRES[ctx.mode].carte); return true;
    case 'shadow-xs': r.anneaux.push('0px 1px 2px 0px rgba(0, 0, 0, 0.05)'); return true;
    case 'border-x': b.borderLeftWidth = 1; b.borderRightWidth = 1; r.estBoite = true; r.relief = true; return true;
    case 'shadow-sm': r.anneaux.push('0px 1px 3px 0px rgba(0, 0, 0, 0.1), 0px 1px 2px -1px rgba(0, 0, 0, 0.1)'); return true;
    case 'shadow-xl': r.anneaux.push('0px 20px 25px -5px rgba(0, 0, 0, 0.1), 0px 8px 10px -6px rgba(0, 0, 0, 0.1)'); return true;
    case 'shadow-none!': r.sansOmbreBouton = true; return true;
    case 'galet-lg':
      Object.assign(b, { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderBottomRightRadius: 28, borderBottomLeftRadius: 6 });
      r.relief = true; return true;
    case 'galet-md':
      Object.assign(b, { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomRightRadius: 20, borderBottomLeftRadius: 6 });
      r.relief = true; return true;
    case 'object-cover': r.image = 'cover'; return true;
    case 'object-contain': r.image = 'contain'; return true;
    case 'animate-stage-enter': r.entree = true; return true;
    case 'animate-spin': r.tourne = true; return true;
    case 'border-dashed': b.borderStyle = 'dashed'; return true;
    case 'bg-gradient-to-b': r.degrade = { sens: 'bas', arrets: r.degrade?.arrets ?? [] }; return true;
    case 'bg-gradient-to-br': r.degrade = { sens: 'diagonale', arrets: r.degrade?.arrets ?? [] }; return true;
    case 'w-[calc(100%+1rem)]': b.alignSelf = 'stretch'; return true;
  }
  if (SANS_EFFET.test(c)) return true;

  // Dégradés : from-, via-, to-
  if ((m = /^(from|via|to)-(\[.+\]|[a-z-]+)(?:\/(\d+))?$/.exec(c))) {
    const v = couleur(m[2], ctx);
    if (!v) return false;
    r.degrade = r.degrade ?? { sens: 'bas', arrets: [] };
    r.degrade.arrets.push({ couleur: v, opacite: m[3] ? Number(m[3]) / 100 : 1 });
    return true;
  }
  // Marges et espaces intérieurs
  if ((m = /^(-?)([mp])([xytblr]?)-(.+)$/.exec(c))) {
    const v = longueur(m[4], ctx);
    if (v === null) return false;
    const signe = m[1] && typeof v === 'number' ? -v : v;
    const cote = { '': '', x: 'Horizontal', y: 'Vertical', t: 'Top', b: 'Bottom', l: 'Left', r: 'Right' }[m[3]];
    if (m[2] === 'm' && v === 'auto') {
      if (m[3] === 'x') b.alignSelf = 'center';
      else b[`margin${cote}`] = 'auto';
      return true;
    }
    b[`${m[2] === 'm' ? 'margin' : 'padding'}${cote}`] = signe;
    if (m[2] === 'p' && v !== 0) r.estBoite = true;
    return true;
  }
  if ((m = /^gap-(x-|y-)?(.+)$/.exec(c))) {
    const v = longueur(m[2], ctx);
    if (typeof v !== 'number') return false;
    if (m[1] !== 'y-') b.columnGap = v;
    if (m[1] !== 'x-') b.rowGap = v;
    return true;
  }
  if ((m = /^(max-w|max-h|min-w|min-h|w|h)-(.+)$/.exec(c))) {
    const cle = { w: 'width', h: 'height', 'max-w': 'maxWidth', 'max-h': 'maxHeight', 'min-w': 'minWidth', 'min-h': 'minHeight' }[m[1]] as string;
    const v = m[1] === 'max-w' && m[2] in CONTENEURS ? CONTENEURS[m[2]] : longueur(m[2], ctx);
    if (v === null) return false;
    b[cle] = v;
    if (m[2] !== '0' && m[1] !== 'max-w') r.estBoite = true;
    return true;
  }
  if ((m = /^(-?)(inset|inset-x|inset-y|top|bottom|left|right)-(.+)$/.exec(c))) {
    const v = longueur(m[3], ctx);
    if (v === null) return false;
    const val = m[1] && typeof v === 'number' ? -v : v;
    const cotes: Record<string, string[]> = { inset: ['top', 'right', 'bottom', 'left'], 'inset-x': ['left', 'right'], 'inset-y': ['top', 'bottom'] };
    for (const k of cotes[m[2]] ?? [m[2]]) {
      if (val === 'auto') delete b[k];
      else b[k] = val;
    }
    if (m[2] === 'inset') r.plein = true;
    return true;
  }
  // Grilles
  if ((m = /^grid-cols-(\d+)$/.exec(c))) {
    r.grille = { colonnes: Array.from({ length: Number(m[1]) }, () => ({ part: 1 })) };
    return true;
  }
  if ((m = /^grid-cols-\[(.+)\]$/.exec(c))) {
    r.grille = {
      colonnes: m[1].split('_').map((p) => (p.endsWith('fr') ? { part: Number.parseFloat(p) } : { fixe: Number.parseFloat(p) })),
    };
    return true;
  }
  if ((m = /^col-span-(\d+)$/.exec(c))) { r.etendue = Number(m[1]); return true; }
  // Coins et bordures
  if ((m = /^rounded(?:-(tl|tr|bl|br|t|b))?(?:-(\[\d+px\]|[a-z0-9]+))?$/.exec(c))) {
    const brut = m[2] ?? '';
    const v = brut.startsWith('[') ? Number.parseFloat(brut.slice(1)) : ARRONDIS[brut];
    if (v === undefined) return false;
    const coins: Record<string, string[]> = { t: ['TopLeft', 'TopRight'], b: ['BottomLeft', 'BottomRight'], tl: ['TopLeft'], tr: ['TopRight'], bl: ['BottomLeft'], br: ['BottomRight'] };
    if (m[1]) for (const k of coins[m[1]]) b[`border${k}Radius`] = v;
    else b.borderRadius = v;
    if (brut === 'full' || brut === 'xl' || brut === '2xl') r.relief = true;
    if (brut === 'full') r.estBoite = true;
    return true;
  }
  if ((m = /^border(?:-([tblr]))?(?:-(\d))?$/.exec(c))) {
    const cote = { t: 'Top', b: 'Bottom', l: 'Left', r: 'Right' }[m[1] ?? ''] ?? '';
    b[`border${cote}Width`] = m[2] ? Number(m[2]) : 1;
    r.estBoite = true; r.relief = true;
    return true;
  }
  if ((m = /^border-(.+)$/.exec(c))) {
    const v = couleur(m[1], ctx);
    if (!v) return false;
    b.borderColor = v; r.relief = true;
    return true;
  }
  if (c === 'divide-y') { r.separateur = r.separateur ?? { couleur: PALETTES[ctx.mode].hairline }; return true; }
  if ((m = /^divide-(.+)$/.exec(c))) {
    const v = couleur(m[1], ctx);
    if (!v) return false;
    r.separateur = { couleur: v };
    return true;
  }
  if ((m = /^ring-(\d)$/.exec(c))) { r.anneaux.push(`anneau:${m[1]}`); return true; }
  if ((m = /^ring-offset-(\d)$/.exec(c))) { r.anneaux.push(`retrait:${m[1]}`); return true; }
  if ((m = /^ring-(offset-)?(.+)$/.exec(c))) {
    const v = couleur(m[2], ctx);
    if (!v) return false;
    r.anneaux.push(`${m[1] ? 'retraitCouleur' : 'anneauCouleur'}:${v}`);
    return true;
  }
  if ((m = /^bg-(.+)$/.exec(c))) {
    const v = couleur(m[1], ctx);
    if (!v) return false;
    b.backgroundColor = v; r.estBoite = true;
    return true;
  }
  if ((m = /^opacity-(\d+)$/.exec(c))) { b.opacity = Number(m[1]) / 100; return true; }
  if ((m = /^aspect-\[(\d+)\/(\d+)\]$/.exec(c))) { b.aspectRatio = Number(m[1]) / Number(m[2]); return true; }
  // Texte
  if ((m = /^font-(normal|medium|semibold|bold)$/.exec(c))) { t.graisse = GRAISSES[m[1]]; return true; }
  if ((m = /^leading-(.+)$/.exec(c))) {
    if (m[1] in INTERLIGNES) { t.ratio = INTERLIGNES[m[1]]; t.interligne = undefined; return true; }
    const v = longueur(m[1], ctx);
    if (typeof v !== 'number') return false;
    t.interligne = v;
    return true;
  }
  if ((m = /^tracking-\[(-?[\d.]+)(em|px)\]$/.exec(c))) {
    t.espacementEm = m[2] === 'em' ? Number(m[1]) : Number(m[1]) / 32;
    return true;
  }
  if ((m = /^text-(.+)$/.exec(c))) {
    const std = tailles(ctx.largeur)[m[1]];
    if (std) {
      t.taille = std[0];
      if (!r.inconnues.includes('§leading')) { t.ratio = std[1]; t.interligne = undefined; }
      return true;
    }
    const px = /^\[([\d.]+)px\]$/.exec(m[1]);
    if (px) { t.taille = Number(px[1]); return true; }
    const borne = /^\[clamp\(([\d.]+)rem,([\d.]+)vw,([\d.]+)rem\)\]$/.exec(m[1]);
    if (borne) {
      t.taille = Math.max(Number(borne[1]) * 16, Math.min((Number(borne[2]) / 100) * ctx.largeur, Number(borne[3]) * 16));
      return true;
    }
    const v = couleur(m[1], ctx);
    if (!v) return false;
    t.couleur = v;
    return true;
  }
  return false;
}

function vide(): StyleResolu {
  return {
    boite: {}, texte: {}, affichage: 'bloc', serre: false, masque: false, dansLaLigne: false, explicitementBloc: false, estBoite: false,
    etendue: 1, tronque: false, defileX: false, defileY: false, fixe: false, plein: false, entree: false, tourne: false,
    anneaux: [], puces: false, appui: {}, focus: {}, focusDedans: {}, inactif: {}, sansOmbreBouton: false, relief: false,
    premier: {}, dernier: {}, inconnues: [],
  };
}

/** Assemble ombre et anneaux (ring) en une seule valeur boxShadow. */
export function assemblerOmbres(anneaux: string[]): string | undefined {
  const ombres: string[] = [];
  let epaisseur = 0; let teinte = 'transparent'; let retrait = 0; let teinteRetrait = 'transparent';
  for (const a of anneaux) {
    const [cle, ...reste] = a.split(':');
    const val = reste.join(':');
    if (cle === 'anneau') epaisseur = Number(val);
    else if (cle === 'anneauCouleur') teinte = val;
    else if (cle === 'retrait') retrait = Number(val);
    else if (cle === 'retraitCouleur') teinteRetrait = val;
    else ombres.push(a);
  }
  if (epaisseur > 0) {
    if (retrait > 0) ombres.unshift(`0px 0px 0px ${retrait}px ${teinteRetrait}`);
    ombres.splice(retrait > 0 ? 1 : 0, 0, `0px 0px 0px ${retrait + epaisseur}px ${teinte}`);
  }
  return ombres.length ? ombres.join(', ') : undefined;
}

const cache = new Map<string, StyleResolu>();

export function resoudre(classes: string | undefined, ctx: Contexte): StyleResolu {
  const texte = classes ?? '';
  const dependTaille = texte.includes('clamp(') || texte.includes('vh]') || texte.includes('screen');
  const palier = Object.values(SEUILS).filter((s) => ctx.largeur >= s).length;
  const cle = `${ctx.mode}|${palier}|${dependTaille ? `${ctx.largeur}x${ctx.hauteur}` : ''}|${texte}`;
  const connu = cache.get(cle);
  if (connu) return connu;

  const r = vide();
  // Classes par palier d'écran : d'abord la base, puis sm, md, lg, xl, comme dans la feuille CSS.
  const rangs: { c: string; rang: number; variantes: string[] }[] = [];
  for (const brut of texte.split(/\s+/).filter(Boolean)) {
    const parts = brut.split(/:(?![^[]*\])/);
    const c = parts.pop() as string;
    const palierClasse = parts.find((p) => p in SEUILS);
    if (palierClasse && ctx.largeur < SEUILS[palierClasse]) continue;
    if (parts.includes('dark') && ctx.mode !== 'nuit') continue;
    rangs.push({ c, rang: palierClasse ? SEUILS[palierClasse] : 0, variantes: parts.filter((p) => !(p in SEUILS) && p !== 'dark') });
  }
  rangs.sort((a, z) => a.rang - z.rang);
  // `leading-*` l'emporte sur l'interligne de `text-*`, quel que soit l'ordre d'écriture.
  if (rangs.some((x) => x.c.startsWith('leading-') && x.variantes.length === 0)) r.inconnues.push('§leading');

  for (const { c, variantes } of rangs) {
    if (variantes.length === 0) {
      if (!appliquer(c, r, ctx)) r.inconnues.push(c);
      continue;
    }
    const v = variantes[0];
    const seul = vide();
    if (!appliquer(c, seul, ctx)) { r.inconnues.push(`${v}:${c}`); continue; }
    const fond = seul.boite.backgroundColor as string | undefined;
    const bordure = seul.boite.borderColor as string | undefined;
    const anneau = seul.anneaux.find((a) => a.startsWith('anneauCouleur:'))?.slice('anneauCouleur:'.length);
    if (v === 'hover' || v === 'active') {
      if (fond) r.appui.fond = fond;
      if (typeof seul.boite.opacity === 'number') r.appui.opacite = seul.boite.opacity;
    } else if (v === 'focus') {
      if (bordure) r.focus.bordure = bordure;
      if (anneau) r.focus.anneau = anneau;
    } else if (v === 'focus-within') {
      if (bordure) r.focusDedans.bordure = bordure;
      if (anneau) r.focusDedans.anneau = anneau;
    } else if (v === 'disabled') {
      if (typeof seul.boite.opacity === 'number') r.inactif.opacite = seul.boite.opacity;
    } else if (v === 'placeholder') {
      r.couleurPlaceholder = seul.texte.couleur;
    } else if (v === 'first') {
      Object.assign(r.premier, seul.boite);
    } else if (v === 'last') {
      Object.assign(r.dernier, seul.boite);
    } else if (v !== 'focus-visible' && v !== 'group-hover') {
      r.inconnues.push(`${v}:${c}`);
    }
  }
  r.inconnues = r.inconnues.filter((x) => x !== '§leading');
  if (r.masque) r.affichage = 'cache';
  if (r.boite.position === 'absolute' && r.boite.width === undefined && r.affichage === 'bloc') r.explicitementBloc = true;
  // mx-auto avec une largeur maximale : occupe la place disponible, centré.
  if (r.boite.alignSelf === 'center' && r.boite.maxWidth !== undefined && r.boite.width === undefined) r.boite.width = '100%';
  if (__DEV__ && r.inconnues.length) console.warn(`Classes de style inconnues : ${r.inconnues.join(' ')}`);
  cache.set(cle, r);
  return r;
}

const POLICES = {
  corps: { 400: 'DMSans_400Regular', 500: 'DMSans_500Medium', 600: 'DMSans_600SemiBold', 700: 'DMSans_700Bold' },
  corpsItalique: { 400: 'DMSans_400Regular_Italic', 500: 'DMSans_500Medium_Italic', 600: 'DMSans_600SemiBold_Italic', 700: 'DMSans_700Bold_Italic' },
  mono: { 400: 'DMMono_400Regular', 500: 'DMMono_500Medium', 600: 'DMMono_500Medium', 700: 'DMMono_500Medium' },
} as const;

/** Style React Native d'un texte, à partir des propriétés transmises par les blocs parents. */
export function versTexte(t: StyleTexte): TextStyle {
  const taille = t.taille ?? 16;
  const graisse = t.graisse ?? 400;
  const police =
    t.famille === 'titre'
      ? t.italique ? 'Fraunces_600SemiBold_Italic' : 'Fraunces_600SemiBold'
      : t.famille === 'mono'
      ? POLICES.mono[graisse]
      : t.italique ? POLICES.corpsItalique[graisse] : POLICES.corps[graisse];
  // Fraunces a de longs jambages : sous 1,15 ils seraient coupés sur Android.
  const ratio = Math.max(t.ratio ?? 1.5, t.famille === 'titre' ? 1.15 : 1);
  const s: { -readonly [K in keyof TextStyle]: TextStyle[K] } = {
    fontFamily: police,
    fontSize: taille,
    lineHeight: t.interligne ?? Math.round(taille * ratio * 10) / 10,
    color: t.couleur,
  };
  // DM Mono n'a pas de graisse au-dessus de 500 : le système l'épaissit, comme le navigateur.
  if (t.famille === 'mono') s.fontWeight = graisse >= 600 ? '700' : graisse === 500 ? '500' : '400';
  if (t.align) s.textAlign = t.align;
  if (t.espacementEm) s.letterSpacing = t.espacementEm * taille;
  if (t.tabulaire) s.fontVariant = ['tabular-nums'];
  if (t.souligne) s.textDecorationLine = 'underline';
  if (t.barre) s.textDecorationLine = 'line-through';
  return s;
}
