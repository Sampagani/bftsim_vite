/** Éléments de dessin (courbes, logos) : mêmes noms que sur le site, couleurs Marée résolues. */
import type { ReactNode } from 'react';
import SvgNatif, {
  Circle as CercleN, ClipPath as DecoupeN, Defs as DefsN, G as GroupeN, Line as LigneN, Path as CheminN, Polygon as PolygoneN, Rect as RectN, Text as TexteN,
} from 'react-native-svg';
import { useContexteStyle } from './contexte';
import { resoudre } from './styles';
import { resoudreCouleur, useMode } from './theme';

type Valeur = string | number;
interface Trait {
  fill?: string; stroke?: string; strokeWidth?: Valeur; strokeDasharray?: string; opacity?: Valeur;
  strokeLinecap?: 'round' | 'butt' | 'square'; strokeLinejoin?: 'round' | 'miter' | 'bevel'; className?: string;
}

function useTrait<T extends Trait>({ className: _c, fill, stroke, ...p }: T) {
  const mode = useMode();
  return {
    ...p,
    ...(fill !== undefined ? { fill: fill === 'none' ? 'none' : resoudreCouleur(fill, mode) } : null),
    ...(stroke !== undefined ? { stroke: resoudreCouleur(stroke, mode) } : null),
  };
}

export function SvgBloc({ className, children, width, height, viewBox, ...p }: { className?: string; children: ReactNode; width?: Valeur; height?: Valeur; viewBox?: string; 'aria-label'?: string; 'aria-hidden'?: unknown; role?: string }) {
  const r = resoudre(className, useContexteStyle());
  return (
    <SvgNatif
      width={width ?? (r.boite.width as Valeur | undefined)} height={height ?? (r.boite.height as Valeur | undefined)} viewBox={viewBox}
      accessibilityLabel={p['aria-label']} accessible={Boolean(p['aria-label'])} style={{ flexShrink: 0 }}
    >
      {children}
    </SvgNatif>
  );
}
export const G = ({ children, clipPath }: { children: ReactNode; clipPath?: string }) => <GroupeN clipPath={clipPath}>{children}</GroupeN>;
export const Defs = ({ children }: { children: ReactNode }) => <DefsN>{children}</DefsN>;
export const ClipPath = ({ id, children }: { id: string; children: ReactNode }) => <DecoupeN id={id}>{children}</DecoupeN>;
export const Line = (p: Trait & { x1: Valeur; y1: Valeur; x2: Valeur; y2: Valeur }) => <LigneN {...useTrait(p)} />;
export const Path = (p: Trait & { d: string }) => <CheminN {...useTrait(p)} />;
export const Polygon = (p: Trait & { points: string }) => <PolygoneN {...useTrait(p)} />;
export const Circle = (p: Trait & { cx: Valeur; cy: Valeur; r: Valeur }) => <CercleN {...useTrait(p)} />;
export const Rect = (p: Trait & { x: Valeur; y: Valeur; width: Valeur; height: Valeur; rx?: Valeur }) => <RectN {...useTrait(p)} />;
export function TexteSvg({ children, ...p }: Trait & { x: Valeur; y: Valeur; textAnchor?: 'start' | 'middle' | 'end'; children: ReactNode }) {
  const contenu = Array.isArray(children) ? children.join('') : children;
  return <TexteN {...useTrait(p)} fontFamily={p.className?.includes('font-medium') ? 'DMMono_500Medium' : 'DMMono_400Regular'} fontSize={12}>{contenu}</TexteN>;
}
