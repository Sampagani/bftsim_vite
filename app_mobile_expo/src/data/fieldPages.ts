export type CarbonSourceKey = 'melasse' | 'farine_ble' | 'son_ble' | 'son_riz';

export type HistoryCategory = 'tache' | 'mesure' | 'bilan' | 'message';
export type HistoryDayKey = 'aujourd_hui' | 'hier' | '21_12' | '20_12';

export interface HistoryEvent {
  id: string;
  day: HistoryDayKey;
  time: string;
  title: string;
  author: string;
  category: HistoryCategory;
  tone: 'stable' | 'vigilance' | 'neutral' | 'primary';
  photoDataUrl?: string;
}

export interface EveningReport {
  id: string;
  tank: string;
  dateLabel: string;
  deadCount: number;
  behaviors: string[];
  waterColor: WaterColorKey;
  photoDataUrl?: string;
  submittedAt: string;
}

export type WaterColorKey = 'marron' | 'verte' | 'claire' | 'laiteuse' | 'noire';

export interface SavedTank {
  id: string;
  name: string;
  system: 'biofloc' | 'etang' | 'ras';
  volumeM3: number;
  species: string;
  fishCount: number;
  initialWeightG: number;
  densityPerM3: number;
  targetWeightG: number;
  cycleDays: number;
  feedProteinPct: number;
  feedCostEurKg: number;
  aerationKw: number;
  notes: string;
  createdAt: string;
  miseEnEau?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  meta: string;
  level: 'urgence' | 'vigilance' | 'stable';
  icon: 'warning' | 'schedule' | 'late' | 'calc';
  /** Bassin concerné, ouvert au toucher */
  bassin: string;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  birthDate: string;
  role: string;
  photoDataUrl?: string;
}

export interface AppPreferences {
  sunlightMode: boolean;
  shareWithResearch: boolean;
  shareWaterData: boolean;
  shareGrowthData: boolean;
  sharePhotos: boolean;
}

export const WATER_COLORS: {
  key: WaterColorKey;
  label: string;
  swatchClass: string;
  checkClass: string;
}[] = [
  { key: 'marron', label: 'Marron', swatchClass: 'bg-vigilance', checkClass: 'text-white' },
  { key: 'verte', label: 'Verte', swatchClass: 'bg-algue', checkClass: 'text-white' },
  { key: 'claire', label: 'Claire', swatchClass: 'bg-biofloc-soft', checkClass: 'text-ink' },
  { key: 'laiteuse', label: 'Laiteuse', swatchClass: 'bg-surface-high', checkClass: 'text-ink' },
  { key: 'noire', label: 'Noire', swatchClass: 'bg-[#0B2B2E]', checkClass: 'text-white' },
];

export const BEHAVIOR_OPTIONS = [
  'Calmes',
  'Mangent bien',
  'Mangent peu',
  'Agités',
  'En surface',
];

export const CARBON_SOURCES: Record<
  CarbonSourceKey,
  {
    label: string;
    /** DCO par gramme de produit (bftsim3, biology.CARBON_SOURCES) */
    codPerG: number;
    timing: string;
    borderClass: string;
  }
> = {
  melasse: {
    label: 'Mélasse',
    codPerG: 0.7,
    timing: 'après le repas de midi',
    borderClass: 'border-accent',
  },
  farine_ble: {
    label: 'Farine de blé',
    codPerG: 1.05,
    timing: 'délayée dans 10 L d’eau du bassin',
    borderClass: 'border-warn',
  },
  son_ble: {
    label: 'Son de blé',
    codPerG: 0.95,
    timing: 'en fin de matinée avec forte aération',
    borderClass: 'border-etang',
  },
  son_riz: {
    label: 'Son de riz',
    codPerG: 1.15,
    timing: 'en deux apports (midi et soir)',
    borderClass: 'border-biofloc',
  },
};

