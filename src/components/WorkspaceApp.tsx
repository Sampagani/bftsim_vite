import {
  ArrowRight,
  Calculator,
  ClipboardCheck,
  LayoutGrid,
  LineChart,
  FlaskConical,
  User,
} from 'lucide-react';
import { ASSETS } from '../data/assets';
import {
  calculateHarvest,
  evaluateMeasurementStatus,
  formatFrNumber,
  type BftStorageState,
  type HarvestParams,
  type TssCalculationRecord,
  type WaterMeasurement,
  type WorkspaceTab,
} from '../data/biofloc';
import { AcademyView } from './AcademyView';
import { BrandWordmark } from './BrandMark';
import { HarvestSimulatorView } from './HarvestSimulatorView';
import { RoutinesView } from './RoutinesView';
import { SafeImage } from './SafeImage';
import { StatusLabel } from './StatusLabel';

interface WorkspaceAppProps {
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  state: BftStorageState;
  onChangeHarvestParams: (next: HarvestParams) => void;
  onSaveScenario: (name: string) => void;
  onLoadScenario: (params: HarvestParams) => void;
  onDeleteScenario: (id: string) => void;
  onSaveTssRecord: (record: TssCalculationRecord) => void;
  onToggleRoutine: (id: string) => void;
  onAddMeasurement: (m: Omit<WaterMeasurement, 'id' | 'date' | 'time'>) => void;
  onOpenTssCalculator: () => void;
  onOpenAmmoniaProtocol: () => void;
  onOpenProfile: () => void;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'apercu', label: 'Aperçu', icon: LayoutGrid },
  { id: 'simulateur', label: 'Simulateur', icon: LineChart },
  { id: 'academie', label: 'Académie', icon: FlaskConical },
  { id: 'routines', label: 'Routines', icon: ClipboardCheck },
];

