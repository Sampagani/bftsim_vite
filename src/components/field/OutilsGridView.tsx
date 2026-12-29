import { useState } from 'react';
import {
  BookOpen,
  Droplet,
  Filter,
  Fish,
  FlaskConical,
  Gem,
  X,
} from 'lucide-react';
import { ASSETS } from '../../data/assets';
import { calculateToxicNH3, formatFrNumber } from '../../data/biofloc';
import { SCIENTIFIC_REFERENCES } from '../../data/research';
import { WavePageHeader } from '../WavePageHeader';

interface OutilsGridViewProps {
  onOpenCarbone: () => void;
  onOpenTssModal: () => void;
  onOpenLab: () => void;
}

type QuickModalType = 'nh3' | 'ration' | 'sel' | 'references' | null;

export function OutilsGridView({
  onOpenCarbone,
  onOpenTssModal,
  onOpenLab,
}: OutilsGridViewProps) {
  const [modal, setModal] = useState<QuickModalType>(null);

  // Quick Ammoniac libre inputs
  const [tan, setTan] = useState('1,8');
  const [ph, setPh] = useState('7,6');
  const [temp, setTemp] = useState('28,5');

  // Quick Ration inputs
  const [biomass, setBiomass] = useState('680');
  const [ratePct, setRatePct] = useState('2,5');

  // Quick NaCl inputs
  const [volM3, setVolM3] = useState('25');
  const [targetGL, setTargetGL] = useState('2');

  const p = (v: string) => {
    const n = Number(v.replace(/\s+/g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  };

  const nh3Res = calculateToxicNH3(p(tan), p(ph), p(temp));
  const dailyRationKg = (p(biomass) * p(ratePct)) / 100;
  const saltKg = p(volM3) * p(targetGL);

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6 animate-stage-enter">
      <WavePageHeader
        title="Outils"
        subtitle="Marchent sans réseau"
        imageSrc={ASSETS.farm}
      />

      <p role="note" className="text-sm text-ink-soft">
        <strong className="font-semibold text-ink">Estimation simple, hors BFTSim.</strong> Les valeurs
        affichées au départ sont des exemples : remplacez-les par les vôtres.
      </p>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setModal('nh3')}
          className="galet-md bg-surface surface-elevated hover:bg-surface-muted p-5 flex flex-col justify-between gap-4 min-h-[128px] text-left transition-colors"
        >
          <FlaskConical className="w-7 h-7 text-danger" aria-hidden="true" />
          <span className="font-semibold text-[15px] text-ink">Ammoniac libre</span>
        </button>

        <button
          type="button"
          onClick={() => setModal('ration')}
          className="galet-md bg-biofloc-soft text-ink surface-elevated hover:opacity-95 p-5 flex flex-col justify-between gap-4 min-h-[128px] text-left transition-opacity"
        >
          <Fish className="w-7 h-7 text-biofloc" aria-hidden="true" />
          <span className="font-semibold text-[15px] text-ink">Ration du jour</span>
        </button>

        <button
          type="button"
          onClick={onOpenCarbone}
          className="galet-md bg-warn-soft text-ink surface-elevated hover:opacity-95 p-5 flex flex-col justify-between gap-4 min-h-[128px] text-left transition-opacity"
        >
          <Droplet className="w-7 h-7 text-accent" aria-hidden="true" />
          <span className="font-semibold text-[15px] text-ink">Carbone</span>
        </button>

        <button
          type="button"
          onClick={() => setModal('sel')}
          className="galet-md bg-surface surface-elevated hover:bg-surface-muted p-5 flex flex-col justify-between gap-4 min-h-[128px] text-left transition-colors"
        >
          <Gem className="w-7 h-7 text-etang" aria-hidden="true" />
          <span className="font-semibold text-[15px] text-ink">Sel (NaCl)</span>
        </button>

        <button
          type="button"
          onClick={onOpenTssModal}
          className="galet-md bg-surface surface-elevated hover:bg-surface-muted p-5 flex flex-col justify-between gap-4 min-h-[128px] text-left transition-colors"
        >
          <Filter className="w-7 h-7 text-warn" aria-hidden="true" />
          <span className="font-semibold text-[15px] text-ink">MES et purge</span>
        </button>

        <button
          type="button"
          onClick={() => setModal('references')}
          className="galet-md bg-[#0B2B2E] dark:bg-surface dark:border dark:border-hairline text-[#FBF8F0] surface-elevated hover:bg-[#163538] dark:hover:bg-surface-muted p-5 flex flex-col justify-between gap-4 min-h-[128px] text-left transition-colors"
        >
          <BookOpen className="w-7 h-7 text-[#D8C79A]" aria-hidden="true" />
          <span className="font-semibold text-[15px]">Références</span>
        </button>
      </div>

      {/* Subtle shortcut to the detailed field lab */}
      <div className="pt-1 flex justify-end">
        <button
          type="button"
          onClick={onOpenLab}
          className="min-h-[44px] text-sm font-medium text-biofloc hover:underline"
        >
          Ouvrir les laboratoires avancés (TSS, carbone, NH₃)
        </button>
      </div>

      {/* Quick Offline Calculator Modals */}
      {modal && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2B2E]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md galet-lg bg-surface text-ink border border-hairline p-6 flex flex-col gap-5 animate-stage-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-headline font-semibold text-[clamp(1.125rem,4.2vw,1.35rem)] leading-tight text-ink text-balance">
                {modal === 'nh3' && 'Ammoniac libre (NH₃)'}
                {modal === 'ration' && 'Ration du jour'}
                {modal === 'sel' && 'Sel (NaCl)'}
                {modal === 'references' && 'Références scientifiques'}
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Fermer"
                className="w-11 h-11 rounded-full bg-canvas flex items-center justify-center hover:bg-surface-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modal === 'nh3' && (
              <>
                <div className="galet-md bg-[#0B2B2E] dark:bg-surface dark:border dark:border-hairline text-[#FBF8F0] p-5 flex flex-col gap-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-semibold tabular-nums">
                      {formatFrNumber(nh3Res.nh3MgL, 3)}
                    </span>
                    <span className="font-mono text-sm text-[#D8C79A]">mg/L NH₃</span>
                  </div>
                  <p className="text-xs text-[#FBF8F0]/80">
                    {formatFrNumber(nh3Res.percentNH3, 2)} % du TAN · {nh3Res.label}
                  </p>
                </div>
                <div className="flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="nh3-modal-tan" className="text-sm font-medium text-ink">
                      TAN (ammoniac total)
                    </label>
                    <div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:border-biofloc focus-within:ring-2 focus-within:ring-biofloc/25">
                      <input
                        id="nh3-modal-tan"
                        value={tan}
                        onChange={(e) => setTan(e.target.value)}
                        inputMode="decimal"
                        className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-ink-soft shrink-0">mg/L</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="nh3-modal-ph" className="text-sm font-medium text-ink">
                      pH de l’eau
                    </label>
                    <div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:border-biofloc focus-within:ring-2 focus-within:ring-biofloc/25">
                      <input
                        id="nh3-modal-ph"
                        value={ph}
                        onChange={(e) => setPh(e.target.value)}
                        inputMode="decimal"
                        className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-ink-soft shrink-0">pH</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="nh3-modal-temp" className="text-sm font-medium text-ink">
                      Température
                    </label>
                    <div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:border-biofloc focus-within:ring-2 focus-within:ring-biofloc/25">
                      <input
                        id="nh3-modal-temp"
                        value={temp}
                        onChange={(e) => setTemp(e.target.value)}
                        inputMode="decimal"
                        className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-ink-soft shrink-0">°C</span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-ink-soft">
                  Équation d’Emerson et al. (1975). Seuil de vigilance : 0,025 mg/L NH₃.
                </p>
              </>
            )}

            {modal === 'ration' && (
              <>
                <div className="galet-md bg-[#0B2B2E] dark:bg-surface dark:border dark:border-hairline text-[#FBF8F0] p-5 flex flex-col gap-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-semibold tabular-nums">
                      {formatFrNumber(dailyRationKg, 2)}
                    </span>
                    <span className="font-mono text-sm text-[#D8C79A]">kg / jour</span>
                  </div>
                  <p className="text-xs text-[#FBF8F0]/80">
                    Soit {formatFrNumber(dailyRationKg / 3, 2)} kg par repas (3 repas/j).
                  </p>
                </div>
                <div className="flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="ration-modal-biomass" className="text-sm font-medium text-ink">
                      Biomasse estimée
                    </label>
                    <div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:border-biofloc focus-within:ring-2 focus-within:ring-biofloc/25">
                      <input
                        id="ration-modal-biomass"
                        value={biomass}
                        onChange={(e) => setBiomass(e.target.value)}
                        inputMode="decimal"
                        className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-ink-soft shrink-0">kg</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="ration-modal-rate" className="text-sm font-medium text-ink">
                      Taux (% poids vif/j)
                    </label>
                    <div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:border-biofloc focus-within:ring-2 focus-within:ring-biofloc/25">
                      <input
                        id="ration-modal-rate"
                        value={ratePct}
                        onChange={(e) => setRatePct(e.target.value)}
                        inputMode="decimal"
                        className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-ink-soft shrink-0">%</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {modal === 'sel' && (
              <>
                <div className="galet-md bg-[#0B2B2E] dark:bg-surface dark:border dark:border-hairline text-[#FBF8F0] p-5 flex flex-col gap-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-semibold tabular-nums">
                      {formatFrNumber(saltKg, 1)}
                    </span>
                    <span className="font-mono text-sm text-[#D8C79A]">kg NaCl</span>
                  </div>
                  <p className="text-xs text-[#FBF8F0]/80">
                    Dissoudre progressivement avant ajout pour limiter la toxicité des nitrites.
                  </p>
                </div>
                <div className="flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="sel-modal-vol" className="text-sm font-medium text-ink">
                      Volume du bassin
                    </label>
                    <div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:border-biofloc focus-within:ring-2 focus-within:ring-biofloc/25">
                      <input
                        id="sel-modal-vol"
                        value={volM3}
                        onChange={(e) => setVolM3(e.target.value)}
                        inputMode="decimal"
                        className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-ink-soft shrink-0">m³</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="sel-modal-target" className="text-sm font-medium text-ink">
                      Salinité cible
                    </label>
                    <div className="min-h-[48px] flex items-center rounded-2xl border border-hairline-strong bg-canvas px-4 gap-2 focus-within:border-biofloc focus-within:ring-2 focus-within:ring-biofloc/25">
                      <input
                        id="sel-modal-target"
                        value={targetGL}
                        onChange={(e) => setTargetGL(e.target.value)}
                        inputMode="decimal"
                        className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-ink-soft shrink-0">g/L</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {modal === 'references' && (
              <div className="flex flex-col divide-y divide-hairline max-h-[60vh] overflow-y-auto">
                {SCIENTIFIC_REFERENCES.map((ref) => (
                  <div key={ref.id} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-ink">{ref.authors}</span>
                    <span className="text-xs text-ink-soft italic">{ref.title}</span>
                    <span className="text-[12px] font-mono text-ink-faint">{ref.journal}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
