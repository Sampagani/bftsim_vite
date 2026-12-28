import { Interrupteur } from '../../ui/controles';
import { Div, P, Section, Span } from '../../ui/balises';
import {
  Droplets,
  FlaskConical,
  Moon,
  SunMoon,
  Utensils,
  Waves,
} from '../../ui/icones';
import { ASSETS } from '../../data/assets';
import { DEFAULT_REMINDERS, type ReminderIconKey, type RemindersState } from '../../data/research';
import { WavePageHeader } from '../WavePageHeader';

interface RappelsViewProps {
  reminders: RemindersState;
  /** Heures de repas du plan, une ligne par horaire différent (vide sans plan lu). */
  heuresRepas: string[];
  onToggleItem: (id: string) => void;
  onToggleQuietNight: () => void;
  onBack?: () => void;
}

function renderReminderIcon(icon: ReminderIconKey) {
  const cls = 'w-[18px] h-[18px]';
  switch (icon) {
    case 'meal':
      return <Utensils className={cls} aria-hidden="true" />;
    case 'water':
      return <Droplets className={cls} aria-hidden="true" />;
    case 'science':
      return <FlaskConical className={cls} aria-hidden="true" />;
    case 'night':
      return <SunMoon className={cls} aria-hidden="true" />;
    case 'waves':
      return <Waves className={cls} aria-hidden="true" />;
  }
}

export function RappelsView({
  reminders,
  heuresRepas,
  onToggleItem,
  onToggleQuietNight,
  onBack,
}: RappelsViewProps) {
  // Les heures viennent du plan ou de la liste actuelle, jamais de la copie gardée sur le téléphone.
  const horaire = (id: string, garde: string) => {
    const defaut = DEFAULT_REMINDERS.items.find((i) => i.id === id)?.schedule ?? garde;
    if (id !== 'rem-repas' || heuresRepas.length === 0) return defaut;
    return heuresRepas.length === 1 ? heuresRepas[0] : 'Selon le bassin : voir « Ma journée »';
  };
  const activeCount = reminders.items.filter((i) => i.enabled).length;

  return (
    <Div className="flex flex-col gap-6 max-w-2xl mx-auto w-full animate-stage-enter">
      <WavePageHeader
        title="Rappels"
        imageSrc={ASSETS.hdrRappels}
        onBack={onBack}
      />

      <P role="note" className="rounded-2xl border border-warn bg-warn-soft p-4 text-sm text-ink">
        Ces rappels ne sonnent pas encore : l’application n’envoie aucune notification. Vos choix sont
        gardés sur ce téléphone. Les heures à suivre sont celles de « Ma journée ».
      </P>

      {/* Quels rappels */}
      <Section className="flex flex-col gap-2">
        <Div className="flex items-center justify-between px-1">
          <Span className="font-mono text-[12px] text-ink-faint">
            Quels rappels
          </Span>
          <Span className="font-mono text-[12px] text-ink-soft tabular-nums">
            {activeCount}/{reminders.items.length} actifs
          </Span>
        </Div>

        <Div className="galet-lg bg-surface border border-hairline surface-elevated flex flex-col divide-y divide-hairline overflow-hidden">
          {reminders.items.map((item) => (
            <Div
              key={item.id}
              className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4 hover:bg-surface-muted/40 transition-colors"
            >
              <Div className="flex items-center gap-3.5 min-w-0">
                <Span className="w-10 h-10 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center shrink-0">
                  {renderReminderIcon(item.icon)}
                </Span>
                <Div className="flex flex-col min-w-0">
                  <Span className="font-medium text-[15px] text-ink truncate">
                    {item.title}
                  </Span>
                  <Span className="font-mono text-[12px] text-ink-faint tabular-nums">
                    {horaire(item.id, item.schedule)}
                  </Span>
                </Div>
              </Div>

              <ToggleSwitch
                checked={item.enabled}
                label={item.title}
                onToggle={() => onToggleItem(item.id)}
              />
            </Div>
          ))}
        </Div>
      </Section>

      {/* Nuit silencieuse */}
      <Section className="flex flex-col gap-2">
        <Span className="font-mono text-[12px] text-ink-faint px-1">
          Nuit silencieuse
        </Span>

        <Div className="galet-lg bg-surface border border-hairline surface-elevated min-h-[68px] px-4 py-3 flex items-center justify-between gap-4">
          <Div className="flex items-center gap-3.5 min-w-0">
            <Span className="w-10 h-10 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center shrink-0">
              <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
            </Span>
            <Div className="flex flex-col min-w-0">
              <Span className="font-medium text-[15px] text-ink">
                Pas de rappel la nuit
              </Span>
              <Span className="font-mono text-[12px] text-ink-faint tabular-nums">
                {DEFAULT_REMINDERS.quietNightRange}
              </Span>
            </Div>
          </Div>

          <ToggleSwitch
            checked={reminders.quietNightEnabled}
            label="Pas de rappel la nuit"
            onToggle={onToggleQuietNight}
          />
        </Div>
      </Section>
    </Div>
  );
}

function ToggleSwitch({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return <Interrupteur checked={checked} label={label} onToggle={onToggle} />;
}