export function WorkspaceApp({
  activeTab,
  onChangeTab,
  state,
  onChangeHarvestParams,
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
  onSaveTssRecord,
  onToggleRoutine,
  onAddMeasurement,
  onOpenTssCalculator,
  onOpenAmmoniaProtocol,
  onOpenProfile,
}: WorkspaceAppProps) {
  const harvest = calculateHarvest(state.harvestParams);
  const latestMeasurement = state.measurements[0];
  const latestStatus = latestMeasurement ? evaluateMeasurementStatus(latestMeasurement) : 'stable';
  const completedRoutines = state.routines.filter((r) => r.completed).length;

  return (
    <div className="min-h-screen bg-fond text-abysse flex flex-col">
      {/* Top Bar Contract: 3 zones (wordmark — 4 single-line links — 1 primary action) */}
      <header className="sticky top-0 z-30 bg-fond/95 backdrop-blur-xs border-b border-sable">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={() => onChangeTab('apercu')}
            className="text-2xl whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse rounded"
          >
            <BrandWordmark />
          </button>

          {/* Zone 2: 4 clean single-line nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-abysse' : 'text-texte-doux hover:text-abysse'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-abysse rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-full bg-abysse hover:bg-abysse-soft text-ecume px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse focus-visible:ring-offset-2 focus-visible:ring-offset-fond"
          >
            <User className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{state.authMode === 'offline' ? 'Hors-ligne' : 'Profil'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-6 pt-6 pb-24 md:py-8">
        {activeTab === 'apercu' && (
          <div className="flex flex-col gap-6 animate-stage-enter">
            {/* Hero Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-2">
                  <p className="font-mono text-xs text-texte-doux">
                    {state.farmName} · {state.activeTank}
                  </p>
                  <h1 className="font-headline font-semibold text-3xl sm:text-4xl text-abysse leading-tight text-balance">
                    Pilotez votre biofloc avec précision, de la simulation à la ferme.
                  </h1>
                  <p className="text-sm sm:text-base text-texte-doux leading-relaxed max-w-prose mt-1">
                    Suivez votre biomasse cible, vos calculs d’eau et vos routines quotidiennes sur une seule interface.
                  </p>
                </div>

                {/* Active Ammonia Alert Banner if unresolved */}
                {!state.ammoniaAlertResolved && (
                  <button
                    type="button"
                    role="alert"
                    onClick={onOpenAmmoniaProtocol}
                    className="w-full text-left flex items-center justify-between gap-3 rounded-2xl bg-urgence hover:opacity-95 text-white px-5 py-3.5 transition-opacity"
                  >
                    <span className="flex items-center gap-2.5 text-sm">
                      <span className="text-xs leading-none shrink-0" aria-hidden="true">■</span>
                      <span>
                        <strong className="font-semibold">Pic d’ammoniac.</strong> Vérifiez la purge.
                      </span>
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}

                {/* Quick Primary Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onChangeTab('simulateur')}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-abysse hover:bg-abysse-soft text-ecume px-6 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>Ouvrir le simulateur</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenTssCalculator}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-braise hover:bg-braise-hover text-white px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <Calculator className="w-4 h-4" />
                    <span>Calculer le TSS</span>
                  </button>
                </div>
              </div>

              {/* Farm / Harvest visual card */}
              <article className="lg:col-span-5 galet-lg bg-ecume p-2.5 shadow-sm flex flex-col">
                <div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px] flex-1">
                  <SafeImage
                    src={ASSETS.harvest}
                    alt="Tilapia sautant hors d’un bassin biofloc"
                    className="w-full h-56 lg:h-full object-cover"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 px-3 pt-3 pb-1">
                  <div>
                    <span className="font-mono text-[11px] uppercase text-texte-doux block">
                      Biomasse cible
                    </span>
                    <span className="font-headline italic font-semibold text-2xl text-abysse tabular-nums">
                      {formatFrNumber(harvest.biomassKg)} kg
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[11px] uppercase text-texte-doux block">
                      FCR estimé
                    </span>
                    <span className="font-headline italic font-semibold text-2xl text-lagon tabular-nums">
                      {formatFrNumber(state.harvestParams.fcr, 2)}
                    </span>
                  </div>
                </div>
              </article>
            </div>

            {/* 4-column Key Metrics Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="galet-md bg-ecume p-5 shadow-sm flex flex-col gap-1">
                <span className="font-mono text-[11px] text-texte-doux">Marge brute estimée</span>
                <span className="font-headline italic font-semibold text-2xl text-algue tabular-nums">
                  {formatFrNumber(harvest.estimatedMarginEur)} €
                </span>
                <span className="text-xs text-texte-doux tabular-nums">
                  Cycle {state.harvestParams.cycleDays} jours
                </span>
              </div>
              <div className="galet-md bg-ecume p-5 shadow-sm flex flex-col gap-1">
                <span className="font-mono text-[11px] text-texte-doux">Oxygène dissous (DO)</span>
                <span className="font-headline italic font-semibold text-2xl text-abysse tabular-nums">
                  {latestMeasurement ? `${formatFrNumber(latestMeasurement.doMgL, 1)} mg/L` : '—'}
                </span>
                <StatusLabel status={latestStatus} compact />
              </div>
              <div className="galet-md bg-ecume p-5 shadow-sm flex flex-col gap-1">
                <span className="font-mono text-[11px] text-texte-doux">Volume floc (Imhoff)</span>
                <span className="font-headline italic font-semibold text-2xl text-abysse tabular-nums">
                  {latestMeasurement ? `${latestMeasurement.flocMlL} mL/L` : '—'}
                </span>
                <span className="text-xs text-texte-doux">Cible 15–35 mL/L</span>
              </div>
              <div className="galet-md bg-ecume p-5 shadow-sm flex flex-col gap-1">
                <span className="font-mono text-[11px] text-texte-doux">Routines du jour</span>
                <span className="font-headline italic font-semibold text-2xl text-abysse tabular-nums">
                  {completedRoutines}/{state.routines.length}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeTab('routines')}
                  className="text-xs font-medium text-lagon hover:underline text-left w-fit"
                >
                  Ouvrir la liste
                </button>
              </div>
            </div>

            {/* Interactive Formula Spotlight (Echoes Stitch Screen 2) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <button
                type="button"
                onClick={onOpenTssCalculator}
                className="text-left galet-lg bg-abysse text-ecume p-6 flex items-center justify-between gap-4 hover:bg-abysse-soft transition-colors"
              >
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-floc">
                    Formule TSS
                  </span>
                  <p className="font-headline italic text-2xl text-ecume mt-1">
                    TSS = (P₂ − P₁) / V
                  </p>
                  <p className="text-xs text-ecume/75 mt-1">
                    Calculez vos matières en suspension en direct
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-braise text-white px-4 py-2 text-xs font-semibold shrink-0">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Calculer</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('academie')}
                className="text-left galet-lg bg-ecume p-6 shadow-sm flex items-center justify-between gap-4 hover:bg-sable/50 transition-colors"
              >
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-texte-doux">
                    Académie BFTSim
                  </span>
                  <p className="font-headline text-2xl text-abysse mt-1">
                    Ratio C:N &amp; NH₃ toxique
                  </p>
                  <p className="text-xs text-texte-doux mt-1">
                    Dosez la mélasse et vérifiez le seuil d’ammoniac
                  </p>
                </div>
                <ArrowRight className="w-5 h-5 text-abysse shrink-0" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'simulateur' && (
          <HarvestSimulatorView
            params={state.harvestParams}
            onChangeParams={onChangeHarvestParams}
            scenarios={state.savedScenarios}
            onSaveScenario={onSaveScenario}
            onLoadScenario={onLoadScenario}
            onDeleteScenario={onDeleteScenario}
          />
        )}

        {activeTab === 'academie' && (
          <AcademyView tssHistory={state.tssHistory} onSaveTssRecord={onSaveTssRecord} />
        )}

        {activeTab === 'routines' && (
          <RoutinesView
            activeTank={state.activeTank}
            serverBassins={[]}
            taskStates={{}}
            onToggleTask={() => {}}
            onAddMeasurement={(valeurs, remarque) => {
              onAddMeasurement({
                tank: state.activeTank,
                tempC: valeurs.temp ?? 28,
                ph: valeurs.ph ?? 7.4,
                doMgL: valeurs.o2 ?? 6,
                tanMgL: valeurs.tan ?? 0.5,
                no2MgL: valeurs.no2 ?? 0.2,
                flocMlL: valeurs.imhoff ?? 20,
                notes: remarque || '',
              });
            }}
            onActionMessage={() => {}}
            ammoniaAlertResolved={state.ammoniaAlertResolved}
            onOpenAmmoniaProtocol={onOpenAmmoniaProtocol}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-sable py-5">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-texte-doux">
          <span className="font-medium text-abysse">BFTSim Farm &amp; Academy</span>
          <span className="font-mono">Aquaculture · Innovation · Réussite</span>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (under 15% cap) */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-ecume/95 backdrop-blur-md border-t border-sable"
      >
        <div className="grid grid-cols-4 h-[60px]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                  active ? 'text-abysse font-semibold' : 'text-texte-doux'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-lagon' : ''}`} aria-hidden="true" />
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
