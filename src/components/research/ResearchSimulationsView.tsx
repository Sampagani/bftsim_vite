import { useState } from 'react';
import { BookOpen, Check, Plus, TrendingUp, X } from 'lucide-react';
import { ASSETS } from '../../data/assets';
import { formatFrNumber } from '../../data/biofloc';
import {
  SCIENTIFIC_REFERENCES,
  type ResearchSimulationItem,
} from '../../data/research';
import { WavePageHeader } from '../WavePageHeader';

interface ResearchSimulationsViewProps {
  simulations: ResearchSimulationItem[];
  onLaunchSimulation: (title: string) => void;
  onOpenStrategy: () => void;
}

export function ResearchSimulationsView({
  simulations,
  onLaunchSimulation,
  onOpenStrategy,
}: ResearchSimulationsViewProps) {
  const [showRefs, setShowRefs] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) return;
    onLaunchSimulation(cleaned);
    setTitle('');
    setShowNew(false);
  };

  return (
    <div className="flex flex-col gap-5 max-w-2xl mx-auto w-full animate-stage-enter">
      <WavePageHeader
        title="Simulations"
        imageSrc={ASSETS.hdrSimulations}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            aria-label="Nouvelle simulation"
            className="w-11 h-11 rounded-full bg-accent hover:bg-accent-hover text-white flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {showNew ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          </button>
        }
      />

      {showNew && (
        <form
          onSubmit={handleCreate}
          className="galet-lg bg-surface border border-hairline surface-elevated p-5 flex flex-col sm:flex-row gap-3 animate-stage-enter"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nom de la simulation (ex. Densité 95 / m³)"
            className="flex-1 min-h-[44px] rounded-full border border-hairline bg-canvas text-ink px-4 text-sm focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-full bg-accent hover:bg-accent-hover text-white text-sm font-semibold whitespace-nowrap"
          >
            Lancer le calcul
          </button>
        </form>
      )}

      {/* Simulations list */}
      <div className="flex flex-col gap-3.5">
        {simulations.map((sim) =>
          sim.status === 'running' ? (
            <article
              key={sim.id}
              className="galet-lg bg-surface border border-hairline surface-elevated p-4 sm:p-5 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col min-w-0">
                  <h2 className="font-headline font-semibold text-lg text-ink truncate">
                    {sim.title}
                  </h2>
                  <span className="font-mono text-[11px] text-ink-faint tabular-nums">
                    {sim.timestamp} · {sim.progressPct} %
                  </span>
                </div>
                <span className="rounded-full bg-biofloc-soft text-biofloc px-3 py-1 text-[11px] font-semibold shrink-0">
                  Calcul
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(8, sim.progressPct))}%` }}
                />
              </div>
            </article>
          ) : (
            <article
              key={sim.id}
              className="galet-lg bg-surface border border-hairline surface-elevated p-4 sm:p-5 flex items-start justify-between gap-3"
            >
              <div className="flex flex-col min-w-0">
                <h2 className="font-headline font-semibold text-lg text-ink truncate">
                  {sim.title}
                </h2>
                <span className="font-mono text-[11px] text-ink-faint tabular-nums">
                  {sim.timestamp}
                  {sim.harvestKg !== undefined && ` · récolte ${formatFrNumber(sim.harvestKg)} kg`}
                  {sim.fcr !== undefined && ` · FCR ${formatFrNumber(sim.fcr, 2)}`}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-biofloc-soft text-biofloc px-3 py-1 text-[11px] font-semibold shrink-0 whitespace-nowrap">
                <Check className="w-3 h-3" aria-hidden="true" />
                <span>Prête</span>
              </span>
            </article>
          )
        )}
      </div>

      <h2 className="font-headline font-semibold text-xl text-ink pt-1">
        Pour aller plus loin
      </h2>

      {/* 2-column action cards matching Stitch */}
      <section className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onOpenStrategy}
          className="text-left galet-lg bg-warn-soft text-ink border border-warn/20 p-5 shadow-xs flex flex-col gap-6 min-h-[120px] justify-between hover:opacity-90 transition-opacity"
        >
          <TrendingUp className="w-6 h-6 text-accent" aria-hidden="true" />
          <span className="font-semibold text-[15px]">Stratégie</span>
        </button>

        <button
          type="button"
          onClick={() => setShowRefs(true)}
          className="text-left galet-lg bg-[#0B2B2E] dark:bg-surface text-[#FBF8F0] border border-hairline p-5 shadow-xs flex flex-col gap-6 min-h-[120px] justify-between hover:opacity-95 transition-opacity"
        >
          <BookOpen className="w-6 h-6 text-sand-gold" aria-hidden="true" />
          <span className="font-semibold text-[15px]">Références</span>
        </button>
      </section>

      {/* Scientific References Modal */}
      {showRefs && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B2B2E]/55 backdrop-blur-xs p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="refs-title"
          onClick={() => setShowRefs(false)}
        >
          <div
            className="w-full max-w-lg bg-surface text-ink rounded-t-[28px] sm:galet-lg border border-hairline shadow-xl max-h-[85vh] overflow-y-auto animate-stage-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-hairline">
              <h3 id="refs-title" className="font-headline font-semibold text-xl text-ink">
                Références scientifiques
              </h3>
              <button
                type="button"
                onClick={() => setShowRefs(false)}
                aria-label="Fermer"
                className="w-10 h-10 rounded-full border border-hairline-strong bg-canvas flex items-center justify-center text-ink hover:bg-surface-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 divide-y divide-hairline">
              {SCIENTIFIC_REFERENCES.map((ref) => (
                <article key={ref.id} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-ink">{ref.title}</p>
                  <p className="text-xs text-ink-soft mt-0.5">{ref.authors}</p>
                  <p className="font-mono text-[11px] text-ink-faint mt-1">{ref.journal}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
