import { createContext, useContext, useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import type { Contexte, StyleTexte } from './styles';
import { PALETTES, useMode } from './theme';

/** Ce qu'un bloc transmet à son contenu. */
export interface Heritage {
  texte: StyleTexte;
  parent: 'bloc' | 'rangee' | 'colonne';
  dansTexte: boolean;
  /** Case d'une grille : le contenu prend toute la hauteur de la rangée. */
  remplir: boolean;
  dansNav: boolean;
  puces: boolean;
}

export const HeritageCtx = createContext<Heritage>({
  texte: {}, parent: 'colonne', dansTexte: false, remplir: false, dansNav: false, puces: false,
});
/** Envoi d'un formulaire par son bouton ou par la touche « Entrée ». */
export const FormulaireCtx = createContext<(() => void) | null>(null);
/** Prévient le cadre d'un champ quand le champ est actif (focus-within). */
export const FocusCtx = createContext<((actif: boolean) => void) | null>(null);
/** Nom d'un champ entouré de son libellé, pour les lecteurs d'écran. */
export const LibelleCtx = createContext<string | undefined>(undefined);

export function useContexteStyle(): Contexte {
  const mode = useMode();
  const { width, height } = useWindowDimensions();
  return useMemo(() => ({ mode, largeur: width, hauteur: height }), [mode, width, height]);
}

export function useHeritage(): Heritage {
  const h = useContext(HeritageCtx);
  const mode = useMode();
  return h.texte.couleur ? h : { ...h, texte: { ...h.texte, couleur: PALETTES[mode].ink } };
}
