/**
 * Équivalents natifs des éléments du site : mêmes noms (Div, Span, P, Button…), mêmes classes.
 * Les écrans gardent ainsi exactement le contenu et la mise en page de l'app Vite.
 */
import {
  Children, cloneElement, Fragment, isValidElement, useContext, useEffect, useRef, useState,
  type ReactElement, type ReactNode,
} from 'react';
import {
  Animated, Easing, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View, type AccessibilityRole, type ImageSourcePropType,
  type KeyboardTypeOptions, type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { FocusCtx, FormulaireCtx, HeritageCtx, LibelleCtx, useContexteStyle, useHeritage, type Heritage } from './contexte';
import { useMouvementReduit } from './mouvement';
import { assemblerOmbres, resoudre, versTexte, type StyleResolu, type StyleTexte, type ViewStyle } from './styles';
import { avecAlpha, OMBRES, PALETTES, resoudreCouleur, type ModeTheme } from './theme';

type Noeud = Exclude<ReactNode, boolean | null | undefined>;

export interface PropsBalise {
  className?: string;
  style?: Record<string, unknown>;
  children?: ReactNode;
  id?: string;
  role?: string;
  title?: string;
  htmlFor?: string;
  onClick?: unknown;
  onSubmit?: (e: EvenementFormulaire) => void;
  'aria-label'?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
  'aria-live'?: 'polite' | 'assertive' | 'off';
  [autre: `aria-${string}`]: unknown;
}

export interface EvenementFormulaire {
  preventDefault: () => void;
}
export interface EvenementChamp {
  target: { value: string; checked: boolean };
}

const EN_LIGNE = new Set<unknown>();

/** Aplati les fragments et retire les valeurs vides, comme le fait le navigateur. */
export function aplatir(children: ReactNode): Noeud[] {
  const sortie: Noeud[] = [];
  Children.forEach(children, (c) => {
    if (c === null || c === undefined || typeof c === 'boolean') return;
    if (isValidElement<{ children?: ReactNode }>(c) && c.type === Fragment) {
      aplatir(c.props.children).forEach((f, i) => {
        sortie.push(isValidElement(f) && c.key !== null ? cloneElement(f, { key: `${c.key}-${f.key ?? i}` }) : f);
      });
    } else {
      sortie.push(c as Noeud);
    }
  });
  return sortie;
}

/** Texte brut d'un contenu : nom des champs pour les lecteurs d'écran, largeur des colonnes. */
export function texteDe(children: ReactNode): string {
  return aplatir(children)
    .map((c) => (isValidElement<{ children?: ReactNode }>(c) ? texteDe(c.props.children) : String(c)))
    .join('');
}

function classesDe(n: Noeud): string {
  return isValidElement<{ className?: string }>(n) ? n.props.className ?? '' : '';
}

const ROLES: Record<string, AccessibilityRole> = {
  alert: 'alert', button: 'button', tab: 'tab', tablist: 'tablist', switch: 'switch', img: 'image', progressbar: 'progressbar', list: 'list', dialog: 'none',
};

function accessibilite(p: PropsBalise) {
  const cache = p['aria-hidden'] === true || p['aria-hidden'] === 'true';
  return {
    accessibilityLabel: p['aria-label'],
    accessibilityRole: p.role ? ROLES[p.role] : undefined,
    accessibilityLiveRegion: p['aria-live'] === 'off' ? ('none' as const) : p['aria-live'],
    accessibilityElementsHidden: cache || undefined,
    importantForAccessibility: cache ? ('no-hide-descendants' as const) : undefined,
    'aria-hidden': cache || undefined,
    accessibilityState: {
      selected: p['aria-selected'] === true || p['aria-pressed'] === true || undefined,
      checked: typeof p['aria-checked'] === 'boolean' ? p['aria-checked'] : undefined,
      expanded: typeof p['aria-expanded'] === 'boolean' ? p['aria-expanded'] : undefined,
    },
  };
}

function styleLibre(style: Record<string, unknown> | undefined, mode: ModeTheme): ViewStyle {
  if (!style) return {};
  const { transition: _t, animationDelay: _a, ...reste } = style;
  if (typeof reste.backgroundColor === 'string') reste.backgroundColor = resoudreCouleur(reste.backgroundColor, mode);
  return reste as ViewStyle;
}

/** Place du bloc dans son parent : ce que CSS fait seul et que React Native ne fait pas. */
function placement(r: StyleResolu, h: Heritage, styleFixe?: ViewStyle): ViewStyle {
  const b: ViewStyle = { ...r.boite, ...styleFixe };
  if (h.parent === 'rangee') {
    // En CSS un élément de rangée peut rétrécir ; sa taille fixe ou « insécable » l'en empêche.
    if (b.flexShrink === undefined) {
      const rigide = typeof b.width === 'number' || (r.texte.insecable && !r.tronque && b.minWidth !== 0);
      b.flexShrink = rigide ? 0 : 1;
    }
  } else {
    if (b.flexGrow === 1 && b.flexBasis === 0 && styleFixe?.flexBasis === undefined) {
      b.flexBasis = 'auto';
      b.flexShrink = r.defileY ? 1 : 0;
    } else if (b.flexShrink === undefined && r.defileY) {
      b.flexShrink = 1;
    }
    if (r.serre && h.parent === 'bloc' && b.alignSelf === undefined) {
      b.alignSelf = h.texte.align === 'center' ? 'center' : h.texte.align === 'right' ? 'flex-end' : 'flex-start';
    }
  }
  if (h.remplir && b.flexGrow === undefined && b.height === undefined && b.alignSelf === undefined) b.flexGrow = 1;
  return b;
}

/** Bordure sans couleur : couleur du texte en CSS, trait discret ici. */
function finirBordure(b: ViewStyle, mode: ModeTheme): ViewStyle {
  if (b.borderColor === undefined && (b.borderWidth || b.borderTopWidth || b.borderBottomWidth)) b.borderColor = PALETTES[mode].hairline;
  return b;
}

function Degrade({ r }: { r: StyleResolu }) {
  const d = r.degrade;
  if (!d) return null;
  return (
    <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="d" x1="0" y1="0" x2={d.sens === 'bas' ? '0' : '1'} y2="1">
            {d.arrets.map((a, i) => (
              <Stop key={i} offset={i / Math.max(1, d.arrets.length - 1)} stopColor={a.couleur.slice(0, 7)} stopOpacity={a.opacite} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#d)" />
      </Svg>
    </View>
  );
}

/** Entrée d'un écran : fondu et léger glissement (280 ms), supprimé si le téléphone réduit les animations. */
function Entree({ style, children }: { style: ViewStyle; children: ReactNode }) {
  const reduit = useMouvementReduit();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduit) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: 280, easing: Easing.bezier(0.2, 0, 0, 1), useNativeDriver: Platform.OS !== 'web' });
    a.start();
    return () => a.stop();
  }, [v, reduit]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

function estEnLigne(n: Noeud, ctx: Parameters<typeof resoudre>[1]): boolean {
  if (!isValidElement(n)) return true;
  if (!EN_LIGNE.has(n.type)) return false;
  const r = resoudre(classesDe(n), ctx);
  return r.dansLaLigne || !(r.estBoite || r.explicitementBloc || r.affichage !== 'bloc');
}

function estIcone(n: Noeud): boolean {
  return isValidElement(n) && Boolean((n.type as { estIcone?: boolean }).estIcone);
}

/** Dispose les enfants selon l'affichage du bloc : suite de textes, rangée, colonne ou grille. */
function Contenu({ r, h, children, espace }: { r: StyleResolu; h: Heritage; children: ReactNode; espace?: ViewStyle }) {
  const ctx = useContexteStyle();
  const enfants = aplatir(children);
  const base: Heritage = { ...h, parent: r.affichage === 'rangee' ? 'rangee' : r.affichage === 'colonne' ? 'colonne' : 'bloc', remplir: false };
  const avec = (n: ReactNode, ctxEnfant: Heritage = base, key?: string | number) => (
    <HeritageCtx.Provider key={key} value={ctxEnfant}>{n}</HeritageCtx.Provider>
  );

  if (r.affichage === 'grille' && r.grille && r.grille.colonnes.length > 1) {
    const cols = r.grille.colonnes;
    const rangees: { n: Noeud; debut: number; etendue: number }[][] = [[]];
    let position = 0;
    for (const n of enfants) {
      const c = resoudre(classesDe(n), ctx);
      if (c.affichage === 'cache' && c.boite.position === undefined) continue;
      const etendue = Math.min(c.etendue, cols.length);
      if (position + etendue > cols.length) { rangees.push([]); position = 0; }
      rangees[rangees.length - 1].push({ n, debut: position, etendue });
      position += etendue;
    }
    const align = r.boite.alignItems;
    return (
      <>
        {rangees.filter((x) => x.length).map((rangee, i) => {
          const fin = rangee.reduce((s, x) => s + x.etendue, 0);
          return (
            <View key={i} style={{ flexGrow: r.boite.height !== undefined ? 1 : 0, flexDirection: 'row', columnGap: espace?.columnGap, alignItems: align ?? 'stretch' }}>
              {rangee.map(({ n, debut, etendue }, j) => {
                const largeur = cols.slice(debut, debut + etendue);
                const fixe = largeur.length === 1 && largeur[0].fixe !== undefined ? largeur[0].fixe : undefined;
                const part = largeur.reduce((s, c) => s + (c.part ?? 0), 0);
                return (
                  <View key={isValidElement(n) && n.key !== null ? n.key : j} style={fixe !== undefined ? { width: fixe } : { flexGrow: part, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>
                    {avec(isValidElement(n) ? n : <Texte>{n}</Texte>, { ...base, parent: 'colonne', remplir: align === undefined })}
                  </View>
                );
              })}
              {fin < cols.length && <View style={{ flexGrow: cols.length - fin, flexBasis: 0, marginLeft: 0 }} />}
            </View>
          );
        })}
      </>
    );
  }

  // Textes et mots stylés qui se suivent : un seul paragraphe.
  const groupes: { cle: string | number; noeuds: Noeud[]; ligne: boolean }[] = [];
  const estFlex = r.affichage !== 'bloc';
  enfants.forEach((n, i) => {
    const ligne = estFlex
      ? !isValidElement(n)
      : estEnLigne(n, ctx) || (estIcone(n) && resoudre(classesDe(n), ctx).dansLaLigne);
    const precedent = groupes[groupes.length - 1];
    if (ligne && precedent?.ligne) precedent.noeuds.push(n);
    else groupes.push({ cle: isValidElement(n) && n.key !== null ? n.key : i, noeuds: [n], ligne });
  });
  const utiles = groupes.filter((g) => !g.ligne || g.noeuds.some((n) => isValidElement(n) || String(n).trim() !== ''));

  return (
    <>
      {utiles.map((g, i) => {
        let contenu: ReactNode;
        if (!g.ligne) {
          const n = g.noeuds[0] as ReactElement<{ __bord?: ViewStyle }>;
          const c = resoudre(classesDe(n), ctx);
          const bord = { ...(i === 0 ? c.premier : null), ...(i === utiles.length - 1 ? c.dernier : null) };
          contenu = Object.keys(bord).length ? cloneElement(n, { __bord: bord }) : n;
        } else if (g.noeuds.some(estIcone)) {
          // Icône à la suite des mots : rangée, plus sûre qu'une image dans un texte sur Android.
          const centre = h.texte.align === 'center';
          contenu = (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: centre ? 'center' : 'flex-start' }}>
              <HeritageCtx.Provider value={{ ...base, parent: 'rangee' }}>
                {g.noeuds.map((n, k) => (isValidElement(n) ? <Fragment key={k}>{n}</Fragment> : <Texte key={k}>{String(n).trim()}</Texte>))}
              </HeritageCtx.Provider>
            </View>
          );
        } else {
          contenu = <Texte tronque={r.tronque}>{g.noeuds}</Texte>;
        }
        if (r.separateur && i > 0) {
          contenu = <View style={{ borderTopWidth: 1, borderTopColor: r.separateur.couleur }}>{contenu}</View>;
        }
        return avec(contenu, base, g.cle);
      })}
    </>
  );
}

/** Paragraphe : hérite de tout le style de texte des blocs qui l'entourent. */
function Texte({ children, tronque }: { children: ReactNode; tronque?: boolean }) {
  const h = useHeritage();
  const insecable = h.texte.insecable && !tronque;
  return (
    <HeritageCtx.Provider value={{ ...h, dansTexte: true }}>
      <Text
        numberOfLines={tronque ? 1 : undefined}
        textBreakStrategy={h.texte.equilibre ? 'balanced' : undefined}
        style={[versTexte(h.texte), { flexShrink: insecable ? 0 : 1 }, insecable && Platform.OS === 'web' ? ({ whiteSpace: 'nowrap' } as object) : null, h.texte.equilibre && Platform.OS === 'web' ? ({ textWrap: 'balance' } as object) : null]}
      >
        {children}
      </Text>
    </HeritageCtx.Provider>
  );
}

/** Traits d'un élément par défaut : ce que la feuille de style du navigateur apporte. */
interface Defauts { texte?: StyleTexte; nav?: boolean }

function Bloc({ defauts, __bord, ...p }: PropsBalise & { defauts?: Defauts; __bord?: ViewStyle }) {
  const ctx = useContexteStyle();
  const h = useHeritage();
  const insets = useSafeAreaInsets();
  const formulaire = useContext(FormulaireCtx);
  const [champActif, setChampActif] = useState(false);
  const r = resoudre(p.className, ctx);
  const texte = { ...h.texte, ...defauts?.texte, ...definis(r.texte) };

  if (h.dansTexte) {
    if (r.affichage === 'cache') return null;
    const fond = r.boite.backgroundColor;
    return (
      <HeritageCtx.Provider value={{ ...h, texte }}>
        <Text style={[versTexte(texte), fond ? { backgroundColor: fond } : null]}>{p.children}</Text>
      </HeritageCtx.Provider>
    );
  }
  if (r.affichage === 'cache') return null;

  const b = finirBordure({ ...placement(r, h, styleLibre(p.style, ctx.mode)), ...__bord }, ctx.mode);
  // Dans une grille, `items-*` aligne chaque rangée en hauteur (voir Contenu), jamais la largeur.
  if (r.affichage === 'grille') delete b.alignItems;
  const surveilleFocus = Boolean(r.focusDedans.bordure || r.focusDedans.anneau);
  const anneaux = [...r.anneaux];
  if (champActif) {
    if (r.focusDedans.bordure) b.borderColor = r.focusDedans.bordure;
    if (r.focusDedans.anneau) anneaux.push('anneau:2', `anneauCouleur:${r.focusDedans.anneau}`);
  }
  const ombre = assemblerOmbres(anneaux);
  if (ombre) b.boxShadow = ombre;

  const herite: Heritage = { ...h, texte, dansNav: h.dansNav || Boolean(defauts?.nav), puces: r.puces, remplir: false };
  const interieur: ViewStyle = {};
  if (r.affichage === 'rangee') interieur.flexDirection = 'row';
  if (r.affichage === 'rangee' && b.alignItems === undefined) interieur.alignItems = 'stretch';

  // Fenêtre par-dessus l'écran.
  if (r.fixe && r.plein) {
    const fermer = typeof p.onClick === 'function' ? (p.onClick as () => void) : undefined;
    const { position: _p, top: _t, right: _r, bottom: _b, left: _l, ...cadre } = b;
    return (
      <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={fermer} visible>
        <KeyboardAvoidingView behavior="padding" style={[cadre, interieur, { flex: 1, paddingTop: insets.top }]} accessibilityViewIsModal accessibilityLabel={p['aria-label']}>
          <Pressable style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} onPress={fermer} accessibilityLabel="Fermer" accessibilityRole="button" />
          <HeritageCtx.Provider value={herite}>
            <Contenu r={{ ...r, fixe: false }} h={{ ...herite }}>{p.children}</Contenu>
          </HeritageCtx.Provider>
        </KeyboardAvoidingView>
      </Modal>
    );
  }
  if (r.fixe && typeof b.bottom === 'number') b.bottom += insets.bottom;

  let enfants: ReactNode = <Contenu r={r} h={herite} espace={b}>{p.children}</Contenu>;
  if (surveilleFocus) enfants = <FocusCtx.Provider value={setChampActif}>{enfants}</FocusCtx.Provider>;
  if (p.onSubmit) {
    const envoyer = () => p.onSubmit?.({ preventDefault: () => {} });
    enfants = <FormulaireCtx.Provider value={envoyer}>{enfants}</FormulaireCtx.Provider>;
  } else if (formulaire && r.fixe) {
    enfants = <FormulaireCtx.Provider value={null}>{enfants}</FormulaireCtx.Provider>;
  }

  if (r.defileX || r.defileY) {
    // Le cadre garde taille et bordures ; les espacements passent dans la partie qui défile.
    const cadre: Record<string, unknown> = {}; const dedans: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(b)) {
      (/^(padding|alignItems|justifyContent|columnGap|rowGap|flexWrap)/.test(k) ? dedans : cadre)[k] = v;
    }
    // Un ScrollView s'étire par défaut : à côté d'autres blocs, il garde sa largeur.
    if (r.defileY && h.parent === 'rangee') cadre.flexGrow = cadre.flexGrow ?? 0;
    if (r.defileX) { cadre.flexGrow = cadre.flexGrow ?? 0; dedans.minWidth = '100%'; }
    return (
      <ScrollView
        horizontal={r.defileX} nestedScrollEnabled keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={r.defileY}
        showsHorizontalScrollIndicator={false} style={cadre as ViewStyle} contentContainerStyle={[interieur, dedans as ViewStyle]} {...accessibilite(p)}
      >
        {enfants}
      </ScrollView>
    );
  }

  const contenu = <>{r.degrade && <Degrade r={r} />}{enfants}</>;
  if (r.entree) return <Entree style={{ ...interieur, ...b }}>{contenu}</Entree>;
  return <View style={[interieur, b]} {...accessibilite(p)}>{contenu}</View>;
}

