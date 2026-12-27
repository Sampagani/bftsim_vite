import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { getJourneeStaleLabel } from '../../services/api';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

interface OfflineIndicatorProps {
  pendingSyncCount?: number;
  refusedCount?: number;
  attentionCount?: number;
  offlineDataDate?: string | null;
  journeeDate?: string | null;
  isAuthBlocked?: boolean;
  isSyncing?: boolean;
  onSyncNow?: () => void;
  onOpenQueue?: () => void;
}

export function OfflineIndicator({
  pendingSyncCount = 0,
  refusedCount = 0,
  attentionCount = 0,
  offlineDataDate = null,
  journeeDate = null,
  isAuthBlocked = false,
  isSyncing = false,
  onSyncNow,
  onOpenQueue,
}: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();
  const staleJourneeLabel = getJourneeStaleLabel(journeeDate);

  if (
    isOnline &&
    pendingSyncCount === 0 &&
    refusedCount === 0 &&
    attentionCount === 0 &&
    !isSyncing &&
    !staleJourneeLabel &&
    !isAuthBlocked
  ) {
    return null;
  }

  const hasIssues = refusedCount > 0 || attentionCount > 0 || isAuthBlocked;
  const formattedOfflineDate = offlineDataDate
    ? new Date(offlineDataDate).toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-[72px] lg:bottom-5 left-4 z-50 inline-flex flex-wrap items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium surface-elevated border ${
        hasIssues
          ? 'bg-urgence-soft text-ink border-urgence/50'
          : 'bg-warn-soft text-ink border-warn/50'
      }`}
    >
      {!isOnline ? (
        <>
          <WifiOff className="w-3.5 h-3.5 text-warn shrink-0" aria-hidden="true" />
          <span aria-hidden="true" className="text-[10px] text-warn leading-none">
            ▲
          </span>
          <span>
            Hors ligne
            {isAuthBlocked
              ? '\u00A0: Code refusé'
              : pendingSyncCount > 0
              ? `\u00A0: ${pendingSyncCount}\u00A0${
                  pendingSyncCount > 1 ? 'saisies attendent' : 'saisie attend'
                } le réseau`
              : refusedCount > 0
              ? `\u00A0: ${refusedCount}\u00A0${
                  refusedCount > 1 ? 'saisies refusées' : 'saisie refusée'
                }`
              : formattedOfflineDate
              ? `\u00A0— Données du ${formattedOfflineDate}`
              : ' — données locales actives.'}
            {staleJourneeLabel ? `\u00A0· ${staleJourneeLabel}` : ''}
          </span>
          {!isSyncing && pendingSyncCount > 0 && onSyncNow && (
            <button
              type="button"
              onClick={onSyncNow}
              className="ml-1 font-semibold text-biofloc hover:underline"
            >
              Envoyer maintenant
            </button>
          )}
          {hasIssues && onOpenQueue && (
            <button
              type="button"
              onClick={onOpenQueue}
              className="ml-1 font-semibold text-urgence hover:underline"
            >
              Voir
            </button>
          )}
        </>
      ) : (
        <>
          <RefreshCw
            className={`w-3.5 h-3.5 ${hasIssues ? 'text-urgence' : 'text-biofloc'} shrink-0 ${
              isSyncing ? 'animate-spin' : ''
            }`}
            aria-hidden="true"
          />
          <span>
            {isSyncing
              ? 'Synchronisation avec le serveur…'
              : isAuthBlocked
              ? 'Code refusé'
              : refusedCount > 0
              ? `${refusedCount}\u00A0${
                  refusedCount > 1 ? 'saisies refusées' : 'saisie refusée'
                }`
              : attentionCount > 0
              ? `${attentionCount}\u00A0${
                  attentionCount > 1 ? 'saisies à vérifier' : 'saisie à vérifier'
                }`
              : pendingSyncCount > 0
              ? `${pendingSyncCount}\u00A0${
                  pendingSyncCount > 1 ? 'saisies en attente' : 'saisie en attente'
                }`
              : staleJourneeLabel ?? 'Synchronisé'}
            {!isSyncing &&
            (isAuthBlocked || refusedCount > 0 || attentionCount > 0 || pendingSyncCount > 0) &&
            staleJourneeLabel
              ? `\u00A0· ${staleJourneeLabel}`
              : ''}
            {!isSyncing && formattedOfflineDate && staleJourneeLabel
              ? `\u00A0(Données du ${formattedOfflineDate})`
              : ''}
          </span>
          {!isSyncing && (pendingSyncCount > 0 || isAuthBlocked) && onSyncNow && (
            <button
              type="button"
              onClick={onSyncNow}
              className="ml-1 font-semibold text-biofloc hover:underline"
            >
              Envoyer maintenant
            </button>
          )}
          {hasIssues && onOpenQueue && (
            <button
              type="button"
              onClick={onOpenQueue}
              className="ml-1 font-semibold text-urgence hover:underline"
            >
              Voir
            </button>
          )}
        </>
      )}
    </div>
  );
}
