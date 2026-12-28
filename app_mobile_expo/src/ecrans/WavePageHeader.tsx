import { useState, type ReactNode } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import Svg, { ClipPath, Defs, G, Image as ImageSvg, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Button, Div, H1, P, Span } from '../ui/balises';
import { ChevronLeft } from '../ui/icones';

interface WavePageHeaderProps {
  title: string;
  subtitle?: string;
  imageSrc: ImageSourcePropType;
  onBack?: () => void;
  rightSlot?: ReactNode;
}

/** Vague du site, en proportions de l'en-tête (0 à 1), avec les coins hauts arrondis à 28. */
function trace(l: number, h: number): string {
  const x = (v: number) => (v * l).toFixed(1);
  const y = (v: number) => (v * h).toFixed(1);
  return [
    `M 0 28 A 28 28 0 0 1 28 0 L ${l - 28} 0 A 28 28 0 0 1 ${l} 28 L ${l} ${y(0.84)}`,
    `C ${x(0.8)} ${y(0.62)} ${x(0.6)} ${y(1.08)} ${x(0.36)} ${y(0.86)}`,
    `C ${x(0.18)} ${y(0.68)} ${x(0.08)} ${y(0.96)} 0 ${y(0.88)} Z`,
  ].join(' ');
}

/** En-tête signature : la photo elle-même est découpée en vague, sans bord ni fond. */
export function WavePageHeader({ title, subtitle, imageSrc, onBack, rightSlot }: WavePageHeaderProps) {
  const [taille, setTaille] = useState({ l: 0, h: 0 });
  const { l, h } = taille;

  return (
    <View
      style={{ alignSelf: 'stretch' }}
      onLayout={({ nativeEvent: { layout } }) => setTaille({ l: Math.round(layout.width), h: Math.round(layout.height) })}
    >
      {l > 0 && h > 0 && (
        <Svg width={l} height={h} style={{ position: 'absolute', top: 0, left: 0 }} aria-hidden>
          <Defs>
            <ClipPath id="vague"><Path d={trace(l, h)} /></ClipPath>
            <LinearGradient id="voile" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#0B2B2E" stopOpacity={0.75} />
              <Stop offset="0.5" stopColor="#0B2B2E" stopOpacity={0.65} />
              <Stop offset="1" stopColor="#0B2B2E" stopOpacity={0.8} />
            </LinearGradient>
          </Defs>
          <G clipPath="url(#vague)">
            <ImageSvg href={imageSrc as Parameters<typeof Image.resolveAssetSource>[0]} width={l} height={h} preserveAspectRatio="xMidYMid slice" />
            <Rect width={l} height={h} fill="url(#voile)" />
          </G>
        </Svg>
      )}

      <Div className="px-6 sm:px-8 pt-9 sm:pt-11 pb-14 sm:pb-16 flex items-center justify-between gap-4 text-[#FBF8F0]">
        {onBack ? (
          <Button
            onClick={onBack}
            aria-label="Retour"
            className="w-11 h-11 rounded-full bg-[#FBF8F0] text-[#0B2B2E] hover:bg-[#ECE6D8] flex items-center justify-center shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
        ) : (
          <Div className="w-0" />
        )}

        <Div className={`flex flex-col flex-1 min-w-0 ${onBack ? 'items-center text-center' : 'items-start'}`}>
          <H1 className="font-headline font-semibold text-[clamp(1.375rem,4.8vw,2.125rem)] leading-tight text-[#FBF8F0] text-balance">
            {title}
          </H1>
          {subtitle && (
            <P className="text-sm sm:text-base font-medium text-[#FBF8F0] mt-1 leading-snug">{subtitle}</P>
          )}
        </Div>

        {rightSlot ? <Div className="shrink-0">{rightSlot}</Div> : <Span className="w-11 h-11 shrink-0" />}
      </Div>
    </View>
  );
}
