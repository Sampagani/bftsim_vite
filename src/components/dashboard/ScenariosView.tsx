import { Play, Copy, Trash2, Check, Layers, Plus } from 'lucide-react';
import { formatFrNumber } from '../../data/biofloc';
import {
  SPECIES_SPECS,
  SYSTEM_META,
  runSimulation,
  type ProductionSystem,
  type ScenarioConfig,
  type SimulationResult,
  type SpeciesId,
} from '../../data/simulationEngine';
import { StatusBadgeText } from './StatusBadgeText';

interface ScenariosViewProps {
  scenarios: ScenarioConfig[];
  activeScenarioId: string;
  draft: ScenarioConfig;
  comparedIds: string[];
  resultsById: Record<string, SimulationResult>;
  onSelectScenario: (id: string) => void;
  onUpdateDraft: (next: ScenarioConfig) => void;
  onRunSimulation: () => void;
  onDuplicateScenario: () => void;
  onCreateNewScenario: () => void;
  onDeleteScenario: (id: string) => void;
  onToggleCompare: (id: string) => void;
}

export function ScenariosView({
  scenarios,
  activeScenarioId,
  draft,
  comparedIds,
  resultsById,
  onSelectScenario,
  onUpdateDraft,
  onRunSimulation,
  onDuplicateScenario,
  onCreateNewScenario,
  onDeleteScenario,
  onToggleCompare,
}: ScenariosViewProps) {
  const preview = runSimulation(draft);
  const sysMeta = SYSTEM_META[draft.system];

  const update = <K extends keyof ScenarioConfig>(key: K, value: ScenarioConfig[K]) => {
    onUpdateDraft({ ...draft, [key]: value });
  };

  const switchSystem = (system: ProductionSystem) => {
    const species = SPECIES_SPECS[draft.speciesId];
    const nextVolume = system === 'etang' ? Math.max(draft.tankVolumeM3, 180) : 25;
    const targetDensityKg = Math.min(species.maxDensityKgM3[system] * 0.85, system === 'etang' ? 4.2 : system === 'ras' ? 42 : 27);
    const nextDensity = Math.max(
      2,
      Math.round((targetDensityKg * 1000) / Math.max(10, draft.targetWeightG * (draft.survivalRatePct / 100)))
    );
    onUpdateDraft({
      ...draft,
      system,
      tankVolumeM3: nextVolume,
      stockingDensityPerM3: nextDensity,
      carbonPriceEurKg: system === 'biofloc' ? 0.48 : 0,
    });
  };

  const switchSpecies = (speciesId: SpeciesId) => {
    const sp = SPECIES_SPECS[speciesId];
    onUpdateDraft({
      ...draft,
      speciesId,
      targetWeightG: sp.defaultTargetWeightG,
      targetFcr: sp.baseFcr,
      salePriceEurKg: sp.defaultPriceEurKg,
      fingerlingPriceEur: sp.defaultFingerlingCostEur,
      tempC: sp.optTempC,
    });
  };

  return (
    <div className="flex flex-col gap-6 animate-stage-enter">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-ink-faint">Atelier de configuration</p>
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-ink mt-0.5 text-balance">
            Scénarios, aliments et prix
          </h1>
        </div>
        <div className="flex items-center flex-nowrap sm:flex-wrap gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onCreateNewScenario}
            aria-label="Nouveau scénario"
            title="Nouveau"
            className="w-[42px] h-[42px] sm:w-auto sm:h-auto sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-hairline-strong bg-surface hover:bg-surface-muted px-0 sm:px-4 sm:py-1.5 text-xs font-medium text-ink transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Nouveau</span>
          </button>
          <button
            type="button"
            onClick={onDuplicateScenario}
            aria-label="Dupliquer le scénario"
            title="Dupliquer"
            className="w-[42px] h-[42px] sm:w-auto sm:h-auto sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-hairline-strong bg-surface hover:bg-surface-muted px-0 sm:px-4 sm:py-1.5 text-xs font-medium text-ink transition-colors whitespace-nowrap shrink-0"
          >
            <Copy className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Dupliquer</span>
          </button>
          <button
            type="button"
            onClick={onRunSimulation}
            className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover text-white px-5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Lancer la simulation</span>
          </button>
        </div>
      </div>

      {/* Saved Scenario Shelf (Horizontal crisp selector strip) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {scenarios.map((sc) => {
          const isSelected = sc.id === activeScenarioId;
          const isCompared = comparedIds.includes(sc.id);
          const meta = SYSTEM_META[sc.system];
          const res = resultsById[sc.id];
          return (
            <div
              key={sc.id}
              className={`galet-md p-4 border transition-colors flex flex-col gap-2.5 ${
                isSelected
                  ? 'bg-surface border-ink surface-elevated'
                  : 'bg-surface/75 border-hairline hover:border-hairline-strong'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className="text-left flex flex-col gap-1 min-w-0"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-medium ${meta.textClass}`}>{meta.shortLabel}</span>
                  <span className="font-mono text-ink-faint">{sc.createdAt}</span>
                </div>
                <p className="font-headline font-semibold text-[15px] text-ink leading-snug truncate">
                  {sc.name}
                </p>
                {res && (
                  <p className="font-mono text-xs text-ink-soft tabular-nums">
                    {formatFrNumber(res.finalBiomassKg)} kg · FCR {formatFrNumber(res.realizedFcr, 2)} ·{' '}
                    {formatFrNumber(res.economics.netMarginEur)} €
                  </p>
                )}
              </button>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline/70">
                <button
                  type="button"
                  onClick={() => onToggleCompare(sc.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    isCompared ? 'text-biofloc' : 'text-ink-faint hover:text-ink'
                  }`}
                >
                  {isCompared ? <Check className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
                  <span>{isCompared ? 'Dans comparaison' : 'Comparer'}</span>
                </button>

                {scenarios.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteScenario(sc.id)}
                    aria-label={`Supprimer ${sc.name}`}
                    className="p-1 rounded text-ink-faint hover:text-danger transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Left Configurator Form | Right Live Atlas Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Identity & Production System */}
          <section className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-soft">Nom du scénario</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => update('name', e.target.value)}
                  className="min-h-[44px] rounded-xl border border-hairline bg-canvas px-3.5 text-sm font-medium text-ink focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-soft">Espèce élevée</span>
                <select
                  value={draft.speciesId}
                  onChange={(e) => switchSpecies(e.target.value as SpeciesId)}
                  className="min-h-[44px] rounded-xl border border-hairline bg-canvas px-3.5 text-sm font-medium text-ink focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
                >
                  {Object.values(SPECIES_SPECS).map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name} ({sp.latin})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* System Segmented Selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-ink-soft">Système de production</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['biofloc', 'etang', 'ras'] as ProductionSystem[]).map((sysId) => {
                  const meta = SYSTEM_META[sysId];
                  const active = draft.system === sysId;
                  return (
                    <button
                      key={sysId}
                      type="button"
                      onClick={() => switchSystem(sysId)}
                      className={`text-left rounded-2xl p-3.5 border transition-colors ${
                        active
                          ? `${meta.softClass} border-current ${meta.textClass}`
                          : 'bg-canvas border-hairline text-ink hover:border-hairline-strong'
                      }`}
                    >
                      <span className="text-sm font-semibold block">{meta.label}</span>
                      <span className="text-xs text-ink-soft block mt-0.5 leading-snug">
                        {meta.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Basin & Cycle Sliders */}
          <section className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-5">
            <h2 className="font-headline font-semibold text-lg text-ink">
              Dimensionnement &amp; cycle biologique
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
              <SliderField
                id="sc-vol"
                label="Volume utile"
                value={draft.tankVolumeM3}
                min={5}
                max={300}
                step={5}
                display={`${formatFrNumber(draft.tankVolumeM3)} m³`}
                onChange={(v) => update('tankVolumeM3', v)}
              />
              <SliderField
                id="sc-dens"
                label="Densité initiale"
                value={draft.stockingDensityPerM3}
                min={2}
                max={160}
                step={1}
                display={`${formatFrNumber(draft.stockingDensityPerM3)} sujets/m³`}
                onChange={(v) => update('stockingDensityPerM3', v)}
              />
              <SliderField
                id="sc-target-w"
                label="Poids cible à la récolte"
                value={draft.targetWeightG}
                min={15}
                max={1200}
                step={5}
                display={`${formatFrNumber(draft.targetWeightG)} g`}
                onChange={(v) => update('targetWeightG', v)}
              />
              <SliderField
                id="sc-surv"
                label="Taux de survie attendu"
                value={draft.survivalRatePct}
                min={55}
                max={98}
                step={1}
                display={`${formatFrNumber(draft.survivalRatePct)} %`}
                onChange={(v) => update('survivalRatePct', v)}
              />
              <SliderField
                id="sc-days"
                label="Durée du cycle"
                value={draft.cycleDays}
                min={80}
                max={260}
                step={5}
                display={`${formatFrNumber(draft.cycleDays)} jours`}
                onChange={(v) => update('cycleDays', v)}
              />
              <SliderField
                id="sc-temp"
                label="Température moyenne"
                value={draft.tempC}
                min={20}
                max={33}
                step={0.5}
                display={`${formatFrNumber(draft.tempC, 1)} °C`}
                onChange={(v) => update('tempC', v)}
              />
            </div>
          </section>

          {/* Feed & Pricing */}
          <section className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-5">
            <h2 className="font-headline font-semibold text-lg text-ink">
              Aliments, intrants et prix
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-medium text-ink-soft">Référence aliment</span>
                <input
                  type="text"
                  value={draft.feedName}
                  onChange={(e) => update('feedName', e.target.value)}
                  className="min-h-[42px] rounded-xl border border-hairline bg-canvas px-3 text-sm text-ink focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
                />
              </label>
              <NumField
                label="Protéines (%)"
                value={draft.feedProteinPct}
                step="1"
                onChange={(v) => update('feedProteinPct', Math.min(55, Math.max(15, v)))}
              />
              <NumField
                label="FCR visé"
                value={draft.targetFcr}
                step="0.02"
                onChange={(v) => update('targetFcr', Math.max(0.8, v))}
              />
              <NumField
                label="Prix aliment (€/kg)"
                value={draft.feedPriceEurKg}
                step="0.05"
                onChange={(v) => update('feedPriceEurKg', Math.max(0.2, v))}
              />
              <NumField
                label="Prix de vente (€/kg)"
                value={draft.salePriceEurKg}
                step="0.1"
                onChange={(v) => update('salePriceEurKg', Math.max(0.5, v))}
              />
              <NumField
                label="Coût alevin (€/u)"
                value={draft.fingerlingPriceEur}
                step="0.01"
                onChange={(v) => update('fingerlingPriceEur', Math.max(0.01, v))}
              />
              <NumField
                label="Électricité (€/kWh)"
                value={draft.electricityPriceEurKwh}
                step="0.01"
                onChange={(v) => update('electricityPriceEurKwh', Math.max(0.02, v))}
              />
              <NumField
                label="Main-d’œuvre (€/mois)"
                value={draft.laborMonthlyEur}
                step="10"
                onChange={(v) => update('laborMonthlyEur', Math.max(0, v))}
              />
            </div>
          </section>
        </div>

        {/* Right Live Preview Summary (sticky on desktop) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 flex flex-col gap-4">
          <div className="galet-lg bg-surface border border-hairline surface-elevated p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className={`text-xs font-medium ${sysMeta.textClass}`}>
                  Aperçu instantané · {sysMeta.shortLabel}
                </span>
                <h2 className="font-headline font-semibold text-xl text-ink mt-0.5 leading-tight">
                  {draft.name || 'Scénario sans titre'}
                </h2>
              </div>
              <StatusBadgeText status={preview.overallStatus} compact />
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 border-y border-hairline">
              <div>
                <span className="font-mono text-[11px] text-ink-faint block">Biomasse finale</span>
                <span className="font-headline italic font-semibold text-2xl text-ink tabular-nums">
                  {formatFrNumber(preview.finalBiomassKg)} kg
                </span>
              </div>
              <div>
                <span className="font-mono text-[11px] text-ink-faint block">FCR estimé</span>
                <span className="font-headline italic font-semibold text-2xl text-biofloc tabular-nums">
                  {formatFrNumber(preview.realizedFcr, 2)}
                </span>
              </div>
              <div>
                <span className="font-mono text-[11px] text-ink-faint block">Marge nette</span>
                <span
                  className={`font-headline italic font-semibold text-2xl tabular-nums ${
                    preview.economics.netMarginEur >= 0 ? 'text-etang' : 'text-danger'
                  }`}
                >
                  {formatFrNumber(preview.economics.netMarginEur)} €
                </span>
              </div>
              <div>
                <span className="font-mono text-[11px] text-ink-faint block">Seuil rentable</span>
                <span className="font-headline italic font-semibold text-2xl text-ink tabular-nums">
                  {formatFrNumber(preview.economics.breakEvenPriceEurKg, 2)} €
                </span>
              </div>
            </div>

            <dl className="flex flex-col gap-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Charge finale</dt>
                <dd className="font-mono text-ink tabular-nums">
                  {formatFrNumber(preview.finalDensityKgM3, 1)} kg/m³
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Aliment cumulé</dt>
                <dd className="font-mono text-ink tabular-nums">
                  {formatFrNumber(preview.totalFeedKg)} kg
                </dd>
              </div>
              {draft.system === 'biofloc' && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Mélasse estimée (C:N)</dt>
                  <dd className="font-mono text-ink tabular-nums">
                    {formatFrNumber(preview.totalMolassesKg)} kg
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-soft">Eau consommée</dt>
                <dd className="font-mono text-ink tabular-nums">
                  {formatFrNumber(preview.balance.waterTotalM3)} m³ ({formatFrNumber(preview.balance.waterPerKgFishM3, 2)} /kg)
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">O₂ minimal prévu</dt>
                <dd className="font-mono text-ink tabular-nums">
                  {formatFrNumber(preview.minDoMgL, 1)} mg/L
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Pic NH₃ toxique</dt>
                <dd className="font-mono text-ink tabular-nums">
                  {formatFrNumber(preview.peakNh3MgL, 3)} mg/L
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={onRunSimulation}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover text-white px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Calculer &amp; voir les résultats</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <label htmlFor={id} className="font-medium text-ink">
          {label}
        </label>
        <span className="font-mono text-xs font-medium text-biofloc tabular-nums">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="bft-slider"
      />
    </div>
  );
}

function NumField({
  label,
  value,
  step,
  onChange,
}: {
  label: string;
  value: number;
  step: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-ink-soft">{label}</span>
      <input
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="min-h-[42px] rounded-xl border border-hairline bg-canvas px-3 font-mono text-sm text-ink tabular-nums focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
      />
    </label>
  );
}