function definis(t: StyleTexte): StyleTexte {
  return Object.fromEntries(Object.entries(t).filter(([k, v]) => v !== undefined || k === 'interligne')) as StyleTexte;
}

function balise(defauts?: Defauts, enLigne = false) {
  const C = (p: PropsBalise) => <Bloc defauts={defauts} {...p} />;
  if (enLigne) EN_LIGNE.add(C);
  return C;
}

export const Div = balise();
export const Section = balise();
export const Article = balise();
export const Header = balise();
export const Footer = balise();
export const Main = balise();
export const Figure = balise();
export const Figcaption = balise();
export const Form = balise();
export const Fieldset = balise();
export const Legend = balise();
export const P = balise();
export const Dl = balise();
export const Dt = balise();
export const Dd = balise();
export const Ul = balise();
export const Ol = balise();
export const Nav = balise({ nav: true });
export const Span = balise(undefined, true);
export const Strong = balise({ texte: { graisse: 700 } }, true);

function titre() {
  const C = (p: PropsBalise) => <View accessibilityRole="header" style={{ flexShrink: 1 }}><Bloc {...p} /></View>;
  return C;
}
export const H1 = titre();
export const H2 = titre();
export const H3 = titre();

/** Ligne de liste, avec puce si la liste le demande. */
export function Li(p: PropsBalise) {
  const h = useHeritage();
  if (!h.puces) return <Bloc {...p} />;
  return (
    <View style={{ flexDirection: 'row', marginLeft: -16 }}>
      <Text style={[versTexte(h.texte), { width: 16 }]}>•</Text>
      <View style={{ flex: 1 }}><Bloc {...p} /></View>
    </View>
  );
}

