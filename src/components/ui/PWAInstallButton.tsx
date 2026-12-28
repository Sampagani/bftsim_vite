import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'sheet';
  onInstalled?: () => void;
}

export function PWAInstallButton({ variant = 'sidebar', onInstalled }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  const buttonClass =
    variant === 'sheet'
      ? 'min-h-[44px] w-full rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap'
      : 'w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-accent bg-accent-soft/70 hover:bg-accent-soft transition-colors whitespace-nowrap';

  const handleInstallClick = async () => {
    const accepted = await install();
    if (accepted) onInstalled?.();
  };

  if (isInstallable) {
    return (
      <button type="button" onClick={handleInstallClick} className={buttonClass}>
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Installer l’application</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={buttonClass}
        >
          <Share className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Installer sur iPhone / iPad</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 bg-[#0B2B2E]/55 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm galet-lg bg-surface text-ink border border-hairline surface-elevated p-6 flex flex-col gap-4 animate-stage-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 id="ios-install-title" className="font-headline font-semibold text-xl text-ink">
                  Installer BFTSim sur iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer les instructions"
                  className="w-11 h-11 rounded-full bg-canvas hover:bg-surface-muted flex items-center justify-center shrink-0 text-ink-soft hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-ink-soft leading-relaxed list-decimal list-inside flex flex-col gap-2">
                <li>
                  Touchez le bouton <strong className="text-ink">Partager</strong> dans la barre de Safari.
                </li>
                <li>
                  Faites défiler vers le bas puis choisissez{' '}
                  <strong className="text-ink">Sur l’écran d’accueil</strong>.
                </li>
                <li>
                  Validez avec <strong className="text-ink">Ajouter</strong> pour utiliser BFTSim hors-ligne.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[44px] w-full rounded-full bg-ink text-canvas text-sm font-semibold transition-opacity hover:opacity-90"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
