import {
  AlertTriangle,
  Bell,
  ChevronRight,
  ClipboardX,
  Clock,
} from 'lucide-react';
import { ASSETS } from '../../data/assets';
import type { AppNotification } from '../../data/fieldPages';
import { WavePageHeader } from '../WavePageHeader';

interface NotificationsViewProps {
  notifications: AppNotification[];
  onBack: () => void;
  onOpenNotification: (notif: AppNotification) => void;
  onOpenRappels: () => void;
  onMarkAllRead: () => void;
}

export function NotificationsView({
  notifications,
  onBack,
  onOpenNotification,
  onOpenRappels,
  onMarkAllRead,
}: NotificationsViewProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-5 animate-stage-enter">
      <WavePageHeader
        title="Notifications"
        imageSrc={ASSETS.hdrNotifications}
        onBack={onBack}
      />

      {unreadCount > 0 && (
        <div className="flex items-center justify-between px-1 text-xs text-ink-soft">
          <span>
            {unreadCount} non {unreadCount > 1 ? 'lues' : 'lue'}
          </span>
          <button
            type="button"
            onClick={onMarkAllRead}
            className="font-medium text-biofloc hover:underline"
          >
            Tout marquer comme lu
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        {notifications.length === 0 ? (
          <div className="galet-lg bg-surface border border-hairline p-8 text-center flex flex-col items-center gap-3">
            <img
              src={ASSETS.mareeEmptyState}
              alt="Illustration gravure d’un bassin biofloc rond avec tilapia et vague"
              referrerPolicy="no-referrer"
              className="w-44 aspect-[3/2] object-cover rounded-2xl border border-hairline bg-fond"
            />
            <p className="font-headline text-lg text-ink">Aucune notification en attente</p>
            <p className="text-sm text-ink-soft max-w-sm leading-relaxed">
              Tout est calme sur vos bassins suivis. Réglez vos rappels si vous souhaitez recevoir des alertes préventives.
            </p>
          </div>
        ) : (
          notifications.map((item) => {
            const Icon =
              item.icon === 'warning'
                ? AlertTriangle
                : item.icon === 'late'
                ? ClipboardX
                : item.icon === 'calc'
                ? Bell
                : Clock;

            const levelLabel =
              item.level === 'urgence'
                ? 'Urgence'
                : item.level === 'vigilance'
                ? 'Vigilance'
                : 'Info';

            const cardClass =
              item.level === 'urgence'
                ? 'bg-danger text-white hover:opacity-95'
                : item.level === 'vigilance'
                ? 'bg-warn-soft text-ink border border-warn hover:opacity-95'
                : 'bg-biofloc-soft text-ink hover:opacity-95';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenNotification(item)}
                className={`min-h-[60px] w-full galet-md px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-opacity ${cardClass}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold text-[15px] leading-snug break-words">
                      <span className="font-mono text-[10px] uppercase tracking-wide opacity-85 mr-2">
                        {levelLabel}
                      </span>
                      {item.title}
                    </span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        item.level === 'urgence' ? 'text-white/90' : 'text-ink-soft'
                      }`}
                    >
                      {item.meta}
                      {!item.read ? ' · non lue' : ''}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 shrink-0 opacity-80" aria-hidden="true" />
              </button>
            );
          })
        )}
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={onOpenRappels}
          className="min-h-[48px] w-full rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted text-sm font-semibold transition-colors"
        >
          Régler les rappels
        </button>
      </div>
    </div>
  );
}
