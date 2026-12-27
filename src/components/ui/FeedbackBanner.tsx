import { useEffect, useRef } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { MESSAGES } from '../../data/messages';

export type FeedbackTone = 'success' | 'info' | 'vigilance' | 'error';

export interface FeedbackMessage {
  id: number;
  tone: FeedbackTone;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface FeedbackBannerProps {
  message: FeedbackMessage | null;
  onDismiss: () => void;
}

const TONE_STYLES: Record<
  FeedbackTone,
  {
    container: string;
    label: string;
    iconColor: string;
    Icon: typeof Info;
    role: 'status' | 'alert';
    live: 'polite' | 'assertive';
  }
> = {
  success: {
    container: 'bg-biofloc-soft border-biofloc text-ink',
    label: MESSAGES.levelLabels.success,
    iconColor: 'text-biofloc',
    Icon: CheckCircle2,
    role: 'status',
    live: 'polite',
  },
  info: {
    container: 'bg-surface border-hairline-strong text-ink',
    label: MESSAGES.levelLabels.stable,
    iconColor: 'text-biofloc',
    Icon: Info,
    role: 'status',
    live: 'polite',
  },
  vigilance: {
    container: 'bg-warn-soft border-warn text-ink',
    label: MESSAGES.levelLabels.vigilance,
    iconColor: 'text-warn',
    Icon: AlertTriangle,
    role: 'status',
    live: 'polite',
  },
  error: {
    container: 'bg-danger text-white border-danger',
    label: MESSAGES.levelLabels.error,
    iconColor: 'text-white',
    Icon: AlertOctagon,
    role: 'alert',
    live: 'assertive',
  },
};

/**
 * Accessible floating feedback banner announced via aria-live.
 * Never relies on color alone (always shows icon + explicit French level label).
 */
export function FeedbackBanner({ message, onDismiss }: FeedbackBannerProps) {
  useEffect(() => {
    if (!message || message.tone === 'error') return;
    const duration = message.actionLabel ? 6500 : 4200;
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) {
    return <div className="sr-only" aria-live="polite" />;
  }

  const style = TONE_STYLES[message.tone];
  const { Icon } = style;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:max-w-md pointer-events-none"
      role={style.role}
      aria-live={style.live}
      aria-atomic="true"
    >
      <div
        className={`pointer-events-auto galet-md border px-4 py-3 flex items-start gap-3 surface-elevated animate-stage-enter ${style.container}`}
      >
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${style.iconColor}`} aria-hidden="true" />
        <div className="flex-1 min-w-0 text-sm leading-snug">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wide opacity-80 block">
            {style.label}
          </span>
          <p className="mt-0.5">{message.text}</p>
          {message.actionLabel && message.onAction && (
            <button
              type="button"
              onClick={() => {
                message.onAction?.();
                onDismiss();
              }}
              className={`mt-1.5 text-xs font-semibold underline underline-offset-2 ${
                message.tone === 'error' ? 'text-white' : 'text-biofloc'
              }`}
            >
              {message.actionLabel}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer le message"
          className={`p-1 rounded-full shrink-0 transition-opacity hover:opacity-75 ${
            message.tone === 'error' ? 'text-white' : 'text-ink-soft'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Accessible confirmation dialog required before irreversible actions.
 * Focuses the safe Cancel button by default and supports Escape to close.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Annuler',
  destructive = false,
  secondaryActionLabel,
  onSecondaryAction,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B2B2E]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bft-confirm-title"
      aria-describedby="bft-confirm-desc"
    >
      <div
        className="w-full max-w-md galet-lg bg-surface text-ink border border-hairline p-6 flex flex-col gap-4 surface-elevated animate-stage-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            {destructive && (
              <AlertTriangle
                className="w-5 h-5 text-danger shrink-0 mt-1"
                aria-hidden="true"
              />
            )}
            <h2
              id="bft-confirm-title"
              className="font-headline font-semibold text-xl text-ink leading-snug text-balance"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fermer"
            className="w-9 h-9 rounded-full border border-hairline-strong flex items-center justify-center hover:bg-surface-muted shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p id="bft-confirm-desc" className="text-sm text-ink-soft leading-relaxed">
          {description}
        </p>

        {secondaryActionLabel && onSecondaryAction && (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="self-start text-xs font-semibold text-biofloc hover:underline underline-offset-2"
          >
            {secondaryActionLabel}
          </button>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-full border border-hairline-strong bg-canvas hover:bg-surface-muted text-ink text-sm font-medium transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] rounded-full text-sm font-semibold transition-opacity hover:opacity-90 ${
              destructive ? 'bg-danger text-white' : 'bg-ink text-canvas'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
