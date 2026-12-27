import { useState } from 'react';
import { ArrowRight, Layers, SlidersHorizontal } from 'lucide-react';
import { formatFrNumber } from '../../data/biofloc';
import {
  SPECIES_SPECS,
  SYSTEM_COLOR_HEX,
  SYSTEM_META,
  type SimulationResult,
} from '../../data/simulationEngine';
import { BarresHorizontales } from '../ui/courbe';
import { AtlasChart } from './AtlasChart';
import { StatusBadgeText } from './StatusBadgeText';

export type ResultSubTab = 'croissance' | 'eau' | 'gaz' | 'bilans' | 'economie' | 'audit';

interface ResultsViewProps {
  result: SimulationResult;
  allResults: SimulationResult[];
  isDark: boolean;
  isCompared: boolean;
  onSelectResult: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onEditScenario: () => void;
  onOpenJournal: () => void;
  onOpenAmmoniaProtocol: () => void;
}

const SUB_TABS: {
  id: ResultSubTab;
  label: string;
  activeTextClass: string;
  hoverTextClass: string;
  barClass: string;
}[] = [
  {
    id: 'croissance',
    label: 'Croissance',
    activeTextClass: 'text-etang',
    hoverTextClass: 'hover:text-etang',
    barClass: 'bg-etang',
  },
  {
    id: 'eau',
    label: 'Eau',
    activeTextClass: 'text-biofloc',
    hoverTextClass: 'hover:text-biofloc',
    barClass: 'bg-biofloc',
  },
  {
    id: 'gaz',
    label: 'Gaz',
    activeTextClass: 'text-ras',
    hoverTextClass: 'hover:text-ras',
    barClass: 'bg-ras',
  },
  {
    id: 'bilans',
    label: 'Bilans',
    activeTextClass: 'text-warn',
    hoverTextClass: 'hover:text-warn',
    barClass: 'bg-warn',
  },
  {
    id: 'economie',
    label: 'Économie',
    activeTextClass: 'text-accent',
    hoverTextClass: 'hover:text-accent',
    barClass: 'bg-accent',
  },
  {
    id: 'audit',
    label: 'Audit',
    activeTextClass: 'text-danger',
    hoverTextClass: 'hover:text-danger',
    barClass: 'bg-danger',
  },
];

