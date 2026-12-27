import { ASSETS } from '../data/assets';
import { SafeImage } from './SafeImage';

interface BrandMarkProps {
  showLogo?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandMark({ showLogo = true, size = 'lg', className = '' }: BrandMarkProps) {
  const logoSize =
    size === 'sm' ? 'w-10 h-10' : size === 'md' ? 'w-16 h-16' : 'w-28 h-28 sm:w-32 sm:h-32';
  const textSize =
    size === 'sm' ? 'text-xl' : size === 'md' ? 'text-2xl' : 'text-[32px] leading-[38px] tracking-[-0.25px]';

  return (
    <div className={`inline-flex flex-col items-center text-center gap-1.5 ${className}`}>
      {showLogo && (
        <div
          className={`${logoSize} rounded-full overflow-hidden bg-ecume ring-1 ring-sable shrink-0`}
        >
          <SafeImage
            src={ASSETS.logo}
            alt="Logo BFTSim"
            className="w-full h-full object-cover"
            fallbackLabel="BFTSim"
          />
        </div>
      )}
      <span className={`font-display italic font-semibold whitespace-nowrap ${textSize}`}>
        <span className="text-abysse">BFT</span>
        <span className="text-algue">Sim</span>
      </span>
    </div>
  );
}

export function BrandWordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-display italic font-semibold whitespace-nowrap shrink-0 ${className}`}>
      <span className="text-abysse">BFT</span>
      <span className="text-algue">Sim</span>
    </span>
  );
}
