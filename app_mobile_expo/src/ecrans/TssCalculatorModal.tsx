import { Button, Div, H2, Label, P, Span } from '../ui/balises';
import { Input } from '../ui/controles';
import { ClipPath, Defs, G, Line, Path, Rect, SvgBloc } from '../ui/svg';
import { useState } from 'react';
import { X, Calculator, Check, RotateCcw } from '../ui/icones';
import {
  calculateTSS,
  formatFrNumber,
  type TssCalculationRecord,
} from '../data/biofloc';
import { StatusLabel } from './StatusLabel';

interface TssCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  onSaveRecord?: (record: TssCalculationRecord) => void;
}

export function TssCalculatorModal({ open, onClose, onSaveRecord }: TssCalculatorModalProps) {
  const [p1Mg, setP1Mg] = useState(142.0);
  const [p2Mg, setP2Mg] = useState(178.5);
  const [volumeL, setVolumeL] = useState(0.1);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!open) return null;

  const result = calculateTSS(p1Mg, p2Mg, volumeL);
  const flocHeightPct = Math.min(88, Math.max(8, (result.tssMgL / 800) * 100));

  const handleSave = () => {
    if (!onSaveRecord) return;
    const now = new Date();
    const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    onSaveRecord({
      id: `tss-${Date.now()}`,
      createdAt: `Aujourd’hui · ${time}`,
      p1Mg,
      p2Mg,
      volumeL,
      tssMgL: result.tssMgL,
      status: result.status,
      label: result.label,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleReset = () => {
    setP1Mg(142.0);
    setP2Mg(178.5);
    setVolumeL(0.1);
  };

  return (
    <Div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-abysse/50 backdrop-blur-xs p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tss-modal-title"
      onClick={onClose}
    >
      <Div
        className="w-full max-w-xl bg-ecume text-abysse rounded-t-[28px] sm:galet-lg shadow-xl border border-sable max-h-[92vh] overflow-y-auto animate-stage-enter"
      >
        {/* Drag handle on mobile */}
        <Div className="sm:hidden flex justify-center pt-3">
          <Div className="w-10 h-1 rounded-full bg-galet-border" />
        </Div>

        {/* Header */}
        <Div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-sable">
          <Div className="min-w-0 flex-1">
            <P className="font-mono text-[12px] sm:text-xs text-texte-doux">Laboratoire pratique</P>
            <H2
              id="tss-modal-title"
              className="font-headline text-[clamp(1.15rem,4.5vw,1.5rem)] leading-tight font-semibold text-abysse mt-0.5 text-balance"
            >
              Calculateur TSS
            </H2>
            <P className="text-xs sm:text-sm text-texte-doux mt-0.5">
              Matières en suspension
            </P>
          </Div>
          <Button
            type="button"
            onClick={onClose}
            aria-label="Fermer le calculateur"
            className="min-w-[42px] min-h-[44px] inline-flex items-center justify-center rounded-full border border-galet-border bg-fond text-abysse hover:bg-sable transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </Button>
        </Div>

        {/* Body */}
        <Div className="p-5 sm:p-6 flex flex-col gap-5 sm:gap-6">
          {/* Formula Banner */}
          <Div className="galet-md bg-abysse text-ecume px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <Div className="min-w-0">
              <Span className="font-mono text-[12px] text-floc">
                Formule TSS
              </Span>
              <P className="font-headline italic text-[clamp(1.1rem,4.2vw,1.5rem)] text-ecume mt-0.5 whitespace-nowrap">
                TSS = (P₂ − P₁) / V
              </P>
            </Div>
            <Div className="sm:text-right">
              <Span className="font-mono text-[12px] text-ecume/75 block">Résultat</Span>
              <Span className="font-headline italic text-[clamp(1.35rem,5vw,1.875rem)] text-floc tabular-nums whitespace-nowrap">
                {formatFrNumber(result.tssMgL)} <Span className="font-mono text-sm not-italic">mg/L</Span>
              </Span>
            </Div>
          </Div>

          <Div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-6 items-center">
            {/* Inputs */}
            <Div className="flex flex-col gap-4">
              <Div>
                <Div className="flex items-center justify-between text-sm mb-1.5">
                  <Label htmlFor="tss-p1" className="font-medium text-abysse">
                    P₁ — Filtre sec initial (mg)
                  </Label>
                  <Span className="font-mono text-texte-doux tabular-nums">{formatFrNumber(p1Mg, 1)} mg</Span>
                </Div>
                <Input
                  id="tss-p1"
                  type="number"
                  step="0.5"
                  min="50"
                  max="500"
                  value={p1Mg}
                  onChange={(e) => setP1Mg(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full min-h-[44px] rounded-xl border border-galet-border bg-fond px-3.5 py-2 font-mono text-sm text-abysse tabular-nums focus:border-lagon focus:outline-none focus:ring-2 focus:ring-lagon/25"
                />
              </Div>

              <Div>
                <Div className="flex items-center justify-between text-sm mb-1.5">
                  <Label htmlFor="tss-p2" className="font-medium text-abysse">
                    P₂ — Filtre séché avec floc (mg)
                  </Label>
                  <Span className="font-mono text-texte-doux tabular-nums">{formatFrNumber(p2Mg, 1)} mg</Span>
                </Div>
                <Input
                  id="tss-p2"
                  type="number"
                  step="0.5"
                  min="50"
                  max="800"
                  value={p2Mg}
                  onChange={(e) => setP2Mg(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full min-h-[44px] rounded-xl border border-galet-border bg-fond px-3.5 py-2 font-mono text-sm text-abysse tabular-nums focus:border-lagon focus:outline-none focus:ring-2 focus:ring-lagon/25"
                />
              </Div>

              <Div>
                <Div className="flex items-center justify-between text-sm mb-1.5">
                  <Label htmlFor="tss-vol" className="font-medium text-abysse">
                    V — Volume filtré (L)
                  </Label>
                  <Span className="font-mono text-texte-doux tabular-nums">{formatFrNumber(volumeL, 2)} L</Span>
                </Div>
                <Input
                  id="tss-vol"
                  type="range"
                  min="0.05"
                  max="0.5"
                  step="0.05"
                  value={volumeL}
                  onChange={(e) => setVolumeL(Number(e.target.value))}
                  className="bft-slider"
                />
                <Div className="flex justify-between font-mono text-[12px] text-texte-doux mt-1">
                  <Span>0,05 L (50 mL)</Span>
                  <Span>0,50 L (500 mL)</Span>
                </Div>
              </Div>
            </Div>

            {/* Live Imhoff Cone SVG Visualization */}
            <Div className="flex flex-col items-center justify-center bg-fond rounded-2xl p-4 border border-sable">
              <SvgBloc viewBox="0 0 90 150" className="w-24 h-36" aria-hidden="true">
                <Defs>
                  <ClipPath id="imhoff-cone-clip">
                    <Path d="M16 14 L74 14 L48 134 Q45 140 42 134 Z" />
                  </ClipPath>
                </Defs>
                {/* Water fill */}
                <G clipPath="url(#imhoff-cone-clip)">
                  <Rect x="10" y="20" width="70" height="125" fill="#D1EAE8" opacity="0.65" />
                  {/* Settled floc layer */}
                  <Rect
                    x="10"
                    y={140 - (flocHeightPct * 0.9)}
                    width="70"
                    height={flocHeightPct * 0.9 + 5}
                    fill={
                      result.status === 'urgence'
                        ? '#8C2812'
                        : result.status === 'vigilance'
                          ? '#B4690E'
                          : '#5C6B2A'
                    }
                    opacity="0.88"
                  />
                </G>
                {/* Cone outline */}
                <Path
                  d="M16 14 L74 14 L48 134 Q45 140 42 134 Z"
                  fill="none"
                  stroke="#0B2B2E"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                {/* Graduation marks */}
                {[38, 58, 78, 98, 118].map((y) => (
                  <Line key={y} x1="36" y1={y} x2="54" y2={y} stroke="#0B2B2E" strokeWidth="1" opacity="0.45" />
                ))}
              </SvgBloc>
              <Span className="font-mono text-[12px] text-texte-doux mt-1 text-center">
                Cône d’Imhoff
              </Span>
            </Div>
          </Div>

          {/* Diagnostic guidance */}
          <Div className="bg-fond rounded-2xl border border-sable p-4 flex flex-col gap-1.5">
            <Div className="flex items-center justify-between gap-3 flex-wrap">
              <StatusLabel status={result.status} text={result.label} />
              <Span className="font-mono text-xs text-texte-doux">Cible : 200–500 mg/L</Span>
            </Div>
            <P className="text-sm text-texte-doux leading-relaxed">{result.advice}</P>
          </Div>

          {/* Footer actions */}
          <Div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-galet-border bg-ecume px-4 py-2 text-sm font-medium text-abysse hover:bg-sable transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <Span>Réinitialiser</Span>
            </Button>
            {onSaveRecord ? (
              <Button
                type="button"
                onClick={handleSave}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-braise hover:bg-braise-hover px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-4 h-4" />
                    <Span>Enregistré</Span>
                  </>
                ) : (
                  <>
                    <Calculator className="w-4 h-4" />
                    <Span>Enregistrer la mesure</Span>
                  </>
                )}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-abysse hover:bg-abysse-soft px-5 py-2.5 text-sm font-semibold text-ecume transition-colors whitespace-nowrap"
              >
                <Span>Fermer</Span>
              </Button>
            )}
          </Div>
        </Div>
      </Div>
    </Div>
  );
}