/** Azote de l'aliment rejeté en ammonium (Avnimelech 1999) ; protéine → azote : 6,25. */
const EXCRETED_N_SHARE = 0.5;
const PROTEIN_PER_N = 6.25;
/** g de DCO par g d'azote ammoniacal (Ebeling et al. 2006 ; bftsim3, bio.carbon_ratio). */
export const COD_PER_N = 16.14;
/** O₂ (mg/L) sous lequel on ne dose plus, puis montée progressive jusqu'à la dose complète.
 *  Réglage prudent de bftsim3 (bio.DO_min_carbone, bio.ramp_o2_carbone), pas une valeur publiée. */
export const CARBON_DO_STOP = 2.5;
export const CARBON_DO_FULL = 3.0;

/**
 * Produit carboné du jour : même calcul que bftsim3 (calculatrices.carbone).
 * 6 kg d'aliment à 30 % de protéine, mélasse, O₂ 4,5 mg/L → 3,32 kg.
 */
export function calculateCarbonAddition(
  feedKg: number,
  proteinPct: number,
  sourceKey: CarbonSourceKey,
  doMgL?: number | null
) {
  const source = CARBON_SOURCES[sourceKey];
  const nitrogenKg =
    ((Math.max(0, feedKg) * Math.max(0, proteinPct)) / 100 / PROTEIN_PER_N) * EXCRETED_N_SHARE;
  const doFactor =
    doMgL === null || doMgL === undefined
      ? 1
      : Math.min(1, Math.max(0, (doMgL - CARBON_DO_STOP) / (CARBON_DO_FULL - CARBON_DO_STOP)));
  const codKg = COD_PER_N * nitrogenKg * doFactor;
  const doState: 'inconnu' | 'arret' | 'reduit' | 'complet' =
    doMgL === null || doMgL === undefined
      ? 'inconnu'
      : doFactor === 0
        ? 'arret'
        : doFactor < 1
          ? 'reduit'
          : 'complet';

  return {
    amountKg: Math.round((codKg / source.codPerG) * 100) / 100,
    nitrogenExcretedG: Math.round(nitrogenKg * 1000),
    codNeededG: Math.round(codKg * 1000),
    doState,
    timing: source.timing,
    sourceLabel: source.label,
  };
}

/** Phrase sur l'oxygène affichée sous la dose ; vide quand la dose est complète. */
export const CARBON_DO_MESSAGES: Record<'inconnu' | 'arret' | 'reduit' | 'complet', string> = {
  inconnu: 'O₂ non mesuré : mesurez-le avant de doser. Sous 2,5 mg/L, n’ajoutez pas de carbone.',
  arret: 'Ne dosez pas : l’O₂ est à 2,5 mg/L ou moins. Renforcez d’abord l’aération.',
  reduit: 'Dose réduite : l’O₂ est entre 2,5 et 3 mg/L. Renforcez l’aération.',
  complet: '',
};

export const DEFAULT_USER_PROFILE: UserProfile = {
  firstName: '',
  lastName: '',
  birthDate: '',
  role: 'Éleveur',
};

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  sunlightMode: false,
  shareWithResearch: true,
  shareWaterData: true,
  shareGrowthData: true,
  sharePhotos: false,
};

export const DEFAULT_TANKS: SavedTank[] = [
  {
    id: 'tank-b1',
    name: 'Bassin B1',
    system: 'biofloc',
    volumeM3: 25,
    species: 'Tilapia du Nil',
    fishCount: 1600,
    initialWeightG: 5,
    densityPerM3: 64,
    targetWeightG: 500,
    cycleDays: 150,
    feedProteinPct: 30,
    feedCostEurKg: 1.45,
    aerationKw: 0.75,
    notes: 'Bassin principal sous serre.',
    createdAt: '01/11/2026',
  },
];

export const FIELD_STORAGE_KEYS = {
  history: 'bftsim_history_v1',
  notifications: 'bftsim_notifications_v1',
  profile: 'bftsim_profile_v1',
  prefs: 'bftsim_prefs_v1',
  tanks: 'bftsim_tanks_v1',
} as const;
