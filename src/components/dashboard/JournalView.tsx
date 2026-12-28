import { useState } from 'react';
import { ASSETS } from '../../data/assets';
import type { ActionLogEntry, SimulationResult } from '../../data/simulationEngine';
import { SYSTEM_META } from '../../data/simulationEngine';
import { StatusBadgeText } from './StatusBadgeText';

interface JournalViewProps {
  result: SimulationResult;
  allResults: SimulationResult[];
  onSelectResult: (id: string) => void;
  onOpenAmmoniaProtocol: () => void;
}

const CATEGORY_LABELS: Record<ActionLogEntry['category'], string> = {
  cycle: 'Cycle',
  alimentation: 'Alimentation',
  carbone: 'Carbone',
  eau: 'Eau',
  purge: 'Purge',
  aeration: 'Aération',
};

export function JournalView({
  result,
  allResults,
  onSelectResult,
  onOpenAmmoniaProtocol,
}: JournalViewProps) {
  const [filterCat, setFilterCat] = useState<'all' | ActionLogEntry['category']>('all');
  const [onlyAlerts, setOnlyAlerts] = useState(false);

  const entries = result.journal.filter((entry) => {
    if (filterCat !== 'all' && entry.category !== filterCat) return false;
    if (onlyAlerts && entry.severity === 'stable') return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-6 animate-stage-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-ink-faint">
            Journal d’actions en français · {SYSTEM_META[result.config.system].shortLabel}
          </p>
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-ink mt-0.5 text-balance">
            Chronologie du cycle simulé
          </h1>
        </div>

        <select
          aria-label="Choisir le scénario du journal"
          value={result.config.id}
          onChange={(e) => onSelectResult(e.target.value)}
          className="min-h-[44px] rounded-full border border-hairline-strong bg-surface px-4 text-xs font-medium text-ink focus:border-biofloc focus:outline-none self-start sm:self-auto"
        >
          {allResults.map((r) => (
            <option key={r.config.id} value={r.config.id}>
              {r.config.name}
            </option>
          ))}
        </select>
      </div>

      {/* Slim Editorial Category Tabs + Alert Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:border-b sm:border-hairline">
        <div
          role="tablist"
          aria-label="Filtrer le journal par catégorie"
          className="flex items-center gap-5 border-b border-hairline sm:border-b-0 overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0"
        >
          {(['all', 'cycle', 'alimentation', 'eau', 'carbone', 'purge', 'aeration'] as const).map(
            (cat) => {
              const active = filterCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilterCat(cat)}
                  className={`min-h-[44px] pb-2 text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 -mb-px transition-colors ${
                    active
                      ? 'border-biofloc text-ink font-semibold'
                      : 'border-transparent text-ink-soft hover:text-ink'
                  }`}
                >
                  {cat === 'all' ? 'Tout' : CATEGORY_LABELS[cat]}
                </button>
              );
            }
          )}
        </div>

        <button
          type="button"
          aria-pressed={onlyAlerts}
          onClick={() => setOnlyAlerts((v) => !v)}
          className={`self-start sm:self-auto min-h-[44px] mb-0 sm:mb-1.5 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            onlyAlerts
              ? 'bg-warn-soft text-warn font-semibold'
              : 'bg-surface text-ink-soft hover:text-ink hover:bg-surface-muted'
          }`}
        >
          <span aria-hidden="true" className="text-[12px] leading-none">
            ▲
          </span>
          <span>{onlyAlerts ? 'Alertes actives' : 'Alertes uniquement'}</span>
        </button>
      </div>

      {/* Editorial Timeline */}
      <div className="galet-lg bg-surface border border-hairline divide-y divide-hairline overflow-hidden">
        {entries.length === 0 ? (
          <div className="p-8 text-center flex flex-col items-center gap-3">
            <img
              src={ASSETS.mareeEmptyState}
              alt="Illustration gravure d’un bassin biofloc rond avec tilapia et vague"
              referrerPolicy="no-referrer"
              className="w-48 aspect-[3/2] object-cover rounded-2xl border border-hairline bg-fond"
            />
            <p className="text-sm text-ink-soft max-w-md leading-relaxed">
              Aucun événement ne correspond à vos filtres actuels sur ce scénario.
              Réinitialisez les filtres pour revoir tout le cycle.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterCat('all');
                setOnlyAlerts(false);
              }}
              className="min-h-[44px] rounded-full border border-hairline-strong bg-canvas hover:bg-surface-muted px-4 text-xs font-semibold text-ink transition-colors"
            >
              Afficher tout le cycle
            </button>
          </div>
        ) : (
          entries.map((entry) => (
            <article
              key={entry.id}
              className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-[110px_1fr_auto] gap-3 sm:gap-6 items-start hover:bg-surface-muted/35 transition-colors"
            >
              <div className="flex sm:flex-col items-baseline sm:items-start gap-2 sm:gap-0.5">
                <span className="font-headline italic font-semibold text-xl text-ink tabular-nums">
                  Jour {entry.day}
                </span>
                <span className="font-mono text-[12px] text-ink-faint">
                  {CATEGORY_LABELS[entry.category]}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <h2 className="text-[15px] font-semibold text-ink">{entry.title}</h2>
                <p className="text-sm text-ink-soft leading-relaxed max-w-2xl">{entry.detail}</p>
                {entry.category === 'eau' && entry.severity !== 'stable' && (
                  <button
                    type="button"
                    onClick={onOpenAmmoniaProtocol}
                    className="self-start mt-1.5 text-xs font-semibold text-accent hover:underline"
                  >
                    Ouvrir le protocole de purge ammoniac
                  </button>
                )}
              </div>

              <div className="sm:pt-0.5">
                <StatusBadgeText status={entry.severity} compact />
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
