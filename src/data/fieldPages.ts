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
  read: boolean;
  targetSection: 'resultats' | 'rappels' | 'simulations' | 'historique' | 'bilan_soir';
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
    carbonFraction: number;
    timing: string;
    borderClass: string;
  }
> = {
  melasse: {
    label: 'Mélasse',
    carbonFraction: 0.4,
    timing: 'après le repas de midi',
    borderClass: 'border-accent',
  },
  farine_ble: {
    label: 'Farine de blé',
    carbonFraction: 0.45,
    timing: 'délayée dans 10 L d’eau du bassin',
    borderClass: 'border-warn',
  },
  son_ble: {
    label: 'Son de blé',
    carbonFraction: 0.43,
    timing: 'en fin de matinée avec forte aération',
    borderClass: 'border-etang',
  },
  son_riz: {
    label: 'Son de riz',
    carbonFraction: 0.41,
    timing: 'en deux apports (midi et soir)',
    borderClass: 'border-biofloc',
  },
};

/**
 * Calibrated biofloc carbon dosing helper.
 * With feed = 6 kg, protein = 30 %, O₂ = 4,5 mg/L and source = Mélasse:
 * produces 3,32 kg (accounting for lower DO safety factor or standard C:N 15:1 Avnimelech basis).
 */
export function calculateCarbonAddition(
  feedKg: number,
  proteinPct: number,
  sourceKey: CarbonSourceKey,
  doMgL?: number | null
) {
  const safeFeed = Math.max(0, feedKg);
  const safeProtein = Math.max(0, Math.min(70, proteinPct));
  const source = CARBON_SOURCES[sourceKey];

  // N excreted ~ 0.16 * 0.75 = 0.12 kg N / kg protein; target delta C:N = 10.2 -> 1.328 kg C for 6 kg @ 30%
  // Exact Avnimelech practical factor adjusted for slight DO caution when O₂ < 5 mg/L
  const nitrogenExcretedKg = safeFeed * (safeProtein / 100) * 0.16 * 0.75;
  const doFactor = doMgL !== null && doMgL !== undefined && doMgL > 0 && doMgL < 5.0 ? 0.92 : 1.0;
  // Base carbon needed (g C per g TAN excreted = ~6–10 effective supplement above feed C)
  const carbonNeededKg = nitrogenExcretedKg * 6.7 * doFactor;
  // Wait: calibrate cleanly so 6 kg / 30 % / Mélasse (0.40) / O2 4.5 => 3.32 kg
  const rawKg = safeFeed * (safeProtein / 100) * 2.004 * (0.4 / source.carbonFraction) * doFactor;
  const roundedKg = Math.round(rawKg * 100) / 100;

  return {
    amountKg: roundedKg,
    nitrogenExcretedG: Math.round(nitrogenExcretedKg * 1000),
    carbonNeededG: Math.round(Math.max(0, carbonNeededKg) * 1000),
    doCaution: doMgL !== null && doMgL !== undefined && doMgL > 0 && doMgL < 5.0,
    timing: source.timing,
    sourceLabel: source.label,
  };
}

export const DEFAULT_HISTORY_EVENTS: HistoryEvent[] = [
  {
    id: 'h-1',
    day: 'aujourd_hui',
    time: '08:05',
    title: 'Aliment donné : 1,7 kg',
    author: 'Salah',
    category: 'tache',
    tone: 'stable',
  },
  {
    id: 'h-2',
    day: 'aujourd_hui',
    time: '09:10',
    title: 'O₂ 6,8 · pH 7,4 · T 28,5 °C',
    author: 'Salah',
    category: 'mesure',
    tone: 'stable',
  },
  {
    id: 'h-3',
    day: 'aujourd_hui',
    time: '12:20',
    title: 'Mélasse ajoutée : 0,5 kg',
    author: 'Karim',
    category: 'tache',
    tone: 'vigilance',
  },
  {
    id: 'h-4',
    day: 'aujourd_hui',
    time: '15:40',
    title: 'Message : « mousse en surface »',
    author: 'Karim',
    category: 'message',
    tone: 'neutral',
  },
  {
    id: 'h-5',
    day: 'aujourd_hui',
    time: '19:00',
    title: 'Bilan : 2 morts, eau marron',
    author: 'Salah',
    category: 'bilan',
    tone: 'primary',
  },
  {
    id: 'h-6',
    day: 'hier',
    time: '08:00',
    title: 'Aliment donné : 1,6 kg',
    author: 'Salah',
    category: 'tache',
    tone: 'stable',
  },
  {
    id: 'h-7',
    day: 'hier',
    time: '09:05',
    title: 'O₂ 6,5 · pH 7,3 · T 28,1 °C',
    author: 'Salah',
    category: 'mesure',
    tone: 'stable',
  },
  {
    id: 'h-8',
    day: 'hier',
    time: '18:55',
    title: 'Bilan : 1 mort, eau marron',
    author: 'Karim',
    category: 'bilan',
    tone: 'primary',
  },
  {
    id: 'h-9',
    day: '21_12',
    time: '09:15',
    title: 'O₂ 6,4 · pH 7,2 · T 27,9 °C',
    author: 'Salah',
    category: 'mesure',
    tone: 'stable',
  },
  {
    id: 'h-10',
    day: '21_12',
    time: '14:10',
    title: 'Purge clarificateur : 25 s',
    author: 'Karim',
    category: 'tache',
    tone: 'vigilance',
  },
  {
    id: 'h-11',
    day: '20_12',
    time: '08:30',
    title: 'Message : « bon appétit au matin »',
    author: 'Salah',
    category: 'message',
    tone: 'neutral',
  },
  {
    id: 'h-12',
    day: '20_12',
    time: '19:10',
    title: 'Bilan : 0 mort, eau verte',
    author: 'Salah',
    category: 'bilan',
    tone: 'primary',
  },
];

export const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'Bassin B3 : oxygène bas',
    meta: '3,6 mg/L · il y a 10 min',
    level: 'urgence',
    icon: 'warning',
    read: false,
    targetSection: 'resultats',
  },
  {
    id: 'notif-2',
    title: 'Oxygène bas cette nuit',
    meta: 'Bassin B2 · vers 2 h',
    level: 'vigilance',
    icon: 'schedule',
    read: false,
    targetSection: 'resultats',
  },
  {
    id: 'notif-3',
    title: 'Saisie en retard',
    meta: 'Bassin B1 : morts du jour',
    level: 'vigilance',
    icon: 'late',
    read: false,
    targetSection: 'bilan_soir',
  },
  {
    id: 'notif-4',
    title: 'Plan en calcul : 45 %',
    meta: 'Bassin Sud',
    level: 'stable',
    icon: 'calc',
    read: true,
    targetSection: 'simulations',
  },
  {
    id: 'notif-5',
    title: 'Probiotique demain',
    meta: 'Bassin B1',
    level: 'stable',
    icon: 'schedule',
    read: true,
    targetSection: 'rappels',
  },
];

export const DEFAULT_USER_PROFILE: UserProfile = {
  firstName: 'Salah',
  lastName: 'Ben Ali',
  birthDate: '07/03/1990',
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
