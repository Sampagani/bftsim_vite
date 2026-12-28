import { Button, Div, H2, P, Span } from '../ui/balises';
import { X, AlertOctagon, Check } from '../ui/icones';
import {
  AMMONIA_PROTOCOL_STEPS,
  calculateToxicNH3,
  formatFrNumber,
} from '../data/biofloc';

interface AmmoniaProtocolModalProps {
  open: boolean;
  onClose: () => void;
  checkedSteps: string[];
  onToggleStep: (stepId: string) => void;
  /** Mesures du jour reçues du serveur ; absentes si non mesurées */
  latestTan?: number | null;
  latestPh?: number | null;
  latestTemp?: number | null;
}

export function AmmoniaProtocolModal({
  open,
  onClose,
  checkedSteps,
  onToggleStep,
  latestTan = null,
  latestPh = null,
  latestTemp = null,
}: AmmoniaProtocolModalProps) {
  if (!open) return null;

  // Sans les trois mesures du jour, pas de calcul de NH₃.
  const nh3 =
    latestTan !== null && latestPh !== null && latestTemp !== null
      ? calculateToxicNH3(latestTan, latestPh, latestTemp)
      : null;
  const ou = (v: number | null, d: number) => (v === null ? '—' : formatFrNumber(v, d));

  return (
    <Div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-abysse/50 backdrop-blur-xs p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nh3-modal-title"
      onClick={onClose}
    >
      <Div
        className="w-full max-w-lg bg-ecume text-abysse rounded-t-[28px] sm:galet-lg shadow-xl border border-sable max-h-[92vh] overflow-y-auto animate-stage-enter"
      >
        <Div className="sm:hidden flex justify-center pt-3">
          <Div className="w-10 h-1 rounded-full bg-galet-border" />
        </Div>

        {/* Urgency Header */}
        <Div className="bg-urgence text-white px-6 py-5 sm:rounded-t-[26px] flex items-start justify-between gap-4">
          <Div className="flex items-start gap-3">
            <AlertOctagon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <Div>
              <P className="font-mono text-[12px] text-white/80">
                Protocole d’urgence
              </P>
              <H2
                id="nh3-modal-title"
                className="font-headline text-[clamp(1.125rem,4.4vw,1.5rem)] leading-tight font-semibold mt-0.5 text-balance"
              >
                Pic d’ammoniac : les étapes à suivre
              </H2>
            </Div>
          </Div>
          <Button
            type="button"
            onClick={onClose}
            aria-label="Fermer le protocole"
            className="min-w-[40px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </Button>
        </Div>

        {/* Content */}
        <Div className="p-6 flex flex-col gap-5">
          {/* Live toxicity readout */}
          <Div className="grid grid-cols-3 gap-3 bg-fond rounded-2xl border border-sable p-4 text-center">
            <Div>
              <Span className="font-mono text-[12px] text-texte-doux block">TAN du jour</Span>
              <Span className="font-headline italic text-xl text-abysse tabular-nums">
                {ou(latestTan, 1)} mg/L
              </Span>
            </Div>
            <Div className="border-x border-sable px-2">
              <Span className="font-mono text-[12px] text-texte-doux block">pH / Temp.</Span>
              <Span className="font-headline italic text-xl text-abysse tabular-nums">
                {ou(latestPh, 1)} · {ou(latestTemp, 0)}°
              </Span>
            </Div>
            <Div>
              <Span className="font-mono text-[12px] text-texte-doux block">NH₃ toxique</Span>
              <Span className="font-headline italic text-xl text-urgence tabular-nums">
                {nh3 ? formatFrNumber(nh3.nh3MgL, 3) : '—'}
              </Span>
            </Div>
          </Div>

          {/* Checklist */}
          <Div className="flex flex-col divide-y divide-sable border border-sable rounded-2xl bg-ecume overflow-hidden">
            {AMMONIA_PROTOCOL_STEPS.map((step, index) => {
              const checked = checkedSteps.includes(step.id);
              return (
                <Button
                  key={step.id}
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  className="w-full text-left flex items-start gap-3.5 p-4 hover:bg-fond transition-colors min-h-[56px]"
                >
                  <Span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 border transition-colors ${
                      checked
                        ? 'bg-lagon border-lagon text-white'
                        : 'bg-fond border-galet-border text-texte-doux'
                    }`}
                  >
                    {checked ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Span className="font-mono text-xs">{index + 1}</Span>
                    )}
                  </Span>
                  <Div className="flex-1 min-w-0">
                    <P
                      className={`text-sm font-semibold ${
                        checked ? 'text-texte-doux line-through' : 'text-abysse'
                      }`}
                    >
                      {step.title}
                    </P>
                    <P className="text-xs text-texte-doux mt-0.5 leading-relaxed">{step.detail}</P>
                  </Div>
                </Button>
              );
            })}
          </Div>

          {/* Actions */}
          <Div className="flex items-center gap-3 pt-1">
            <Button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-full border border-galet-border bg-ecume px-5 py-2 text-sm font-medium text-abysse hover:bg-sable transition-colors whitespace-nowrap"
            >
              Fermer
            </Button>
          </Div>
        </Div>
      </Div>
    </Div>
  );
}
