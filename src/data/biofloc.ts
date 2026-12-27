export type AuthMode = 'google' | 'offline' | 'farm_code';
export type WaterStatus = 'stable' | 'vigilance' | 'urgence';
export type RoutinePeriod = 'matin' | 'midi' | 'soir';
export type WorkspaceTab = 'apercu' | 'simulateur' | 'academie' | 'routines';

export interface HarvestParams {
  tankVolumeM3: number;
  densityPerM3: number;
  targetWeightG: number;
  survivalRatePct: number;
  fcr: number;
  cycleDays: number;
  salePricePerKg: number;
  feedCostPerKg: number;
  species: string;
}

export interface HarvestScenario {
  id: string;
  name: string;
  createdAt: string;
  params: HarvestParams;
  biomassKg: number;
  totalFeedKg: number;
  estimatedMarginEur: number;
}

export interface TssCalculationRecord {
  id: string;
  createdAt: string;
  p1Mg: number;
  p2Mg: number;
  volumeL: number;
  tssMgL: number;
  status: WaterStatus;
  label: string;
}

export interface RoutineItem {
  id: string;
  period: RoutinePeriod;
  time: string;
  title: string;
  detail: string;
  completed: boolean;
  critical?: boolean;
}

export interface WaterMeasurement {
  id: string;
  date: string;
  time: string;
  tank: string;
  tempC: number;
  ph: number;
  doMgL: number;
  tanMgL: number;
  no2MgL: number;
  flocMlL: number;
  notes: string;
}

export interface BftStorageState {
  hasCompletedOnboarding: boolean;
  authMode: AuthMode | null;
  farmName: string;
  userDisplayName: string;
  userEmail: string;
  activeTank: string;
  harvestParams: HarvestParams;
  savedScenarios: HarvestScenario[];
  tssHistory: TssCalculationRecord[];
  routines: RoutineItem[];
  measurements: WaterMeasurement[];
  ammoniaAlertResolved: boolean;
  purgeStepsChecked: string[];
}

// Defaults carefully calibrated so Biomass = 680 kg and FCR = 1,32 (matching Stitch Screen 1)
export const DEFAULT_HARVEST_PARAMS: HarvestParams = {
  tankVolumeM3: 25,
  densityPerM3: 64,
  targetWeightG: 500,
  survivalRatePct: 85,
  fcr: 1.32,
  cycleDays: 150,
  salePricePerKg: 5.4,
  feedCostPerKg: 1.45,
  species: 'Tilapia du Nil (Oreochromis niloticus)',
};

export const INITIAL_ROUTINES: RoutineItem[] = [
  {
    id: 'r-1',
    period: 'matin',
    time: '07:00',
    title: 'Contrôler oxygène dissous & température',
    detail: 'Cible > 5,0 mg/L DO avant le premier nourrissage.',
    completed: true,
    critical: true,
  },
  {
    id: 'r-2',
    period: 'matin',
    time: '07:30',
    title: 'Relever pH et alcalinité (CaCO₃)',
    detail: 'Maintenir le pH entre 6,8 et 7,8 pour la nitrification.',
    completed: true,
  },
  {
    id: 'r-3',
    period: 'matin',
    time: '08:00',
    title: 'Tester TAN (ammoniac total) et nitrites NO₂⁻',
    detail: 'Vérifier la purge en cas de pic TAN > 1,5 mg/L.',
    completed: false,
    critical: true,
  },
  {
    id: 'r-4',
    period: 'midi',
    time: '12:00',
    title: 'Mesurer le volume de floc (cône d’Imhoff)',
    detail: 'Laisser décanter 30 min. Plage optimale : 15 à 35 mL/L.',
    completed: false,
  },
  {
    id: 'r-5',
    period: 'midi',
    time: '13:00',
    title: 'Ajuster l’apport en carbone (mélasse)',
    detail: 'Viser un ratio C:N de 15:1 pour immobiliser l’azote.',
    completed: false,
  },
  {
    id: 'r-6',
    period: 'soir',
    time: '17:30',
    title: 'Inspecter diffuseurs et secours d’aération',
    detail: 'Confirmer le débit homogène dans chaque bassin circulaire.',
    completed: false,
    critical: true,
  },
  {
    id: 'r-7',
    period: 'soir',
    time: '18:30',
    title: 'Consigner la ration totale distribuée',
    detail: 'Mettre à jour le calcul cumulé du FCR du cycle.',
    completed: false,
  },
];

