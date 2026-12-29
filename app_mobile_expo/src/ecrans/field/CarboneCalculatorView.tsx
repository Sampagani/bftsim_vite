import { Button, Div, Label, P, Section, Span, Strong } from '../../ui/balises';
import { Input } from '../../ui/controles';
import { useState } from 'react';
import { Check, Info, RotateCcw, Trash2 } from '../../ui/icones';
import { ASSETS } from '../../data/assets';
import { formatFrNumber } from '../../data/biofloc';
import {
  CARBON_DO_MESSAGES,
  CARBON_SOURCES,
  calculateCarbonAddition,
  type CarbonSourceKey,
} from '../../data/fieldPages';
import { MESSAGES } from '../../data/messages';
import { WavePageHeader } from '../WavePageHeader';

interface CarboneCalculatorViewProps {
  onBack: () => void;
}

const SOURCE_ORDER: CarbonSourceKey[] = ['melasse', 'farine_ble', 'son_ble', 'son_riz'];

export function CarboneCalculatorView({ onBack }: CarboneCalculatorViewProps) {
  const [source, setSource] = useState<CarbonSourceKey>('melasse');
  const [feedInput, setFeedInput] = useState('6');
  const [proteinInput, setProteinInput] = useState('30');
  const [o2Input, setO2Input] = useState('4,5');
  const [prevValues, setPrevValues] = useState<{ feed: string; protein: string; o2: string } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const parseFr = (raw: string): number | null => {
    const trimmed = raw.trim().replace(/\s+/g, '').replace(',', '.');
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  };

  const feedKg = parseFr(feedInput) ?? 0;
  const proteinPct = parseFr(proteinInput) ?? 0;
  const o2Val = parseFr(o2Input);

  const result = calculateCarbonAddition(feedKg, proteinPct, source, o2Val);

  const handleReset = () => {
    if (!feedInput && !proteinInput && !o2Input) return;
    setPrevValues({ feed: feedInput, protein: proteinInput, o2: o2Input });
    setFeedInput('');
    setProteinInput('');
    setO2Input('');
    setStatusMessage(MESSAGES.success.carbonCleared);
  };

  const handleUndoReset = () => {
    if (!prevValues) return;
    setFeedInput(prevValues.feed);
    setProteinInput(prevValues.protein);
    setO2Input(prevValues.o2);
    setPrevValues(null);
    setStatusMessage(MESSAGES.success.carbonRestored);
  };

  return (
    <Div className="max-w-2xl mx-auto flex flex-col gap-5 animate-stage-enter">
      <WavePageHeader
        title="Carbone"
        imageSrc={ASSETS.hdrCarbone}
        onBack={onBack}
      />

      <P role="note" className="text-sm text-ink-soft">
        <Strong className="font-semibold text-ink">Même calcul que BFTSim.</Strong> Les valeurs
        affichées au départ sont des exemples : remplacez-les par les vôtres.
      </P>

      {/* 4 sources de carbone */}
      <Div className="grid grid-cols-2 gap-2.5">
        {SOURCE_ORDER.map((key) => {
          const meta = CARBON_SOURCES[key];
          const active = source === key;
          return (
            <Button
              key={key}
              type="button"
              onClick={() => setSource(key)}
              aria-pressed={active}
              className={`min-h-[48px] rounded-full px-4 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-accent text-white font-semibold'
                  : `border ${meta.borderClass} bg-surface text-ink hover:bg-surface-muted`
              }`}
            >
              {active && <Check className="w-4 h-4 shrink-0" />}
              <Span>{meta.label}</Span>
            </Button>
          );
        })}
      </Div>

      {/* Fenêtre de résultat */}
      <Section className="galet-lg bg-[#0B2B2E] dark:bg-surface dark:border dark:border-hairline text-[#FBF8F0] p-6 sm:p-7 flex flex-col gap-1.5 surface-elevated">
        <Div className="flex items-baseline gap-2">
          <Span className="font-mono text-[42px] leading-none font-semibold tabular-nums">
            {formatFrNumber(result.amountKg, 2)}
          </Span>
          <Span className="font-mono text-lg text-[#D8C79A]">kg</Span>
        </Div>
        <P className="text-sm text-[#FBF8F0]/90">
          {result.sourceLabel}, {result.timing}.
        </P>
        {result.doState !== 'complet' && (
          <P role="status" className="text-sm text-[#F3E1B3] mt-1">
            {CARBON_DO_MESSAGES[result.doState]}
          </P>
        )}
      </Section>

      {/* Champs */}
      <Div className="galet-lg bg-surface surface-elevated p-5 sm:p-6 flex flex-col gap-4">
        <Div className="flex flex-col gap-1.5">
          <Label htmlFor="carb-aliment" className="text-sm font-medium text-ink">
            Aliment donné aujourd’hui
          </Label>
          <Div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:ring-2 focus-within:ring-biofloc">
            <Input
              id="carb-aliment"
              type="text"
              inputMode="decimal"
              value={feedInput}
              onChange={(e) => setFeedInput(e.target.value)}
              placeholder="0"
              className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
            />
            <Span className="text-xs text-ink-soft shrink-0">kg</Span>
          </Div>
        </Div>

        <Div className="flex flex-col gap-1.5">
          <Label htmlFor="carb-proteine" className="text-sm font-medium text-ink">
            Protéine de l’aliment
          </Label>
          <Div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:ring-2 focus-within:ring-biofloc">
            <Input
              id="carb-proteine"
              type="text"
              inputMode="decimal"
              value={proteinInput}
              onChange={(e) => setProteinInput(e.target.value)}
              placeholder="30"
              className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
            />
            <Span className="text-xs text-ink-soft shrink-0">%</Span>
          </Div>
        </Div>

        <Div className="flex flex-col gap-1.5">
          <Label htmlFor="carb-o2" className="text-sm font-medium text-ink">
            O₂ mesuré
          </Label>
          <Div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:ring-2 focus-within:ring-biofloc">
            <Input
              id="carb-o2"
              type="text"
              inputMode="decimal"
              value={o2Input}
              onChange={(e) => setO2Input(e.target.value)}
              placeholder="À mesurer"
              className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
            />
            <Span className="text-xs text-ink-soft shrink-0">mg/L</Span>
          </Div>
        </Div>
      </Div>

      {/* Reset feedback & undo strip */}
      {statusMessage && (
        <Div
          role="status"
          aria-live="polite"
          className="galet-md bg-surface border border-hairline-strong px-4 py-3 flex items-center justify-between gap-3 text-xs text-ink"
        >
          <Span className="inline-flex items-center gap-2 min-w-0">
            <Info className="w-4 h-4 text-biofloc shrink-0" aria-hidden="true" />
            <Span className="leading-snug">{statusMessage}</Span>
          </Span>
          {prevValues && (
            <Button
              type="button"
              onClick={handleUndoReset}
              className="inline-flex items-center gap-1 font-semibold text-biofloc hover:underline shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <Span>Rétablir</Span>
            </Button>
          )}
        </Div>
      )}

      {/* Reset button */}
      <Button
        type="button"
        onClick={handleReset}
        className="min-h-[48px] w-full rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted px-6 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
      >
        <Trash2 className="w-4 h-4" aria-hidden="true" />
        <Span>Effacer les valeurs</Span>
      </Button>
    </Div>
  );
}
