import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { SafeImage } from './SafeImage';

interface WavePageHeaderProps {
  title: string;
  subtitle?: string;
  imageSrc: string;
  onBack?: () => void;
  rightSlot?: ReactNode;
}

/**
 * Reusable signature wave photo header.
 * Clips the photograph itself into an organic wave silhouette with zero border,
 * zero background bleed, and full light/dark/sunlight seamlessness.
 */
export function WavePageHeader({ title, subtitle, imageSrc, onBack, rightSlot }: WavePageHeaderProps) {
  return (
    <header className="relative rounded-t-[28px] overflow-hidden text-[#FBF8F0] -mx-0 sm:mx-0">
      <div className="absolute inset-0 bft-wave-clip" aria-hidden="true">
        <SafeImage
          src={imageSrc}
          alt=""
          className="w-full h-full object-cover object-center border-0 outline-none block"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B2B2E]/65 via-[#0B2B2E]/45 to-[#0B2B2E]/75" />
      </div>

      <div className="relative z-10 px-6 sm:px-8 pt-9 sm:pt-11 pb-14 sm:pb-16 flex items-center justify-between gap-4">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Retour"
            className="w-11 h-11 rounded-full bg-[#FBF8F0] text-[#0B2B2E] hover:bg-[#ECE6D8] flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-0" aria-hidden="true" />
        )}

        <div className={`flex flex-col flex-1 min-w-0 ${onBack ? 'items-center text-center' : 'items-start'}`}>
          <h1 className="font-headline font-semibold text-[clamp(1.375rem,4.8vw,2.125rem)] leading-tight text-[#FBF8F0] text-balance">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[clamp(0.75rem,2.6vw,0.875rem)] text-[#FBF8F0]/85 mt-0.5 leading-snug">
              {subtitle}
            </p>
          )}
        </div>

        {rightSlot ? (
          <div className="shrink-0">{rightSlot}</div>
        ) : (
          <span className="w-11 h-11 shrink-0" aria-hidden="true" />
        )}
      </div>
    </header>
  );
}
