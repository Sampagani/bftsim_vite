import { useState } from 'react';
import { BookmarkPlus, RotateCcw, Trash2, Check } from 'lucide-react';
import {
  DEFAULT_HARVEST_PARAMS,
  calculateHarvest,
  formatFrNumber,
  type HarvestParams,
  type HarvestScenario,
} from '../data/biofloc';
import { StatusLabel } from './StatusLabel';

interface HarvestSimulatorViewProps {
  params: HarvestParams;
  onChangeParams: (next: HarvestParams) => void;
  scenarios: HarvestScenario[];
  onSaveScenario: (name: string) => void;
  onLoadScenario: (params: HarvestParams) => void;
  onDeleteScenario: (id: string) => void;
}

export function HarvestSimulatorView({
  params,
  onChangeParams,
  scenarios,
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
}: HarvestSimulatorViewProps) {
  const [scenarioName, setScenarioName] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const calc = calculateHarvest(params);

  const update = <K extends keyof HarvestParams>(key: K, value: HarvestParams[K]) => {
    onChangeParams({ ...params, [key]: value });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const label = scenarioName.trim() || `Bassin ${params.tankVolumeM3} m³ · ${calc.biomassKg} kg`;
    onSaveScenario(label);
    setScenarioName('');
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  };

  // SVG Growth Curve dimensions
  const width = 560;
  const height = 220;
  const padL = 48;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxY = Math.max(calc.biomassKg, calc.totalFeedKg, 100) * 1.12;

  const xForIdx = (i: number) => padL + (i / (calc.curve.length - 1)) * plotW;
  const yForVal = (v: number) => padT + plotH - (v / maxY) * plotH;

  const biomassPath = calc.curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForIdx(i).toFixed(1)} ${yForVal(pt.biomassKg).toFixed(1)}`)
    .join(' ');
  const biomassArea = `${biomassPath} L ${xForIdx(calc.curve.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${padL} ${(padT + plotH).toFixed(1)} Z`;
  const feedPath = calc.curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForIdx(i).toFixed(1)} ${yForVal(pt.feedKg).toFixed(1)}`)
    .join(' ');

  return (
    <div className="flex flex-col gap-6 animate-stage-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-texte-doux">Simulateur de cycle</p>
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-abysse mt-0.5 text-balance">
            Anticipez votre récolte avant la mise en eau
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onChangeParams(DEFAULT_HARVEST_PARAMS)}
          className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-2 rounded-full border border-galet-border bg-ecume px-4 py-1.5 text-xs font-medium text-abysse hover:bg-sable transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Réinitialiser le modèle</span>
        </button>
      </div>

      {/* Main 2-column Sandbox: Stage (Results + Curve) | Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Stage */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Primary Outputs */}
          <div className="galet-lg bg-ecume p-5 sm:p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs font-medium text-texte-doux">{params.species}</span>
              <StatusLabel
                status={calc.densityStatus}
                text={
                  calc.densityStatus === 'urgence'
                    ? 'Densité critique'
                    : calc.densityStatus === 'vigilance'
                      ? 'Densité élevée'
                      : 'Densité optimale'
                }
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-sable">
              <div>
                <span className="font-mono text-[11px] text-texte-doux block">Biomasse cible</span>
                <span className="font-headline italic font-semibold text-2xl sm:text-3xl text-abysse tabular-nums">
                  {formatFrNumber(calc.biomassKg)} kg
                </span>
              </div>
              <div>
                <span className="font-mono text-[11px] text-texte-doux block">FCR estimé</span>
                <span className="font-headline italic font-semibold text-2xl sm:text-3xl text-lagon tabular-nums">
                  {formatFrNumber(params.fcr, 2)}
                </span>
              </div>
              <div>
                <span className="font-mono text-[11px] text-texte-doux block">Aliment total</span>
                <span className="font-headline italic font-semibold text-2xl sm:text-3xl text-abysse tabular-nums">
                  {formatFrNumber(calc.totalFeedKg)} kg
                </span>
              </div>
              <div>
                <span className="font-mono text-[11px] text-texte-doux block">Marge brute</span>
                <span
                  className={`font-headline italic font-semibold text-2xl sm:text-3xl tabular-nums ${
                    calc.estimatedMarginEur >= 0 ? 'text-algue' : 'text-urgence'
                  }`}
                >
                  {formatFrNumber(calc.estimatedMarginEur)} €
                </span>
              </div>
            </div>

            {/* Growth & Feed SVG Chart */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs text-texte-doux flex-wrap gap-2">
                <span className="font-medium text-abysse">Projection de croissance ({params.cycleDays} jours)</span>
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-lagon rounded-full inline-block" aria-hidden="true" />
                    Biomasse (kg)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-braise rounded-full inline-block" aria-hidden="true" />
                    Aliment cumulé (kg)
                  </span>
                </div>
              </div>

              <div className="w-full overflow-hidden rounded-xl bg-fond p-2">
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="w-full h-auto"
                  role="img"
                  aria-label="Courbe de projection de biomasse et d’aliment cumulé"
                >
                  {/* Grid lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                    const y = padT + plotH - tick * plotH;
                    const val = Math.round(tick * maxY);
                    return (
                      <g key={tick}>
                        <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E7E2D6" strokeWidth="1" />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-[#49473E] font-mono text-[10px]"
                        >
                          {val}
                        </text>
                      </g>
                    );
                  })}

                  {/* X axis labels */}
                  {calc.curve.map((pt, i) => (
                    <text
                      key={pt.day}
                      x={xForIdx(i)}
                      y={height - 10}
                      textAnchor="middle"
                      className="fill-[#49473E] font-mono text-[10px]"
                    >
                      J{pt.day}
                    </text>
                  ))}

                  {/* Area under biomass */}
                  <path d={biomassArea} fill="#1F7A74" opacity="0.12" />
                  {/* Feed curve */}
                  <path
                    d={feedPath}
                    fill="none"
                    stroke="#C2410C"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                  />
                  {/* Biomass curve */}
                  <path
                    d={biomassPath}
                    fill="none"
                    stroke="#1F7A74"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Points */}
                  {calc.curve.map((pt, i) => (
                    <circle
                      key={`b-${pt.day}`}
                      cx={xForIdx(i)}
                      cy={yForVal(pt.biomassKg)}
                      r="3.5"
                      fill="#FBF8F0"
                      stroke="#1F7A74"
                      strokeWidth="2"
                    />
                  ))}
                </svg>
              </div>
            </div>

            {/* Quiet detail row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-texte-doux">
              <span className="tabular-nums">
                Charge finale : <strong className="text-abysse">{formatFrNumber(calc.stockingDensityKgM3, 1)} kg/m³</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Effectif récolté : <strong className="text-abysse">{formatFrNumber(calc.survivingFishCount)} poissons</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Ration moy. : <strong className="text-abysse">{formatFrNumber(calc.dailyFeedAvgKg, 1)} kg/j</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                CA estimé : <strong className="text-abysse">{formatFrNumber(calc.revenueEur)} €</strong>
              </span>
            </div>
          </div>

          {/* Saved scenarios */}
          <div className="galet-md bg-ecume p-5 shadow-sm flex flex-col gap-3">
            <h2 className="font-headline font-semibold text-lg text-abysse">Scénarios enregistrés</h2>
            <form onSubmit={handleSave} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                placeholder="Nom du scénario (ex. Bassin B2 été)"
                className="flex-1 min-h-[44px] rounded-full border border-galet-border bg-fond px-4 py-2 text-sm text-abysse placeholder:text-texte-doux/70 focus:border-lagon focus:outline-none focus:ring-2 focus:ring-lagon/20"
              />
              <button
                type="submit"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-abysse hover:bg-abysse-soft px-5 py-2 text-sm font-semibold text-ecume transition-colors whitespace-nowrap"
              >
                {savedFeedback ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                <span>{savedFeedback ? 'Enregistré' : 'Sauvegarder'}</span>
              </button>
            </form>

            <div className="divide-y divide-sable mt-1">
              {scenarios.map((sc) => (
                <div key={sc.id} className="py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onLoadScenario(sc.params)}
                    className="flex-1 text-left min-w-0 group"
                  >
                    <p className="text-sm font-semibold text-abysse group-hover:text-lagon transition-colors truncate">
                      {sc.name}
                    </p>
                    <p className="font-mono text-xs text-texte-doux tabular-nums">
                      {formatFrNumber(sc.biomassKg)} kg · FCR {formatFrNumber(sc.params.fcr, 2)} ·{' '}
                      {formatFrNumber(sc.estimatedMarginEur)} € · {sc.createdAt}
                    </p>
                  </button>
                  {scenarios.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteScenario(sc.id)}
                      aria-label={`Supprimer ${sc.name}`}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-full text-texte-doux hover:text-urgence hover:bg-urgence-soft transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Controls Deck */}
        <div className="lg:col-span-5 galet-lg bg-ecume p-5 sm:p-6 shadow-sm flex flex-col gap-5">
          <h2 className="font-headline font-semibold text-lg text-abysse">Paramètres du bassin</h2>

          <SliderRow
            id="sim-volume"
            label="Volume utile du bassin"
            value={params.tankVolumeM3}
            min={5}
            max={100}
            step={1}
            display={`${formatFrNumber(params.tankVolumeM3)} m³`}
            onChange={(v) => update('tankVolumeM3', v)}
          />

          <SliderRow
            id="sim-density"
            label="Densité d’empoissonnement"
            value={params.densityPerM3}
            min={20}
            max={120}
            step={1}
            display={`${formatFrNumber(params.densityPerM3)} poissons/m³`}
            onChange={(v) => update('densityPerM3', v)}
          />

          <SliderRow
            id="sim-weight"
            label="Poids moyen cible à la récolte"
            value={params.targetWeightG}
            min={200}
            max={900}
            step={10}
            display={`${formatFrNumber(params.targetWeightG)} g`}
            onChange={(v) => update('targetWeightG', v)}
          />

          <SliderRow
            id="sim-survival"
            label="Taux de survie estimé"
            value={params.survivalRatePct}
            min={60}
            max={98}
            step={1}
            display={`${formatFrNumber(params.survivalRatePct)} %`}
            onChange={(v) => update('survivalRatePct', v)}
          />

          <SliderRow
            id="sim-fcr"
            label="Indice de conversion (FCR)"
            value={params.fcr}
            min={1.0}
            max={2.2}
            step={0.02}
            display={formatFrNumber(params.fcr, 2)}
            onChange={(v) => update('fcr', v)}
          />

          <SliderRow
            id="sim-days"
            label="Durée du cycle"
            value={params.cycleDays}
            min={90}
            max={240}
            step={5}
            display={`${formatFrNumber(params.cycleDays)} jours`}
            onChange={(v) => update('cycleDays', v)}
          />

          <div className="pt-3 border-t border-sable grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="sim-sale" className="text-xs font-medium text-texte-doux block mb-1">
                Prix de vente (€/kg)
              </label>
              <input
                id="sim-sale"
                type="number"
                step="0.1"
                min="1"
                max="30"
                value={params.salePricePerKg}
                onChange={(e) => update('salePricePerKg', Math.max(0.5, Number(e.target.value) || 0))}
                className="w-full min-h-[44px] rounded-xl border border-galet-border bg-fond px-3 py-2 font-mono text-sm text-abysse tabular-nums focus:border-lagon focus:outline-none focus:ring-2 focus:ring-lagon/20"
              />
            </div>
            <div>
              <label htmlFor="sim-feed-cost" className="text-xs font-medium text-texte-doux block mb-1">
                Coût aliment (€/kg)
              </label>
              <input
                id="sim-feed-cost"
                type="number"
                step="0.05"
                min="0.3"
                max="10"
                value={params.feedCostPerKg}
                onChange={(e) => update('feedCostPerKg', Math.max(0.2, Number(e.target.value) || 0))}
                className="w-full min-h-[44px] rounded-xl border border-galet-border bg-fond px-3 py-2 font-mono text-sm text-abysse tabular-nums focus:border-lagon focus:outline-none focus:ring-2 focus:ring-lagon/20"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}

function SliderRow({ id, label, value, min, max, step, display, onChange }: SliderRowProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-abysse">
          {label}
        </label>
        <span className="font-mono text-sm font-medium text-lagon tabular-nums whitespace-nowrap">
          {display}
        </span>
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
      <div className="flex justify-between font-mono text-[11px] text-texte-doux/80 tabular-nums">
        <span>{formatFrNumber(min, step < 1 ? 1 : 0)}</span>
        <span>{formatFrNumber(max, step < 1 ? 1 : 0)}</span>
      </div>
    </div>
  );
}