export function ResultsView({
  result,
  allResults,
  isDark,
  isCompared,
  onSelectResult,
  onToggleCompare,
  onEditScenario,
  onOpenJournal,
  onOpenAmmoniaProtocol,
}: ResultsViewProps) {
  const [subTab, setSubTab] = useState<ResultSubTab>('croissance');
  const sysMeta = SYSTEM_META[result.config.system];
  const sp = SPECIES_SPECS[result.config.speciesId];
  const primaryColor = SYSTEM_COLOR_HEX(result.config.system, isDark);
  const accentColor = isDark ? '#F07A48' : '#C2410C';
  const warnColor = isDark ? '#E8A94B' : '#A65E08';
  const dangerColor = isDark ? '#F0715E' : '#8C2812';
  const inkLine = isDark ? '#E5D4A6' : '#0B2B2E';

  const hasAmmoniaIssue = result.auditChecks.some(
    (c) => c.id === 'aud-nh3' && c.status !== 'stable'
  );
  const peakTanPoint = result.dailySeries.length
    ? result.dailySeries.reduce(
        (best, cur) => (cur.tanMgL > best.tanMgL ? cur : best),
        result.dailySeries[0]
      )
    : undefined;
  const minDoPoint = result.dailySeries.length
    ? result.dailySeries.reduce(
        (best, cur) => (cur.doMgL < best.doMgL ? cur : best),
        result.dailySeries[0]
      )
    : undefined;
  const chartSource = `Moteur BFTSim · ${sysMeta.shortLabel}`;
  const chartUpdated = result.computedAt;

  return (
    <div className="flex flex-col gap-6 animate-stage-enter">
      {/* Header & Result Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
            <span className={`font-medium ${sysMeta.textClass}`}>{sysMeta.label}</span>
            <span aria-hidden="true">·</span>
            <span>{sp.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{result.config.tankVolumeM3} m³</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{result.computedAt}</span>
          </div>
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-ink text-balance">
            {result.config.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            aria-label="Choisir un résultat simulé"
            value={result.config.id}
            onChange={(e) => onSelectResult(e.target.value)}
            className="min-h-[40px] rounded-full border border-hairline-strong bg-surface px-4 pr-8 text-xs font-medium text-ink focus:border-biofloc focus:outline-none"
          >
            {allResults.map((r) => (
              <option key={r.config.id} value={r.config.id}>
                {r.config.name} ({SYSTEM_META[r.config.system].shortLabel})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onToggleCompare(result.config.id)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              isCompared
                ? 'bg-biofloc-soft border-biofloc text-biofloc'
                : 'bg-surface border-hairline-strong text-ink hover:bg-surface-muted'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isCompared ? 'Sélectionné' : 'Comparer'}</span>
          </button>

          <button
            type="button"
            onClick={onEditScenario}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-surface hover:bg-surface-muted px-4 text-xs font-medium text-ink transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Régler</span>
          </button>
        </div>
      </div>

      {/* Key Cycle Strip — quiet hairline layout, zero nested card clutter */}
      <div className="galet-lg bg-surface border border-hairline surface-elevated p-5 sm:p-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-y-5 gap-x-6 items-start">
          <div>
            <span className="font-mono text-[11px] text-ink-faint block">Biomasse récoltée</span>
            <span className="font-headline italic font-semibold text-3xl text-ink tabular-nums">
              {formatFrNumber(result.finalBiomassKg)} kg
            </span>
            <span className="block text-xs text-ink-soft font-mono tabular-nums mt-0.5">
              {formatFrNumber(result.finalDensityKgM3, 1)} kg/m³
            </span>
          </div>

          <div>
            <span className="font-mono text-[11px] text-ink-faint block">FCR réalisé</span>
            <span className="font-headline italic font-semibold text-3xl text-biofloc tabular-nums">
              {formatFrNumber(result.realizedFcr, 2)}
            </span>
            <span className="block text-xs text-ink-soft font-mono tabular-nums mt-0.5">
              {formatFrNumber(result.totalFeedKg)} kg aliment
            </span>
          </div>

          <div>
            <span className="font-mono text-[11px] text-ink-faint block">Marge nette</span>
            <span
              className={`font-headline italic font-semibold text-3xl tabular-nums ${
                result.economics.netMarginEur >= 0 ? 'text-etang' : 'text-danger'
              }`}
            >
              {formatFrNumber(result.economics.netMarginEur)} €
            </span>
            <span className="block text-xs text-ink-soft font-mono tabular-nums mt-0.5">
              ROI {formatFrNumber(result.economics.roiPct, 0)} %
            </span>
          </div>

          <div>
            <span className="font-mono text-[11px] text-ink-faint block">O₂ minimal / NH₃ max</span>
            <span className="font-headline italic font-semibold text-3xl text-ink tabular-nums">
              {formatFrNumber(result.minDoMgL, 1)} <span className="text-base font-mono not-italic text-ink-soft">mg/L</span>
            </span>
            <span className="block text-xs text-ink-soft font-mono tabular-nums mt-0.5">
              NH₃ : {formatFrNumber(result.peakNh3MgL, 3)} mg/L
            </span>
          </div>

          <div className="col-span-2 lg:col-span-1 flex lg:flex-col items-center lg:items-end justify-between gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-hairline">
            <StatusBadgeText
              status={result.overallStatus}
              label={
                result.overallStatus === 'urgence'
                  ? 'Action requise'
                  : result.overallStatus === 'vigilance'
                    ? 'Points de vigilance'
                    : 'Cycle maîtrisé'
              }
            />
            <button
              type="button"
              onClick={onOpenJournal}
              className="inline-flex items-center gap-1 text-xs font-medium text-biofloc hover:underline whitespace-nowrap"
            >
              <span>Journal d’actions</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Contextual alert strip when NH3 peak exceeds threshold */}
      {hasAmmoniaIssue && (
        <button
          type="button"
          role="alert"
          onClick={onOpenAmmoniaProtocol}
          className="w-full text-left flex items-center justify-between gap-3 rounded-2xl bg-urgence hover:opacity-95 text-white px-5 py-3.5 transition-opacity"
        >
          <span className="flex items-center gap-2.5 text-sm">
            <span className="text-xs leading-none shrink-0" aria-hidden="true">■</span>
            <span>
              <strong className="font-semibold">Vigilance ammoniac.</strong> Pic NH₃ estimé à{' '}
              {formatFrNumber(result.peakNh3MgL, 3)} mg/L. Ouvrir le protocole de purge.
            </span>
          </span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      )}

      {/* 6-Tab Scientific Underline Navigation */}
      <div className="border-b border-hairline overflow-x-auto bft-tabs-scroll -mx-5 px-5 sm:mx-0 sm:px-0">
        <div className="flex items-center gap-6 min-w-max" role="tablist" aria-label="Sections des résultats">
          {SUB_TABS.map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(t.id)}
                className={`relative py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? `${t.activeTextClass} font-semibold`
                    : `text-ink-soft ${t.hoverTextClass}`
                }`}
              >
                {t.label}
                {active && (
                  <span className={`absolute left-0 right-0 bottom-0 h-[2.5px] ${t.barClass} rounded-full`} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-Tab Content */}
      <div key={subTab} className="animate-stage-enter">
        {subTab === 'croissance' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 galet-lg bg-surface border border-hairline p-5 sm:p-6">
              <AtlasChart
                title="Comment évoluent la biomasse et l’aliment cumulé ?"
                subtitle={`Cycle de ${result.config.cycleDays} jours · Gain moyen ${formatFrNumber(result.avgDailyGainG, 2)} g/jour · Bande ±6 % (variabilité biologique)`}
                summary={`À la récolte (J${result.config.cycleDays}), la biomasse atteint ${formatFrNumber(result.finalBiomassKg)} kg pour ${formatFrNumber(result.totalFeedKg)} kg d’aliment (FCR ${formatFrNumber(result.realizedFcr, 2)}).`}
                scaleMode="zero"
                yUnit="kg"
                source={chartSource}
                updatedAt={chartUpdated}
                annotations={[
                  {
                    x: result.config.cycleDays,
                    label: `Récolte ${formatFrNumber(result.finalBiomassKg)} kg`,
                    color: primaryColor,
                  },
                ]}
                series={[
                  {
                    id: 'bio',
                    code: 'A',
                    label: 'Biomasse',
                    unit: 'kg',
                    color: primaryColor,
                    fillArea: true,
                    points: result.dailySeries.map((p) => ({
                      x: p.day,
                      y: p.biomassKg,
                      low: Math.round(p.biomassKg * 0.94),
                      high: Math.round(p.biomassKg * 1.06),
                    })),
                  },
                  {
                    id: 'feed',
                    code: 'B',
                    label: 'Aliment cumulé',
                    unit: 'kg',
                    color: accentColor,
                    dashed: true,
                    points: result.dailySeries.map((p) => ({ x: p.day, y: p.cumulFeedKg })),
                  },
                ]}
              />
            </div>

            <div className="lg:col-span-4 galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-5">
              <AtlasChart
                title="Quel poids moyen par poisson ?"
                height={186}
                scaleMode="zero"
                yUnit="g"
                source={chartSource}
                updatedAt={chartUpdated}
                showTableToggle={false}
                series={[
                  {
                    id: 'w',
                    label: 'Poids moyen',
                    unit: 'g',
                    color: inkLine,
                    fillArea: true,
                    points: result.dailySeries.map((p) => ({
                      x: p.day,
                      y: p.individualWeightG,
                      low: Math.round(p.individualWeightG * 0.93),
                      high: Math.round(p.individualWeightG * 1.07),
                    })),
                  },
                ]}
              />
              <div className="pt-3 border-t border-hairline flex flex-col gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-soft">Effectif initial</span>
                  <span className="font-mono text-ink tabular-nums">
                    {formatFrNumber(result.initialFishCount)} sujets
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-soft">Effectif récolté</span>
                  <span className="font-mono text-ink tabular-nums">
                    {formatFrNumber(result.survivingFishCount)} sujets ({result.config.survivalRatePct} %)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-soft">Poids initial → cible</span>
                  <span className="font-mono text-ink tabular-nums">
                    {result.config.initialWeightG} g → {result.config.targetWeightG} g
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {subTab === 'eau' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="lg:col-span-2 galet-lg bg-surface border border-hairline p-5 sm:p-6">
              <AtlasChart
                title="Quand survient le pic d’azote (TAN et NO₂⁻) ?"
                subtitle="Transition nitrifiante attendue · Bande ±10 % d’incertitude de mesure"
                summary={
                  peakTanPoint
                    ? `Pic TAN estimé à ${formatFrNumber(result.peakTanMgL, 2)} mg/L vers le jour ${peakTanPoint.day}. Le seuil de vigilance est fixé à 1,5 mg/L.`
                    : 'Aucune donnée TAN disponible pour ce scénario.'
                }
                scaleMode="zero"
                yUnit="mg/L"
                yDecimals={2}
                source={chartSource}
                updatedAt={chartUpdated}
                threshold={{ value: 1.5, label: 'Seuil vigilance TAN (1,5)', color: warnColor }}
                annotations={
                  peakTanPoint
                    ? [
                        {
                          x: peakTanPoint.day,
                          label: `Pic TAN J${peakTanPoint.day}`,
                          color: accentColor,
                        },
                      ]
                    : undefined
                }
                series={[
                  {
                    id: 'tan',
                    code: 'A',
                    label: 'TAN total',
                    unit: 'mg/L',
                    color: accentColor,
                    decimals: 2,
                    points: result.dailySeries.map((p) => ({
                      x: p.day,
                      y: p.tanMgL,
                      low: Math.max(0, p.tanMgL * 0.9),
                      high: p.tanMgL * 1.1,
                    })),
                  },
                  {
                    id: 'no2',
                    code: 'B',
                    label: 'NO₂⁻',
                    unit: 'mg/L',
                    color: warnColor,
                    dashed: true,
                    decimals: 2,
                    points: result.dailySeries.map((p) => ({ x: p.day, y: p.no2MgL })),
                  },
                ]}
              />
            </div>

            <div className="galet-lg bg-surface border border-hairline p-5 sm:p-6">
              <AtlasChart
                title="L’oxygène dissous reste-t-il au-dessus de 5 mg/L ?"
                subtitle="Échelle resserrée sur la variation réelle · Bande ±0,3 mg/L"
                summary={
                  minDoPoint
                    ? `Minimum prévu à ${formatFrNumber(result.minDoMgL, 1)} mg/L au jour ${minDoPoint.day}.`
                    : 'Aucune donnée d’oxygène dissous disponible pour ce scénario.'
                }
                scaleMode="tight"
                yUnit="mg/L"
                yDecimals={1}
                source={chartSource}
                updatedAt={chartUpdated}
                threshold={{ value: 5.0, label: 'Seuil DO sûr (5,0 mg/L)', color: dangerColor }}
                annotations={
                  minDoPoint
                    ? [
                        {
                          x: minDoPoint.day,
                          label: `Min ${formatFrNumber(minDoPoint.doMgL, 1)}`,
                          color: dangerColor,
                        },
                      ]
                    : undefined
                }
                series={[
                  {
                    id: 'do',
                    label: 'Oxygène dissous (DO)',
                    unit: 'mg/L',
                    color: primaryColor,
                    fillArea: true,
                    decimals: 1,
                    points: result.dailySeries.map((p) => ({
                      x: p.day,
                      y: p.doMgL,
                      low: Math.max(0, p.doMgL - 0.3),
                      high: p.doMgL + 0.3,
                    })),
                  },
                ]}
              />
            </div>

            <div className="galet-lg bg-surface border border-hairline p-5 sm:p-6">
              <AtlasChart
                title="Le pH reste-t-il stable autour de la cible ?"
                subtitle="Axe séparé de l’oxygène (grandeur sans unité) · Échelle resserrée"
                summary={`pH maintenu autour de la cible ${formatFrNumber(result.config.targetPh, 1)} (zone optimale nitrification : 6,8 à 7,8).`}
                scaleMode="tight"
                yDecimals={2}
                source={chartSource}
                updatedAt={chartUpdated}
                threshold={{ value: 7.8, label: 'Limite haute (7,8)', color: warnColor }}
                series={[
                  {
                    id: 'ph',
                    label: 'pH de l’eau',
                    unit: '',
                    color: inkLine,
                    decimals: 2,
                    points: result.dailySeries.map((p) => ({
                      x: p.day,
                      y: p.ph,
                      low: p.ph - 0.1,
                      high: p.ph + 0.1,
                    })),
                  },
                ]}
              />
            </div>

            <div className="lg:col-span-2 galet-lg bg-surface border border-hairline p-5 sm:p-6">
              <AtlasChart
                title="Quelle charge en matières en suspension (TSS) ?"
                subtitle={
                  result.config.system === 'biofloc'
                    ? 'Plage optimale biofloc : 200 à 500 mg/L TSS (≈ 15 à 35 mL/L cône d’Imhoff)'
                    : 'Charge particulaire simulée au fil du cycle'
                }
                scaleMode="zero"
                yUnit="mg/L"
                source={chartSource}
                updatedAt={chartUpdated}
                threshold={
                  result.config.system === 'biofloc'
                    ? { value: 500, label: 'Seuil clarificateur (500 mg/L)', color: warnColor }
                    : undefined
                }
                series={[
                  {
                    id: 'tss',
                    label: 'TSS',
                    unit: 'mg/L',
                    color: primaryColor,
                    fillArea: true,
                    points: result.dailySeries.map((p) => ({ x: p.day, y: p.tssMgL })),
                  },
                ]}
              />
            </div>
          </div>
        )}

        {subTab === 'gaz' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 galet-lg bg-surface border border-hairline p-5 sm:p-6">
              <AtlasChart
                title="Quelle demande en oxygène face au CO₂ rejeté ?"
                subtitle="Cumul respiration des poissons et activité bactérienne"
                scaleMode="zero"
                yUnit="kg/j"
                yDecimals={2}
                source={chartSource}
                updatedAt={chartUpdated}
                series={[
                  {
                    id: 'o2',
                    code: 'A',
                    label: 'Demande O₂',
                    unit: 'kg/j',
                    color: primaryColor,
                    decimals: 2,
                    points: result.dailySeries.map((p) => ({ x: p.day, y: p.o2DemandKgDay })),
                  },
                  {
                    id: 'co2',
                    code: 'B',
                    label: 'CO₂ produit',
                    unit: 'kg/j',
                    color: accentColor,
                    dashed: true,
                    decimals: 2,
                    points: result.dailySeries.map((p) => ({ x: p.day, y: p.co2ProducedKgDay })),
                  },
                ]}
              />
            </div>

            <div className="lg:col-span-4 galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-5">
              <AtlasChart
                title="Quelle consommation électrique par jour ?"
                height={186}
                scaleMode="zero"
                yUnit="kWh/j"
                yDecimals={1}
                source={chartSource}
                updatedAt={chartUpdated}
                showTableToggle={false}
                series={[
                  {
                    id: 'kwh',
                    label: 'Énergie',
                    unit: 'kWh/j',
                    color: inkLine,
                    fillArea: true,
                    decimals: 1,
                    points: result.dailySeries.map((p) => ({ x: p.day, y: p.energyKwhDay })),
                  },
                ]}
              />
              <div className="pt-3 border-t border-hairline flex flex-col gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-soft">Énergie totale cycle</span>
                  <span className="font-mono text-ink tabular-nums">
                    {formatFrNumber(result.balance.energyTotalKwh)} kWh
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-soft">Intensité énergétique</span>
                  <span className="font-mono text-ink tabular-nums">
                    {formatFrNumber(result.balance.energyPerKgFishKwh, 2)} kWh/kg
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-soft">Coût électrique</span>
                  <span className="font-mono text-ink tabular-nums">
                    {formatFrNumber(result.economics.electricityCostEur)} €
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {subTab === 'bilans' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="galet-lg bg-surface border border-hairline p-5 sm:p-6">
              <BarresHorizontales
                title="Où part l’azote alimentaire ?"
                subtitle="Répartition de l’azote issu des protéines"
                totalLabel={`${formatFrNumber(result.balance.nitrogenFeedKg, 1)} kg N apportés`}
                maxValue={result.balance.nitrogenFeedKg}
                source={chartSource}
                updatedAt={chartUpdated}
                items={[
                  {
                    id: 'n-ret',
                    code: 'A',
                    label: 'Retenu dans la chair',
                    value: result.balance.nitrogenRetainedKg,
                    valueLabel: `${formatFrNumber(result.balance.nitrogenRetainedKg, 1)} kg`,
                    color: primaryColor,
                  },
                  {
                    id: 'n-floc',
                    code: 'B',
                    label: 'Eau & floc / boues',
                    value: result.balance.nitrogenWaterSludgeKg,
                    valueLabel: `${formatFrNumber(result.balance.nitrogenWaterSludgeKg, 1)} kg`,
                    color: accentColor,
                  },
                  {
                    id: 'n-vol',
                    code: 'C',
                    label: 'Dégazé / volatilisé',
                    value: result.balance.nitrogenVolatilizedKg,
                    valueLabel: `${formatFrNumber(result.balance.nitrogenVolatilizedKg, 1)} kg`,
                    color: isDark ? '#AEC264' : '#5C6B2A',
                  },
                ]}
              />
            </div>

            <div className="galet-lg bg-surface border border-hairline p-5 sm:p-6">
              <BarresHorizontales
                title="D’où vient et où part le carbone ?"
                subtitle="Aliment, mélasse et respiration CO₂"
                totalLabel={`${formatFrNumber(result.balance.carbonFeedKg + result.balance.carbonMolassesKg)} kg C entrants`}
                source={chartSource}
                updatedAt={chartUpdated}
                items={[
                  {
                    id: 'c-feed',
                    code: 'A',
                    label: 'Aliment',
                    value: result.balance.carbonFeedKg,
                    valueLabel: `${formatFrNumber(result.balance.carbonFeedKg)} kg`,
                    color: primaryColor,
                  },
                  {
                    id: 'c-mol',
                    code: 'B',
                    label: 'Mélasse (ratio C:N)',
                    value: result.balance.carbonMolassesKg,
                    valueLabel: `${formatFrNumber(result.balance.carbonMolassesKg)} kg`,
                    color: accentColor,
                  },
                  {
                    id: 'c-co2',
                    code: 'C',
                    label: 'Respiré en CO₂',
                    value: result.balance.carbonRespiredCo2Kg,
                    valueLabel: `${formatFrNumber(result.balance.carbonRespiredCo2Kg)} kg`,
                    color: isDark ? '#72B1DA' : '#285C7E',
                  },
                ]}
              />
            </div>

            <div className="galet-lg bg-surface border border-hairline p-5 sm:p-6">
              <BarresHorizontales
                title="Quelle empreinte par kg produit ?"
                subtitle="Barres normalisées sur 100 % · valeurs réelles affichées"
                totalLabel={`${formatFrNumber(result.balance.waterTotalM3)} m³ d’eau totale`}
                maxValue={100}
                source={chartSource}
                updatedAt={chartUpdated}
                items={[
                  {
                    id: 'e-eau',
                    code: 'A',
                    label: 'Eau / kg produit',
                    value: Math.min(100, result.balance.waterPerKgFishM3 * 40),
                    valueLabel: `${formatFrNumber(result.balance.waterPerKgFishM3, 2)} m³/kg`,
                    color: isDark ? '#72B1DA' : '#285C7E',
                  },
                  {
                    id: 'e-p',
                    code: 'B',
                    label: 'Phosphore retenu',
                    value: Math.min(
                      100,
                      (result.balance.phosphorusRetainedKg /
                        Math.max(0.1, result.balance.phosphorusFeedKg)) *
                        100
                    ),
                    valueLabel: `${formatFrNumber(result.balance.phosphorusRetainedKg, 1)} / ${formatFrNumber(result.balance.phosphorusFeedKg, 1)} kg`,
                    color: isDark ? '#AEC264' : '#5C6B2A',
                  },
                  {
                    id: 'e-kwh',
                    code: 'C',
                    label: 'Énergie / kg produit',
                    value: Math.min(100, result.balance.energyPerKgFishKwh * 8),
                    valueLabel: `${formatFrNumber(result.balance.energyPerKgFishKwh, 2)} kWh/kg`,
                    color: accentColor,
                  },
                ]}
              />
            </div>
          </div>
        )}

        {subTab === 'economie' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-headline font-semibold text-lg text-ink">
                    Quels postes pèsent le plus dans le cycle ?
                  </h2>
                  <p className="text-xs text-ink-soft mt-0.5">
                    Répartition des charges · axe cumulé à 100 %
                  </p>
                </div>
                <span className="font-mono text-sm font-medium text-ink tabular-nums shrink-0">
                  {formatFrNumber(result.economics.totalCostEur)} € total
                </span>
              </div>

              {/* Stacked horizontal bar with direct letter codes & WCAG AA contrast */}
              <div
                className="w-full h-7 rounded-full overflow-hidden flex bg-surface-muted"
                role="img"
                aria-label={`Répartition des coûts : ${result.economics.costBreakdown.map((item, idx) => `${String.fromCharCode(65 + idx)} ${item.label} ${item.pct} %`).join(', ')}`}
              >
                {result.economics.costBreakdown.map((item, idx) => {
                  const code = String.fromCharCode(65 + idx);
                  const isLightSwatch = item.color.toUpperCase() === '#D8C79A';
                  return (
                    <div
                      key={item.label}
                      title={`${code} · ${item.label} : ${formatFrNumber(item.valueEur)} € (${item.pct} %)`}
                      style={{
                        width: `${Math.max(2, item.pct)}%`,
                        backgroundColor: item.color,
                        color: isLightSwatch ? '#231B00' : '#FFFFFF',
                      }}
                      className="h-full flex items-center justify-center font-mono text-[10px] font-bold select-none"
                    >
                      {item.pct >= 9 ? code : ''}
                    </div>
                  );
                })}
              </div>

              <div className="divide-y divide-hairline">
                {result.economics.costBreakdown.map((item, idx) => {
                  const code = String.fromCharCode(65 + idx);
                  const isLightSwatch = item.color.toUpperCase() === '#D8C79A';
                  return (
                    <div key={item.label} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <span className="inline-flex items-center gap-2.5 text-ink min-w-0">
                        <span
                          className="w-5 h-5 rounded-md font-mono text-[10px] font-bold inline-flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: item.color,
                            color: isLightSwatch ? '#231B00' : '#FFFFFF',
                          }}
                          aria-hidden="true"
                        >
                          {code}
                        </span>
                        <span className="break-words">{item.label}</span>
                      </span>
                      <div className="flex items-center gap-4 font-mono tabular-nums shrink-0">
                        <span className="text-xs text-ink-faint">{item.pct} %</span>
                        <span className="font-medium text-ink w-20 text-right">
                          {formatFrNumber(item.valueEur)} €
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="font-mono text-[11px] text-ink-faint pt-1">
                Source : {chartSource} · Mis à jour : {chartUpdated}
              </p>
            </div>

            <div className="lg:col-span-5 galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-headline font-semibold text-lg text-ink">Compte d’exploitation</h2>
              <dl className="divide-y divide-hairline text-sm">
                <EconRow label="Chiffre d’affaires" value={`${formatFrNumber(result.economics.revenueEur)} €`} strong />
                <EconRow label="Total des charges" value={`− ${formatFrNumber(result.economics.totalCostEur)} €`} />
                <EconRow
                  label="Marge nette du cycle"
                  value={`${formatFrNumber(result.economics.netMarginEur)} €`}
                  highlight={result.economics.netMarginEur >= 0 ? 'good' : 'bad'}
                />
                <EconRow
                  label="Marge par kg récolté"
                  value={`${formatFrNumber(result.economics.marginPerKgEur, 2)} €/kg`}
                />
                <EconRow
                  label="Prix seuil de rentabilité"
                  value={`${formatFrNumber(result.economics.breakEvenPriceEurKg, 2)} €/kg`}
                />
                <EconRow
                  label="Retour sur coûts (ROI)"
                  value={`${formatFrNumber(result.economics.roiPct, 1)} %`}
                />
              </dl>
            </div>
          </div>
        )}

        {subTab === 'audit' && (
          <div className="galet-lg bg-surface border border-hairline overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-hairline bg-surface-muted/60 font-mono text-[11px] text-ink-faint">
                    <th className="py-3 px-5 font-medium">Critère technique</th>
                    <th className="py-3 px-3 font-medium">Valeur simulée</th>
                    <th className="py-3 px-3 font-medium">Repère cible</th>
                    <th className="py-3 px-3 font-medium">Diagnostic</th>
                    <th className="py-3 px-5 font-medium">Recommandation terrain</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-sm">
                  {result.auditChecks.map((check) => (
                    <tr key={check.id} className="align-top hover:bg-surface-muted/35 transition-colors">
                      <td className="py-4 px-5 font-medium text-ink whitespace-nowrap">
                        {check.criterion}
                      </td>
                      <td className="py-4 px-3 font-mono font-medium text-ink tabular-nums whitespace-nowrap">
                        {check.valueLabel}
                      </td>
                      <td className="py-4 px-3 font-mono text-xs text-ink-faint tabular-nums whitespace-nowrap">
                        {check.targetLabel}
                      </td>
                      <td className="py-4 px-3">
                        <StatusBadgeText status={check.status} compact />
                      </td>
                      <td className="py-4 px-5 text-xs text-ink-soft leading-relaxed max-w-sm">
                        {check.recommendation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function EconRow({
  label,
  value,
  strong,
  highlight,
}: {
  label: string;
  value: string;
  strong?: boolean;
  highlight?: 'good' | 'bad';
}) {
  return (
    <div className="py-3 flex items-center justify-between gap-4">
      <dt className={strong ? 'font-semibold text-ink' : 'text-ink-soft'}>{label}</dt>
      <dd
        className={`font-mono tabular-nums ${
          highlight === 'good'
            ? 'font-semibold text-etang text-base'
            : highlight === 'bad'
              ? 'font-semibold text-danger text-base'
              : strong
                ? 'font-semibold text-ink'
                : 'text-ink'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