export const INITIAL_MEASUREMENTS: WaterMeasurement[] = [
  {
    id: 'm-1',
    date: 'Aujourd’hui',
    time: '08:15',
    tank: 'Bassin B1',
    tempC: 28.4,
    ph: 7.4,
    doMgL: 6.2,
    tanMgL: 2.1,
    no2MgL: 0.45,
    flocMlL: 28,
    notes: 'Légère hausse TAN après nourrissage intensif. Purge recommandée.',
  },
  {
    id: 'm-2',
    date: 'Hier',
    time: '08:05',
    tank: 'Bassin B1',
    tempC: 28.1,
    ph: 7.2,
    doMgL: 6.6,
    tanMgL: 0.9,
    no2MgL: 0.22,
    flocMlL: 24,
    notes: 'Eau ambrée stable, bonne activité alimentaire.',
  },
  {
    id: 'm-3',
    date: 'Avant-hier',
    time: '08:10',
    tank: 'Bassin B1',
    tempC: 27.9,
    ph: 7.1,
    doMgL: 6.8,
    tanMgL: 0.6,
    no2MgL: 0.18,
    flocMlL: 21,
    notes: 'Ajout de 180 g de bicarbonate de sodium.',
  },
];

export const INITIAL_TSS_HISTORY: TssCalculationRecord[] = [
  {
    id: 'tss-1',
    createdAt: 'Hier · 12:35',
    p1Mg: 142.0,
    p2Mg: 178.5,
    volumeL: 0.1,
    tssMgL: 365,
    status: 'stable',
    label: 'Optimal biofloc',
  },
  {
    id: 'tss-2',
    createdAt: 'Il y a 3 jours · 12:20',
    p1Mg: 141.6,
    p2Mg: 196.2,
    volumeL: 0.1,
    tssMgL: 546,
    status: 'vigilance',
    label: 'Charge élevée — clarificateur',
  },
];

export const AMMONIA_PROTOCOL_STEPS = [
  {
    id: 'p-1',
    title: 'Suspendre immédiatement le nourrissage',
    detail: 'Arrêter l’apport protéique pendant 12 à 24 h pour bloquer la production de TAN.',
  },
  {
    id: 'p-2',
    title: 'Vérifier la purge et le clarificateur',
    detail: 'Ouvrir la vanne de fond 20 secondes pour évacuer les boues anaérobies accumulées.',
  },
  {
    id: 'p-3',
    title: 'Doser une source de carbone (mélasse)',
    detail: 'Ajouter 6 g de carbone organique (≈ 15 g de mélasse) par gramme de TAN excédentaire.',
  },
  {
    id: 'p-4',
    title: 'Maximiser l’aération & surveiller le pH',
    detail: 'Maintenir DO > 6 mg/L et éviter tout pic de pH au-dessus de 7,8 qui accroît le NH₃ toxique.',
  },
];

export function calculateHarvest(params: HarvestParams) {
  const initialFishCount = Math.round(params.tankVolumeM3 * params.densityPerM3);
  const survivingFishCount = Math.round(initialFishCount * (params.survivalRatePct / 100));
  const rawBiomassKg = (survivingFishCount * params.targetWeightG) / 1000;
  // Exact display rounding matching Stitch 680 kg for default preset
  const biomassKg = Math.round(rawBiomassKg);
  const stockingDensityKgM3 = params.tankVolumeM3 > 0 ? biomassKg / params.tankVolumeM3 : 0;
  const totalFeedKg = Math.round(biomassKg * params.fcr);
  const dailyFeedAvgKg = params.cycleDays > 0 ? totalFeedKg / params.cycleDays : 0;
  const revenueEur = Math.round(biomassKg * params.salePricePerKg);
  const feedCostEur = Math.round(totalFeedKg * params.feedCostPerKg);
  const estimatedMarginEur = revenueEur - feedCostEur;

  // Build 6-point growth curve across the cycle (logistic-like aquaculture growth)
  const curve = Array.from({ length: 7 }, (_, i) => {
    const progress = i / 6;
    const day = Math.round(progress * params.cycleDays);
    // Smooth S-curve normalized to [0, 1]
    const growthFactor = Math.pow(progress, 1.55);
    const biomassAtDay = Math.round(biomassKg * growthFactor);
    const feedAtDay = Math.round(totalFeedKg * Math.pow(progress, 1.35));
    return {
      day,
      biomassKg: biomassAtDay,
      feedKg: feedAtDay,
    };
  });

  // Biological capacity guideline in biofloc (tilapia ~25–30 kg/m³ comfortable, >35 kg/m³ high risk)
  const densityStatus: WaterStatus =
    stockingDensityKgM3 > 34 ? 'urgence' : stockingDensityKgM3 > 28 ? 'vigilance' : 'stable';

  return {
    initialFishCount,
    survivingFishCount,
    biomassKg,
    stockingDensityKgM3,
    totalFeedKg,
    dailyFeedAvgKg,
    revenueEur,
    feedCostEur,
    estimatedMarginEur,
    curve,
    densityStatus,
  };
}