/* ------------------------------------------------------------------ Boutons */

export interface PropsBouton extends PropsBalise {
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
}

export function Button({ className, children, onClick, disabled, type, style, __bord, ...p }: PropsBouton & { __bord?: ViewStyle }) {
  const ctx = useContexteStyle();
  const h = useHeritage();
  const envoyer = useContext(FormulaireCtx);
  const r = resoudre(className, ctx);
  if (r.affichage === 'cache') return null;

  const role = p.role;
  const b = { ...placement({ ...r, serre: r.serre || r.affichage === 'bloc' }, h, styleLibre(style, ctx.mode)), ...__bord };
  const texte = { ...h.texte, align: 'center' as const, ...definis(r.texte) };
  // Règle du site : pas de bordure sur les boutons, une ombre douce à la place.
  const relief = r.relief && role !== 'tab' && role !== 'switch' && !h.dansNav;
  if (relief && !r.boite.borderBottomWidth) { b.borderWidth = 0; }
  finirBordure(b, ctx.mode);
  if (h.dansNav) b.borderWidth = r.boite.borderWidth;
  const ombre = assemblerOmbres([...r.anneaux, ...(relief && !r.sansOmbreBouton ? [OMBRES[ctx.mode].bouton] : [])]);
  if (ombre) b.boxShadow = ombre;
  const sens: ViewStyle = { flexDirection: r.affichage === 'rangee' ? 'row' : 'column' };
  if (r.affichage === 'bloc') sens.justifyContent = 'center';
  else if (b.alignItems === undefined && r.affichage === 'rangee') sens.alignItems = 'stretch';

  // Zone à toucher d'au moins 44 points, même pour un petit bouton.
  const hauteur = Number(b.height ?? b.minHeight ?? 0) || 0;
  const largeur = Number(b.width ?? b.minWidth ?? 44) || 44;
  const debord = { top: Math.max(0, (44 - hauteur) / 2), bottom: Math.max(0, (44 - hauteur) / 2), left: Math.max(0, (44 - largeur) / 2), right: Math.max(0, (44 - largeur) / 2) };
  const ax = accessibilite(p);

  return (
    <Pressable
      disabled={disabled}
      onPress={type === 'submit' ? () => { onClick?.(); envoyer?.(); } : onClick}
      hitSlop={hauteur >= 44 ? undefined : debord}
      {...ax}
      accessibilityRole={ax.accessibilityRole ?? 'button'}
      accessibilityState={{ ...ax.accessibilityState, disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        sens, b,
        pressed && (r.appui.fond ? { backgroundColor: r.appui.fond } : { opacity: r.appui.opacite ?? 0.8 }),
        disabled && { opacity: r.inactif.opacite ?? 0.6 },
      ]}
    >
      <HeritageCtx.Provider value={{ ...h, texte, remplir: false }}>
        <Contenu r={r} h={{ ...h, texte, remplir: false }} espace={b}>{children}</Contenu>
      </HeritageCtx.Provider>
    </Pressable>
  );
}

