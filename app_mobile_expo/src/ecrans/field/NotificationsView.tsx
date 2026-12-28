import { Button, Div, Img, P, Span } from '../../ui/balises';
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  ClipboardX,
  Clock,
} from '../../ui/icones';
import { ASSETS } from '../../data/assets';
import type { AppNotification } from '../../data/fieldPages';
import { WavePageHeader } from '../WavePageHeader';

interface NotificationsViewProps {
  notifications: AppNotification[];
  onBack: () => void;
  onOpenNotification: (notif: AppNotification) => void;
  onOpenRappels: () => void;
}

export function NotificationsView({
  notifications,
  onBack,
  onOpenNotification,
  onOpenRappels,
}: NotificationsViewProps) {
  return (
    <Div className="max-w-2xl mx-auto flex flex-col gap-5 animate-stage-enter">
      <WavePageHeader
        title="Notifications"
        imageSrc={ASSETS.hdrNotifications}
        onBack={onBack}
      />

      <Div className="flex flex-col gap-2.5">
        {notifications.length === 0 ? (
          <Div className="galet-lg bg-surface border border-hairline p-8 text-center flex flex-col items-center gap-3">
            <Img
              src={ASSETS.mareeEmptyState}
              alt="Illustration gravure d’un bassin biofloc rond avec tilapia et vague"
              className="w-44 aspect-[3/2] object-cover rounded-2xl border border-hairline bg-fond"
            />
            <P className="font-headline text-lg text-ink">Aucune notification en attente</P>
            <P className="text-sm text-ink-soft max-w-sm leading-relaxed">
              Le serveur ne signale rien pour vos bassins aujourd’hui.
            </P>
          </Div>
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
              <Button
                key={item.id}
                type="button"
                onClick={() => onOpenNotification(item)}
                className={`min-h-[60px] w-full galet-md px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-opacity ${cardClass}`}
              >
                <Div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <Div className="flex flex-col min-w-0">
                    <Span className="font-semibold text-[15px] leading-snug break-words">
                      <Span className="block text-xs font-medium opacity-90">
                        {levelLabel}
                      </Span>
                      {item.title}
                    </Span>
                    <Span
                      className={`font-mono text-xs tabular-nums ${
                        item.level === 'urgence' ? 'text-white/90' : 'text-ink-soft'
                      }`}
                    >
                      {item.meta}
                    </Span>
                  </Div>
                </Div>
                <ChevronRight className="w-5 h-5 shrink-0 opacity-80" aria-hidden="true" />
              </Button>
            );
          })
        )}
      </Div>

      <Div className="pt-2">
        <Button
          type="button"
          onClick={onOpenRappels}
          className="min-h-[48px] w-full rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted text-sm font-semibold transition-colors"
        >
          Régler les rappels
        </Button>
      </Div>
    </Div>
  );
}
