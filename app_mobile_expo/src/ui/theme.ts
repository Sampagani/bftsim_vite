/**
 * Thème Marée : mêmes couleurs que le site (src/index.css).
 * Trois modes : clair (Sable & Écume), nuit (Abysse), plein soleil (contraste fort).
 */
import { useSyncExternalStore } from 'react';

export type ModeTheme = 'clair' | 'nuit' | 'soleil';

const CLAIR = {
  canvas: '#F4EFE3',
  surface: '#FBF8F0',
  'surface-muted': '#E7E2D6',
  'surface-high': '#E7E2D6',
  ink: '#0B2B2E',
  'ink-soft': '#49473E',
  'ink-faint': '#666357',
  hairline: '#E7E2D6',
  'hairline-strong': '#CAC6BB',
  accent: '#C2410C',
  'accent-hover': '#A53508',
  'accent-soft': '#F9E3DA',
  biofloc: '#1F7A74',
  'biofloc-soft': '#D1EAE8',
  etang: '#5C6B2A',
  'etang-soft': '#E6EBD2',
  ras: '#285C7E',
  'ras-soft': '#D6E6F0',
  'sand-gold': '#D8C79A',
  warn: '#B4690E',
  'warn-soft': '#F3E1B3',
  'on-vigilance': '#231B00',
  danger: '#8C2812',
  'danger-soft': '#F8DFD9',
  grid: '#E7E2D6',
};

export type Couleurs = typeof CLAIR;

const NUIT: Couleurs = {
  canvas: '#07191B',
  surface: '#0E2629',
  'surface-muted': '#143236',
  'surface-high': '#1B4045',
  ink: '#F4EFE3',
  'ink-soft': '#B9C8C4',
  'ink-faint': '#8FA39E',
  hairline: '#1E4449',
  'hairline-strong': '#2E5B61',
  accent: '#F07A48',
  'accent-hover': '#F58D60',
  'accent-soft': '#432116',
  biofloc: '#4CC4B9',
  'biofloc-soft': '#123E3D',
  etang: '#AEC264',
  'etang-soft': '#283518',
  ras: '#72B1DA',
  'ras-soft': '#17354A',
  'sand-gold': '#E5D4A6',
  warn: '#E8A94B',
  'warn-soft': '#3B2B11',
  'on-vigilance': '#F5E4B8',
  danger: '#F0715E',
  'danger-soft': '#421B15',
  grid: '#193B3F',
};

const SOLEIL: Couleurs = {
  ...CLAIR,
  canvas: '#FFFFFF',
  surface: '#FFFFFF',
  'surface-muted': '#EFECE3',
  'surface-high': '#E2DDD0',
  ink: '#051618',
  'ink-soft': '#1E2E30',
  'ink-faint': '#3B494B',
  hairline: '#9D988A',
  'hairline-strong': '#5E5B52',
  accent: '#9A2F05',
  'accent-hover': '#7D2503',
  biofloc: '#0E5853',
  etang: '#3C4716',
  warn: '#7F4400',
  danger: '#6E1B09',
  grid: '#CFCAC0',
};

export const PALETTES: Record<ModeTheme, Couleurs> = { clair: CLAIR, nuit: NUIT, soleil: SOLEIL };

/** Couleurs de marque fixes : elles ne changent pas avec le mode (écrans d'accueil). */
export const MARQUE: Record<string, string> = {
  abysse: '#0B2B2E',
  'abysse-soft': '#163538',
  lagon: '#1F7A74',
  braise: '#C2410C',
  'braise-hover': '#A8360A',
  floc: '#D8C79A',
  algue: '#5C6B2A',
  ecume: '#FBF8F0',
  fond: '#F4EFE3',
  sable: '#E7E2D6',
  'galet-border': '#CAC6BB',
  'texte-doux': '#49473E',
  stable: '#1F7A74',
  'stable-container': '#D1EAE8',
  vigilance: '#B4690E',
  'vigilance-container': '#F3E1B3',
  urgence: '#8C2812',
  'urgence-soft': '#F9E3DD',
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
};

/** Variables CSS du site citées dans les données et les courbes : var(--bft-lagon)… */
const VARIABLES: Record<string, keyof Couleurs> = {
  lagon: 'biofloc',
  'lagon-soft': 'biofloc-soft',
  braise: 'accent',
  'braise-hover': 'accent-hover',
  'braise-soft': 'accent-soft',
  algue: 'etang',
  'algue-soft': 'etang-soft',
  floc: 'sand-gold',
  vigilance: 'warn',
  'vigilance-soft': 'warn-soft',
  urgence: 'danger',
  'urgence-soft': 'danger-soft',
};

export const OMBRES: Record<ModeTheme, { carte: string; bouton: string }> = {
  clair: {
    carte: '0px 8px 24px -8px rgba(11, 43, 46, 0.08)',
    bouton: '0px 2px 8px -2px rgba(11, 43, 46, 0.12), 0px 1px 2px 0px rgba(11, 43, 46, 0.06)',
  },
  nuit: {
    carte: '0px 8px 24px -8px rgba(0, 0, 0, 0.36)',
    bouton: '0px 3px 10px -2px rgba(0, 0, 0, 0.42), 0px 1px 3px 0px rgba(0, 0, 0, 0.28)',
  },
  soleil: {
    carte: '0px 8px 24px -8px rgba(11, 43, 46, 0.08)',
    bouton: '0px 2px 8px -1px rgba(5, 22, 24, 0.18), 0px 1px 3px 0px rgba(5, 22, 24, 0.1)',
  },
};

/** Ajoute une transparence (0 à 1) à une couleur #RRGGBB. */
export function avecAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  return `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;
}

/** Traduit « var(--bft-x) » du site en couleur du mode en cours. Les autres valeurs passent telles quelles. */
export function resoudreCouleur(valeur: string, mode: ModeTheme): string {
  const m = /^var\(--bft-([a-z-]+)\)$/.exec(valeur.trim());
  if (!m) return valeur;
  const nom = VARIABLES[m[1]] ?? (m[1] as keyof Couleurs);
  return PALETTES[mode][nom] ?? MARQUE[m[1]] ?? valeur;
}

let modeActuel: ModeTheme = 'clair';
const abonnes = new Set<() => void>();

export function changerMode(mode: ModeTheme): void {
  if (mode === modeActuel) return;
  modeActuel = mode;
  abonnes.forEach((f) => f());
}

export function useMode(): ModeTheme {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => modeActuel,
    () => modeActuel
  );
}