export function calculateTSS(p1Mg: number, p2Mg: number, volumeL: number) {
  const safeVol = volumeL > 0 ? volumeL : 0.1;
  const tssMgL = Math.max(0, (p2Mg - p1Mg) / safeVol);
  let status: WaterStatus = 'stable';
  let label = 'Optimal biofloc';
  let advice = 'Maintenir l’aération et les purges hebdomadaires régulières.';

  if (tssMgL < 200) {
    status = 'vigilance';
    label = 'Floc en formation';
    advice = 'Augmenter légèrement l’apport en carbone (mélasse) pour développer le floc.';
  } else if (tssMgL > 500 && tssMgL <= 700) {
    status = 'vigilance';
    label = 'Charge élevée';
    advice = 'Activer le clarificateur 30 min/jour pour stabiliser la demande en oxygène.';
  } else if (tssMgL > 700) {
    status = 'urgence';
    label = 'Surcharge critique';
    advice = 'Purger immédiatement les solides et renforcer l’aération de fond.';
  }

  return {
    tssMgL: Math.round(tssMgL),
    status,
    label,
    advice,
  };
}

export function calculateCNDosing(feedKg: number, proteinPct: number, targetRatio: number) {
  // Approx: Protein is 16% Nitrogen; fish retain ~25% and excrete ~75% into water
  const nitrogenInFeedG = feedKg * 1000 * (proteinPct / 100) * 0.16;
  const excretedNitrogenG = nitrogenInFeedG * 0.75;
  const carbonNeededG = excretedNitrogenG * targetRatio;
  // Standard cane molasses contains ~40% available organic carbon
  const molassesNeededG = carbonNeededG / 0.4;
  return {
    excretedNitrogenG: Math.round(excretedNitrogenG),
    carbonNeededG: Math.round(carbonNeededG),
    molassesNeededG: Math.round(molassesNeededG),
  };
}

/**
 * Emerson et al. (1975) unionized NH3 fraction calculation
 */
export function calculateToxicNH3(tanMgL: number, ph: number, tempC: number) {
  const tempK = tempC + 273.15;
  const pKa = 0.09018 + 2729.92 / tempK;
  const fractionNH3 = 1 / (Math.pow(10, pKa - ph) + 1);
  const nh3MgL = tanMgL * fractionNH3;
  const percentNH3 = fractionNH3 * 100;

  let status: WaterStatus = 'stable';
  let label = 'Niveau sûr';
  if (nh3MgL >= 0.05) {
    status = 'urgence';
    label = 'Toxique — purge requise';
  } else if (nh3MgL >= 0.025) {
    status = 'vigilance';
    label = 'Sous surveillance';
  }

  return {
    nh3MgL,
    percentNH3,
    status,
    label,
  };
}

export function evaluateMeasurementStatus(m: WaterMeasurement): WaterStatus {
  const nh3 = calculateToxicNH3(m.tanMgL, m.ph, m.tempC);
  if (nh3.status === 'urgence' || m.doMgL < 4.5 || m.no2MgL >= 1.0) {
    return 'urgence';
  }
  if (
    nh3.status === 'vigilance' ||
    m.doMgL < 5.2 ||
    m.no2MgL >= 0.35 ||
    m.flocMlL < 12 ||
    m.flocMlL > 40 ||
    m.ph < 6.7 ||
    m.ph > 7.9
  ) {
    return 'vigilance';
  }
  return 'stable';
}

export function formatFrNumber(value: number, decimals = 0): string {
  return value.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export const INITIAL_STORAGE_STATE: BftStorageState = {
  hasCompletedOnboarding: false,
  authMode: null,
  farmName: 'Ferme Biofloc Solaire',
  userDisplayName: 'Éleveur BFTSim',
  userEmail: '',
  activeTank: 'Bassin B1',
  harvestParams: DEFAULT_HARVEST_PARAMS,
  savedScenarios: [
    {
      id: 'sc-initial',
      name: 'Cycle Tilapia — B1 (Référence)',
      createdAt: 'Modèle initial',
      params: DEFAULT_HARVEST_PARAMS,
      biomassKg: calculateHarvest(DEFAULT_HARVEST_PARAMS).biomassKg,
      totalFeedKg: calculateHarvest(DEFAULT_HARVEST_PARAMS).totalFeedKg,
      estimatedMarginEur: calculateHarvest(DEFAULT_HARVEST_PARAMS).estimatedMarginEur,
    },
  ],
  tssHistory: INITIAL_TSS_HISTORY,
  routines: INITIAL_ROUTINES,
  measurements: INITIAL_MEASUREMENTS,
  ammoniaAlertResolved: false,
  purgeStepsChecked: [],
};

export const STORAGE_KEY = 'bftsim_state_v1';

export function loadState(): BftStorageState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STORAGE_STATE;
    const parsed = JSON.parse(raw) as Partial<BftStorageState>;
    return {
      ...INITIAL_STORAGE_STATE,
      ...parsed,
      harvestParams: {
        ...DEFAULT_HARVEST_PARAMS,
        ...(parsed.harvestParams ?? {}),
      },
    };
  } catch {
    return INITIAL_STORAGE_STATE;
  }
}

export function saveState(state: BftStorageState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