/* ------------------------------------------------------------------- Champs */

const cibles = new Map<string, () => void>();
const libelles = new Map<string, string>();

export function Label({ htmlFor, children, ...p }: PropsBalise) {
  const texte = texteDe(children).replace(/\s+/g, ' ').trim();
  if (htmlFor) libelles.set(htmlFor, texte);
  const contenu = <LibelleCtx.Provider value={texte}><Bloc {...p}>{children}</Bloc></LibelleCtx.Provider>;
  if (!htmlFor) return contenu;
  // Toucher le libellé active le champ, comme sur le site.
  return <Pressable accessible={false} onPress={() => cibles.get(htmlFor)?.()}>{contenu}</Pressable>;
}

export function useNomChamp(id: string | undefined, ariaLabel: string | undefined): string | undefined {
  const entoure = useContext(LibelleCtx);
  return ariaLabel ?? (id ? libelles.get(id) : undefined) ?? entoure;
}

export function useCible(id: string | undefined, activer: () => void): void {
  const f = useRef(activer);
  useEffect(() => { f.current = activer; });
  useEffect(() => {
    if (!id) return;
    cibles.set(id, () => f.current());
    return () => { cibles.delete(id); };
  }, [id]);
}

export interface PropsChamp {
  id?: string;
  className?: string;
  type?: 'text' | 'password' | 'number' | 'email';
  inputMode?: 'text' | 'url' | 'numeric' | 'decimal' | 'none' | 'tel' | 'email' | 'search';
  value?: string | number;
  onChange?: (e: EvenementChamp) => void;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  readOnly?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: string;
  autoComplete?: string;
  rows?: number;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

const CLAVIERS: Partial<Record<NonNullable<PropsChamp['inputMode']>, KeyboardTypeOptions>> = { url: 'url' };

function Champ({ lignes, ...p }: PropsChamp & { lignes?: number }) {
  const ctx = useContexteStyle();
  const h = useHeritage();
  const cadre = useContext(FocusCtx);
  const envoyer = useContext(FormulaireCtx);
  const ref = useRef<TextInputInstance>(null);
  const [actif, setActif] = useState(false);
  const r = resoudre(p.className, ctx);
  const nom = useNomChamp(p.id, p['aria-label']);
  useCible(p.id, () => ref.current?.focus());

  const b = finirBordure(placement(r, h), ctx.mode);
  if (actif && r.focus.bordure) b.borderColor = r.focus.bordure;
  if (actif && r.focus.anneau) b.boxShadow = assemblerOmbres(['anneau:2', `anneauCouleur:${r.focus.anneau}`]);
  const { lineHeight: interligne, ...texte } = versTexte({ ...h.texte, ...definis(r.texte), align: r.texte.align ?? h.texte.align ?? 'left' });
  const inputMode = p.inputMode ?? (p.type === 'number' ? 'decimal' : undefined);

  return (
    <TextInput
      ref={ref}
      value={p.value === undefined ? undefined : String(p.value)}
      onChangeText={(value) => p.onChange?.({ target: { value, checked: false } })}
      placeholder={p.placeholder}
      placeholderTextColor={r.couleurPlaceholder ?? avecAlpha(texte.color as string, 0.5)}
      maxLength={p.maxLength}
      editable={!p.disabled && !p.readOnly}
      secureTextEntry={p.type === 'password'}
      inputMode={inputMode}
      keyboardType={inputMode ? CLAVIERS[inputMode] : undefined}
      autoCapitalize={p.autoCapitalize ?? (p.type === 'password' ? 'none' : undefined)}
      autoCorrect={p.autoCorrect === 'off' || p.type === 'password' ? false : undefined}
      autoComplete={p.autoComplete === 'off' ? 'off' : undefined}
      multiline={lignes !== undefined}
      textAlignVertical={lignes !== undefined ? 'top' : 'center'}
      submitBehavior={lignes !== undefined ? 'newline' : 'blurAndSubmit'}
      onSubmitEditing={lignes === undefined && envoyer ? envoyer : undefined}
      returnKeyType={lignes === undefined && envoyer ? 'send' : undefined}
      accessibilityLabel={nom}
      aria-invalid={p['aria-invalid']}
      onFocus={() => { setActif(true); cadre?.(true); }}
      onBlur={() => { setActif(false); cadre?.(false); }}
      style={[
        texte, b,
        lignes !== undefined && { minHeight: lignes * (interligne ?? 22) + 28, lineHeight: interligne },
        { includeFontPadding: false, outlineStyle: 'none' } as object,
        { minWidth: b.minWidth ?? 0 },
      ]}
    />
  );
}

export const Input = (p: PropsChamp) => <Champ {...p} />;
export const Textarea = ({ rows = 3, ...p }: PropsChamp) => <Champ {...p} lignes={rows} />;

/* ------------------------------------------------------------------- Images */

export function Img({ src, alt, className, onError }: { src: ImageSourcePropType | string; alt: string; className?: string; onError?: () => void }) {
  const ctx = useContexteStyle();
  const h = useHeritage();
  const r = resoudre(className, ctx);
  if (r.affichage === 'cache') return null;
  const b = finirBordure(placement(r, h), ctx.mode);
  const { boxShadow: _o, ...cadre } = b as ViewStyle & Record<string, unknown>;
  const ombre = assemblerOmbres(r.anneaux);
  return (
    <View style={[cadre, { overflow: 'hidden' }, ombre ? { boxShadow: ombre } : null]}>
      <Image
        source={typeof src === 'string' ? { uri: src } : src}
        resizeMode={r.image ?? 'cover'}
        accessibilityLabel={alt || undefined}
        accessible={Boolean(alt)}
        onError={onError}
        style={{ width: '100%', height: '100%' }}
      />
    </View>
  );
}

/* ----------------------------------------------------------------- Tableaux */

interface PropsCase extends PropsBalise { __largeur?: number }
type PropsRangee = PropsBalise & { __largeurs?: number[] };

const RANGEES = new Set<unknown>();

function rangeesDe(children: ReactNode): ReactElement<PropsBalise>[] {
  return aplatir(children).flatMap((n) =>
    !isValidElement<PropsBalise>(n) ? [] : RANGEES.has(n.type) ? [n] : rangeesDe(n.props.children)
  );
}


/** Tableau : chaque colonne prend la largeur de son plus long texte, comme dans un navigateur. */
export function Table({ children, ...p }: PropsBalise) {
  const largeurs: number[] = [];
  for (const rangee of rangeesDe(children)) {
    aplatir(rangee.props.children).forEach((c, i) => {
      if (!isValidElement<PropsBalise>(c)) return;
      const mots = texteDe(c.props.children);
      const long = /whitespace-nowrap|text-right|font-mono/.test(c.props.className ?? '') ? mots.length : Math.min(mots.length, 26);
      largeurs[i] = Math.max(largeurs[i] ?? 0, long * 7.6 + 26);
    });
  }
  return <Bloc {...p}>{poserLargeurs(children, largeurs)}</Bloc>;
}

function poserLargeurs(children: ReactNode, largeurs: number[]): ReactNode {
  return aplatir(children).map((n, i) => {
    if (!isValidElement<PropsRangee>(n)) return null;
    const key = n.key ?? i;
    return RANGEES.has(n.type)
      ? cloneElement(n, { key, __largeurs: largeurs })
      : cloneElement(n, { key }, poserLargeurs(n.props.children, largeurs));
  });
}

export const Thead = balise();
export const Tbody = balise();
export function Tr({ __largeurs = [], children, className, ...p }: PropsRangee) {
  return (
    <Bloc {...p} className={`flex ${className ?? ''}`}>
      {aplatir(children).map((c, i) =>
        isValidElement<PropsCase>(c) ? cloneElement(c, { key: c.key ?? i, __largeur: __largeurs[i] }) : null
      )}
    </Bloc>
  );
}
RANGEES.add(Tr);

function Case({ __largeur = 80, entete, ...p }: PropsCase & { entete?: boolean }) {
  return (
    <View style={{ flexGrow: __largeur, flexShrink: 0, flexBasis: __largeur, justifyContent: 'center' }}>
      <HeritageCtx.Consumer>
        {(h) => (
          <HeritageCtx.Provider value={{ ...h, parent: 'colonne' }}>
            <Bloc {...p} defauts={entete ? { texte: { graisse: 500 } } : undefined} />
          </HeritageCtx.Provider>
        )}
      </HeritageCtx.Consumer>
    </View>
  );
}
export const Th = (p: PropsCase) => <Case {...p} entete />;
export const Td = (p: PropsCase) => <Case {...p} />;
