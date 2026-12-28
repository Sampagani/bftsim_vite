import { useState } from 'react';
import { X, Plus, CheckCircle2 } from 'lucide-react';
import { ASSETS } from '../../data/assets';
import { formatFrNumber } from '../../data/biofloc';
import { SYSTEM_META, type SimulationResult } from '../../data/simulationEngine';
import { AtlasChart } from './AtlasChart';
import { StatusBadgeText } from './StatusBadgeText';

type CompareMetric = 'biomass' | 'do' | 'tan' | 'o2';

interface CompareViewProps {
  allResults: SimulationResult[];
  comparedIds: string[];
  isDark: boolean;
  onToggleCompare: (id: string) => void;
  onInspectResult: (id: string) => void;
}

const COMPARE_COLORS_LIGHT = ['#1F7A74', '#C2410C', '#5C6B2A', '#285C7E'];
const COMPARE_COLORS_DARK = ['#4CC4B9', '#F07A48', '#AEC264', '#72B1DA'];

export function CompareView({
  allResults,
  comparedIds,
  isDark,
  onToggleCompare,
  onInspectResult,
}: CompareViewProps) {
  const [metric, setMetric] = useState<CompareMetric>('biomass');

  const compared = comparedIds
    .map((id) => allResults.find((r) => r.config.id === id))
    .filter((r): r is SimulationResult => Boolean(r));

  const palette = isDark ? COMPARE_COLORS_DARK : COMPARE_COLORS_LIGHT;
  const availableToAdd = allResults.filter((r) => !comparedIds.includes(r.config.id));

  // Best-value highlights
  const bestBiomass = Math.max(0, ...compared.map((r) => r.finalBiomassKg));
  const bestFcr = compared.length ? Math.min(...compared.map((r) => r.realizedFcr)) : 0;
  const bestMargin = compared.length ? Math.max(...compared.map((r) => r.economics.netMarginEur)) : 0;
  const bestWater = compared.length ? Math.min(...compared.map((r) => r.balance.waterPerKgFishM3)) : 0;

  const codes = ['A', 'B', 'C', 'D'];
  const series = compared.map((r, i) => {
    const color = palette[i % palette.length];
    const code = codes[i % codes.length];
    if (metric === 'do') {
      return {
        id: r.config.id,
        code,
        label: r.config.name,
        unit: 'mg/L',
        color,
        decimals: 1,
        points: r.dailySeries.map((p) => ({ x: p.day, y: p.doMgL })),
      };
    }
    if (metric === 'tan') {
      return {
        id: r.config.id,
        code,
        label: r.config.name,
        unit: 'mg/L',
        color,
        decimals: 2,
        points: r.dailySeries.map((p) => ({ x: p.day, y: p.tanMgL })),
      };
    }
    if (metric === 'o2') {
      return {
        id: r.config.id,
        code,
        label: r.config.name,
        unit: 'kg/j',
        color,
        decimals: 2,
        points: r.dailySeries.map((p) => ({ x: p.day, y: p.o2DemandKgDay })),
      };
    }
    return {
      id: r.config.id,
      code,
      label: r.config.name,
      unit: 'kg',
      color,
      decimals: 0,
      points: r.dailySeries.map((p) => ({ x: p.day, y: p.biomassKg })),
    };
  });

  const metricTitle: Record<CompareMetric, string> = {
    biomass: 'Quel scénario produit le plus de biomasse ?',
    do: 'Quel système garde l’oxygène le plus sûr ?',
    tan: 'Quel système maîtrise le mieux le pic d’azote ?',
    o2: 'Quelle demande en oxygène par scénario ?',
  };

  return (
    <div className="flex flex-col gap-6 animate-stage-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-ink-faint">
            Comparaison côte à côte · {compared.length}/4 scénarios sélectionnés
          </p>
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-ink mt-0.5 text-balance">
            Arbitrer entre vos systèmes
          </h1>
        </div>

        {/* Add scenario selector when < 4 */}
        {compared.length < 4 && availableToAdd.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              aria-label="Ajouter un scénario à la comparaison"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  onToggleCompare(e.target.value);
                  e.target.value = '';
                }
              }}
              className="min-h-[44px] rounded-full border border-hairline-strong bg-surface px-4 text-xs font-medium text-ink focus:border-biofloc focus:outline-none"
            >
              <option value="">+ Ajouter un scénario ({availableToAdd.length})</option>
              {availableToAdd.map((r) => (
                <option key={r.config.id} value={r.config.id}>
                  {r.config.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Empty State */}
      {compared.length === 0 ? (
        <div className="galet-lg bg-surface border border-hairline p-8 sm:p-10 text-center flex flex-col items-center gap-4">
          <img
            src={ASSETS.mareeEmptyState}
            alt="Illustration gravure d’un bassin biofloc rond avec tilapia et vague"
            referrerPolicy="no-referrer"
            className="w-56 sm:w-64 aspect-[3/2] object-cover rounded-2xl border border-hairline bg-fond"
          />
          <p className="font-headline text-xl text-ink">Aucun scénario sélectionné</p>
          <p className="text-sm text-ink-soft max-w-md leading-relaxed">
            La comparaison est vide car aucun scénario n’est coché. Ajoutez-en jusqu’à 4 ci-dessous pour comparer leurs courbes, leur empreinte eau/énergie et leur rentabilité.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            {allResults.slice(0, 4).map((r) => (
              <button
                key={r.config.id}
                type="button"
                onClick={() => onToggleCompare(r.config.id)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-canvas hover:bg-surface-muted px-4 text-xs font-medium text-ink"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{r.config.name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Scenario Legend Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {compared.map((r, i) => {
              const color = palette[i % palette.length];
              return (
                <div
                  key={r.config.id}
                  className="galet-md bg-surface border border-hairline p-4 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectResult(r.config.id)}
                      className="text-left min-w-0 flex-1 group"
                    >
                      <span className="inline-flex items-center gap-2 text-xs text-ink-soft">
                        <span
                          className="w-5 h-5 rounded-md font-mono text-[12px] font-bold inline-flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: color,
                            color: isDark ? '#07191B' : '#FFFFFF',
                          }}
                          aria-hidden="true"
                        >
                          {codes[i % codes.length]}
                        </span>
                        <span>{SYSTEM_META[r.config.system].shortLabel}</span>
                      </span>
                      <p className="font-headline font-semibold text-sm text-ink group-hover:text-biofloc transition-colors mt-1.5 break-words leading-snug">
                        {r.config.name}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleCompare(r.config.id)}
                      aria-label={`Retirer ${r.config.name}`}
                      className="p-1 rounded-full text-ink-faint hover:text-danger hover:bg-danger-soft transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-hairline/70">
                    <span className="font-mono text-xs text-ink-soft tabular-nums">
                      {r.config.tankVolumeM3} m³ · {r.config.cycleDays} j
                    </span>
                    <StatusBadgeText status={r.overallStatus} compact />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Comparative Overlay Chart */}
          <section className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-4">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-muted self-start">
              {[
                { id: 'biomass' as const, label: 'Biomasse' },
                { id: 'do' as const, label: 'Oxygène (DO)' },
                { id: 'tan' as const, label: 'TAN' },
                { id: 'o2' as const, label: 'Demande O₂' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMetric(t.id)}
                  className={`min-h-[44px] px-4 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    metric === t.id ? 'bg-ink text-canvas' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <AtlasChart
              title={metricTitle[metric]}
              summary={`${compared.length} scénarios comparés (A–${codes[compared.length - 1] ?? 'A'}). Formes et pointillés doublent les couleurs.`}
              series={series}
              scaleMode={metric === 'do' ? 'tight' : 'zero'}
              yUnit={metric === 'biomass' ? 'kg' : metric === 'o2' ? 'kg/j' : 'mg/L'}
              yDecimals={metric === 'tan' || metric === 'o2' ? 2 : metric === 'do' ? 1 : 0}
              source="Moteur BFTSim · Scénarios locaux"
              updatedAt="Calculé à l’instant"
              threshold={
                metric === 'do'
                  ? { value: 5.0, label: 'Seuil DO sûr (5,0)', color: isDark ? '#F0715E' : '#8C2812' }
                  : metric === 'tan'
                    ? { value: 1.5, label: 'Seuil TAN (1,5)', color: isDark ? '#E8A94B' : '#A65E08' }
                    : undefined
              }
            />
          </section>

          {/* Side-by-Side Comparison Matrix */}
          <section className="galet-lg bg-surface border border-hairline overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-hairline bg-surface-muted/60">
                    <th className="py-3.5 px-5 font-mono text-[12px] font-medium text-ink-faint">
                      Indicateur clé
                    </th>
                    {compared.map((r, i) => (
                      <th key={r.config.id} className="py-3.5 px-4 font-headline text-sm font-semibold text-ink">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-5 h-5 rounded-md font-mono text-[12px] font-bold inline-flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: palette[i % palette.length],
                              color: isDark ? '#07191B' : '#FFFFFF',
                            }}
                            aria-hidden="true"
                          >
                            {codes[i % codes.length]}
                          </span>
                          <span className="max-w-[160px] break-words leading-snug">{r.config.name}</span>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-sm">
                  <CompareRow
                    label="Biomasse finale"
                    values={compared.map((r) => ({
                      text: `${formatFrNumber(r.finalBiomassKg)} kg`,
                      best: compared.length > 1 && r.finalBiomassKg === bestBiomass,
                    }))}
                  />
                  <CompareRow
                    label="Densité finale"
                    values={compared.map((r) => ({
                      text: `${formatFrNumber(r.finalDensityKgM3, 1)} kg/m³`,
                    }))}
                  />
                  <CompareRow
                    label="FCR réalisé"
                    values={compared.map((r) => ({
                      text: formatFrNumber(r.realizedFcr, 2),
                      best: compared.length > 1 && r.realizedFcr === bestFcr,
                    }))}
                  />
                  <CompareRow
                    label="Aliment total"
                    values={compared.map((r) => ({
                      text: `${formatFrNumber(r.totalFeedKg)} kg`,
                    }))}
                  />
                  <CompareRow
                    label="Eau par kg produit"
                    values={compared.map((r) => ({
                      text: `${formatFrNumber(r.balance.waterPerKgFishM3, 2)} m³/kg`,
                      best: compared.length > 1 && r.balance.waterPerKgFishM3 === bestWater,
                    }))}
                  />
                  <CompareRow
                    label="Énergie par kg produit"
                    values={compared.map((r) => ({
                      text: `${formatFrNumber(r.balance.energyPerKgFishKwh, 2)} kWh/kg`,
                    }))}
                  />
                  <CompareRow
                    label="O₂ minimal / NH₃ pic"
                    values={compared.map((r) => ({
                      text: `${formatFrNumber(r.minDoMgL, 1)} / ${formatFrNumber(r.peakNh3MgL, 3)} mg/L`,
                    }))}
                  />
                  <CompareRow
                    label="Seuil de rentabilité"
                    values={compared.map((r) => ({
                      text: `${formatFrNumber(r.economics.breakEvenPriceEurKg, 2)} €/kg`,
                    }))}
                  />
                  <CompareRow
                    label="Marge nette du cycle"
                    values={compared.map((r) => ({
                      text: `${formatFrNumber(r.economics.netMarginEur)} €`,
                      best: compared.length > 1 && r.economics.netMarginEur === bestMargin,
                    }))}
                  />
                  <tr className="bg-surface-muted/35">
                    <td className="py-3.5 px-5 text-xs font-medium text-ink-soft">Audit global</td>
                    {compared.map((r) => (
                      <td key={r.config.id} className="py-3.5 px-4">
                        <StatusBadgeText status={r.overallStatus} compact />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function CompareRow({
  label,
  values,
}: {
  label: string;
  values: { text: string; best?: boolean }[];
}) {
  return (
    <tr className="hover:bg-surface-muted/30 transition-colors">
      <td className="py-3 px-5 text-ink-soft text-xs font-medium whitespace-nowrap">{label}</td>
      {values.map((v, idx) => (
        <td key={idx} className="py-3 px-4 font-mono text-sm tabular-nums whitespace-nowrap">
          <span
            className={`inline-flex items-center gap-1.5 ${
              v.best ? 'font-semibold text-biofloc' : 'text-ink'
            }`}
          >
            <span>{v.text}</span>
            {v.best && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-label="Meilleure valeur" />}
          </span>
        </td>
      ))}
    </tr>
  );
}
