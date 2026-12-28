import { neutralTheme, withTokenOverrides, type ThemeComponentOverrides } from '@astryxdesign/react-native';
import { PALETTES, type Couleurs } from './theme';

type Hex = `#${string}`;

function jetons(couleurs: Couleurs, accent: keyof Couleurs = 'biofloc') {
  const c = couleurs as Record<keyof Couleurs, Hex>;
  return {
    color: {
      accent: c[accent],
      accentMuted: c['biofloc-soft'],
      backgroundBody: c.canvas,
      backgroundSurface: c.surface,
      backgroundCard: c.surface,
      backgroundPopover: c.surface,
      track: c['surface-high'],
      border: c.hairline,
      borderControl: c['hairline-strong'],
      textPrimary: c.ink,
      textSecondary: c['ink-soft'],
      iconPrimary: c.ink,
      iconSecondary: c['ink-soft'],
    },
    radius: { container: 20, element: 12 },
  };
}

/** Astryx aux couleurs Marée. Le plein soleil a son propre thème, plus contrasté. */
export const THEME_MAREE = withTokenOverrides(neutralTheme, { light: jetons(PALETTES.clair), dark: jetons(PALETTES.nuit) });
export const THEME_SOLEIL = withTokenOverrides(neutralTheme, { light: jetons(PALETTES.soleil), dark: jetons(PALETTES.soleil) });

/** Curseurs du laboratoire : poignée couleur d'encre, comme sur le site. */
export const THEME_CURSEUR = withTokenOverrides(neutralTheme, { light: jetons(PALETTES.clair, 'ink'), dark: jetons(PALETTES.nuit, 'ink') });

const paire = (nom: keyof Couleurs) => ({ light: PALETTES.clair[nom] as Hex, dark: PALETTES.nuit[nom] as Hex });
const FOND = paire('canvas');
const ETEINT = paire('surface-high');

/** Formes du site : liste « pilule » (taille md) pour choisir un bassin, champ arrondi (taille lg) dans les formulaires. */
export const FORMES: ThemeComponentOverrides = {
  Selector: [
    { when: { size: 'md' }, root: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16 }, text: { fontSize: 13, fontWeight: 500 } },
    { when: { size: 'lg' }, root: { minHeight: 46, borderRadius: 16, paddingHorizontal: 16, backgroundColor: FOND }, text: { fontSize: 15 } },
  ],
  // Le cadre du formulaire entoure déjà la date.
  DateInput: [{ when: {}, root: { borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0 }, text: { fontSize: 15 } }],
  Switch: [{ when: {}, track: { backgroundColor: ETEINT } }],
};
