import { useState } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Div, Img, Span } from '../ui/balises';
import { Droplets } from '../ui/icones';

interface SafeImageProps {
  src: ImageSourcePropType;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <Div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-sable via-fond to-stable-container/60 text-abysse/80 p-6 text-center ${className}`}
      >
        <Droplets className="w-8 h-8 text-lagon" />
        <Span className="font-body text-xs font-medium text-texte-doux">{fallbackLabel ?? alt}</Span>
      </Div>
    );
  }

  return <Img src={src} alt={alt} onError={() => setHasError(true)} className={className} />;
}
