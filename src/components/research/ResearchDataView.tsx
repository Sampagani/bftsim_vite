import { useState } from 'react';
import { Download } from 'lucide-react';
import { ASSETS } from '../../data/assets';
import { formatFrNumber } from '../../data/biofloc';
import {
  METRIC_META,
  type ResearchMetricKey,
  type ResearchProject,
} from '../../data/research';
import { Courbe } from '../ui/courbe';
import { WavePageHeader } from '../WavePageHeader';

interface ResearchDataViewProps {
  projects: ResearchProject[];
  selectedProjectId: string;
  onSelectProject: (id: string) => void;
}

const METRIC_KEYS: ResearchMetricKey[] = ['o2', 'poids', 'tan', 'mes'];

export function ResearchDataView({
  projects,
  selectedProjectId,
  onSelectProject,
}: ResearchDataViewProps) {
  const [metric, setMetric] = useState<ResearchMetricKey>('o2');

  const project = projects.find((p) => p.id === selectedProjectId) ?? projects[0];
  const meta = METRIC_META[metric];

  const handleExportCsv = () => {
    if (!project) return;
    const header = ['Projet', 'Ferme', 'Grandeur', 'Unité', 'Valeurs (S1..S8)'].join(',');
    const rows = project.farms.map((farm) =>
      [
        `"${project.title}"`,
        `"${farm.farmLabel}"`,
        meta.label,
        meta.unit,
        `"${farm.values[metric].join(';')}"`,
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bftsim-${project.id}-${metric}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!project) return null;

  return (
    <div className="flex flex-col gap-5 max-w-2xl mx-auto w-full animate-stage-enter">
      <WavePageHeader title="Données" imageSrc={ASSETS.hdrDonnees} />

      {/* Editorial Project Switcher */}
      <div className="flex items-center justify-between gap-3 border-b border-hairline-strong pb-2.5">
        <label
          htmlFor="projet-select"
          className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint shrink-0"
        >
          Projet
        </label>
        <div className="relative flex-1 min-w-0">
          <select
            id="projet-select"
            value={project.id}
            onChange={(e) => onSelectProject(e.target.value)}
            className="w-full appearance-none bg-transparent pr-7 py-1 font-headline italic font-semibold text-lg sm:text-xl text-ink truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-biofloc/30 rounded cursor-pointer"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-biofloc text-xs font-mono"
          >
            ▾
          </span>
        </div>
      </div>

      {/* 3 Counters */}
      <section className="grid grid-cols-3 gap-3 text-center">
        <div className="galet-md bg-surface border border-hairline surface-elevated p-3.5">
          <span className="font-mono font-medium text-2xl text-ink tabular-nums block">
            {formatFrNumber(project.farmsCount)}
          </span>
          <span className="text-[11px] text-ink-faint">fermes</span>
        </div>
        <div className="galet-md bg-surface border border-hairline surface-elevated p-3.5">
          <span className="font-mono font-medium text-2xl text-ink tabular-nums block">
            {formatFrNumber(project.tanksCount)}
          </span>
          <span className="text-[11px] text-ink-faint">bassins</span>
        </div>
        <div className="galet-md bg-surface border border-hairline surface-elevated p-3.5">
          <span className="font-mono font-medium text-2xl text-ink tabular-nums block">
            {formatFrNumber(project.measurementsCount)}
          </span>
          <span className="text-[11px] text-ink-faint">mesures</span>
        </div>
      </section>

      <h2 className="font-headline font-semibold text-xl text-ink pt-1">
        Comparer une grandeur
      </h2>

      {/* Metric Filter Chips (interactive controls) */}
      <div className="flex flex-wrap gap-2">
        {METRIC_KEYS.map((key) => {
          const active = metric === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setMetric(key)}
              className={`min-h-[38px] rounded-full px-4 py-1 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-ink text-canvas'
                  : 'border border-hairline-strong bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              {METRIC_META[key].label}
            </button>
          );
        })}
      </div>

      {/* Stacked Curves (NEVER side by side — unified Y scale for honest comparison!) */}
      <div className="flex flex-col gap-3.5">
        {(() => {
          const allVals = project.farms
            .flatMap((f) => f.values[metric])
            .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
          const globalMin = allVals.length ? Math.min(...allVals) : 0;
          const globalMax = allVals.length ? Math.max(...allVals) : 1;
          const span = Math.max(0.01, globalMax - globalMin);
          const sharedDomain: [number, number] =
            metric === 'poids' || metric === 'mes'
              ? [0, Math.ceil(globalMax * 1.12)]
              : [Math.max(0, globalMin - span * 0.16), globalMax + span * 0.16];

          return project.farms.map((farm) => {
            const vals = farm.values[metric];
            const finiteVals = vals.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
            const min = finiteVals.length ? Math.min(...finiteVals) : null;
            const max = finiteVals.length ? Math.max(...finiteVals) : null;
            const latest = finiteVals.length ? finiteVals[finiteVals.length - 1] : null;

            return (
              <article
                key={farm.id}
                className="galet-lg bg-surface border border-hairline p-4 sm:p-5 flex flex-col gap-2"
              >
                <Courbe
                  title={farm.farmLabel}
                  subtitle={`${meta.label} · échelle commune (${formatFrNumber(sharedDomain[0], meta.decimals)}–${formatFrNumber(sharedDomain[1], meta.decimals)} ${meta.unit})`}
                  compact
                  height={116}
                  xUnit="S"
                  xLabel="Semaine"
                  yDecimals={meta.decimals}
                  yDomain={sharedDomain}
                  showTableToggle={false}
                  series={[
                    {
                      id: farm.id,
                      label: meta.label,
                      unit: meta.unit,
                      color: 'var(--bft-lagon)',
                      decimals: meta.decimals,
                      points: vals.map((v, idx) => ({ x: idx + 1, y: Number.isFinite(v) ? v : null })),
                    },
                  ]}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-ink-faint tabular-nums">
                  <span>
                    {min !== null && max !== null
                      ? `Min : ${formatFrNumber(min, meta.decimals)} · Max : ${formatFrNumber(max, meta.decimals)} ${meta.unit}`
                      : 'Aucune mesure valide'}
                  </span>
                  {latest !== null && (
                    <span className="text-biofloc font-medium">
                      Dernier : {formatFrNumber(latest, meta.decimals)} {meta.unit}
                    </span>
                  )}
                </div>
              </article>
            );
          });
        })()}
        <p className="font-mono text-[11px] text-ink-faint px-1">
          Source : Données anonymisées · {project.title} · Dernière synchro : aujourd’hui
        </p>
      </div>

      <button
        type="button"
        onClick={handleExportCsv}
        className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-full border border-ink bg-surface hover:bg-surface-muted text-ink font-semibold text-sm transition-colors"
      >
        <Download className="w-4 h-4" />
        <span>Exporter les données (CSV)</span>
      </button>
    </div>
  );
}
