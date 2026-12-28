import { localStorage } from '../stockage';
export type ReminderIconKey = 'meal' | 'water' | 'science' | 'night' | 'waves';

export interface ReminderSetting {
  id: string;
  title: string;
  schedule: string;
  enabled: boolean;
  icon: ReminderIconKey;
}

export interface RemindersState {
  items: ReminderSetting[];
  quietNightEnabled: boolean;
  quietNightRange: string;
}

export type ResearchMetricKey = 'o2' | 'poids' | 'tan' | 'mes';

export interface FarmSeries {
  id: string;
  farmLabel: string;
  values: Record<ResearchMetricKey, number[]>;
}

export interface ResearchProject {
  id: string;
  title: string;
  farmsCount: number;
  agreementsCount: number;
  tanksCount: number;
  measurementsCount: number;
  farms: FarmSeries[];
}

export interface ResearchSimulationItem {
  id: string;
  title: string;
  timestamp: string;
  status: 'running' | 'ready';
  progressPct: number;
  harvestKg?: number;
  fcr?: number;
}

export const DEFAULT_REMINDERS: RemindersState = {
  items: [
    { id: 'rem-repas', title: 'Repas', schedule: 'Heures du plan', enabled: true, icon: 'meal' },
    { id: 'rem-mesures', title: 'Mesures du matin', schedule: '08:00', enabled: true, icon: 'water' },
    { id: 'rem-probio', title: 'Probiotique', schedule: '09:00', enabled: true, icon: 'science' },
    { id: 'rem-bilan', title: 'Bilan du soir', schedule: '19:00', enabled: true, icon: 'night' },
    { id: 'rem-aeration', title: 'Aération de nuit', schedule: '22:00', enabled: false, icon: 'waves' },
  ],
  quietNightEnabled: true,
  quietNightRange: '22:00 → 06:00',
};

export const METRIC_META: Record<
  ResearchMetricKey,
  { label: string; unit: string; decimals: number }
> = {
  o2: { label: 'O₂', unit: 'mg/L', decimals: 1 },
  poids: { label: 'Poids', unit: 'g', decimals: 0 },
  tan: { label: 'TAN', unit: 'mg/L', decimals: 2 },
  mes: { label: 'MES', unit: 'mg/L', decimals: 0 },
};

export const DEFAULT_RESEARCH_PROJECTS: ResearchProject[] = [
  {
    id: 'proj-probio-2027',
    title: 'Probiotique 2027',
    farmsCount: 6,
    agreementsCount: 5,
    tanksCount: 14,
    measurementsCount: 2310,
    farms: [
      {
        id: 'f-a1',
        farmLabel: 'Ferme A · bassin 1',
        values: {
          o2: [6.4, 6.2, 6.0, 5.9, 6.3, 6.5, 6.2, 6.4],
          poids: [25, 68, 128, 196, 282, 362, 438, 512],
          tan: [0.35, 0.62, 1.15, 0.94, 0.72, 0.58, 0.49, 0.44],
          mes: [120, 190, 265, 320, 355, 388, 405, 420],
        },
      },
      {
        id: 'f-b2',
        farmLabel: 'Ferme B · bassin 2',
        values: {
          o2: [6.8, 6.6, 6.3, 5.8, 5.9, 6.1, 6.2, 6.3],
          poids: [25, 64, 120, 185, 268, 344, 418, 488],
          tan: [0.42, 0.78, 1.38, 1.18, 0.85, 0.69, 0.61, 0.54],
          mes: [135, 215, 290, 360, 410, 445, 470, 485],
        },
      },
    ],
  },
  {
    id: 'proj-melasse-son',
    title: 'Mélasse ou son de blé',
    farmsCount: 4,
    agreementsCount: 4,
    tanksCount: 10,
    measurementsCount: 1640,
    farms: [
      {
        id: 'f-c1',
        farmLabel: 'Ferme C · lot mélasse',
        values: {
          o2: [6.5, 6.3, 6.1, 6.0, 6.1, 6.0, 5.9, 6.1],
          poids: [22, 60, 118, 188, 274, 352, 428, 496],
          tan: [0.30, 0.54, 0.92, 0.78, 0.64, 0.52, 0.45, 0.41],
          mes: [110, 180, 240, 295, 330, 360, 385, 400],
        },
      },
      {
        id: 'f-d1',
        farmLabel: 'Ferme D · lot son de blé',
        values: {
          o2: [6.3, 6.0, 5.8, 5.7, 5.8, 5.7, 5.8, 5.9],
          poids: [22, 58, 112, 178, 255, 330, 402, 470],
          tan: [0.38, 0.72, 1.24, 1.05, 0.88, 0.76, 0.68, 0.62],
          mes: [145, 230, 310, 380, 430, 468, 495, 515],
        },
      },
    ],
  },
  {
    id: 'proj-salinite-nitrite',
    title: 'Salinité et nitrite',
    farmsCount: 3,
    agreementsCount: 1,
    tanksCount: 7,
    measurementsCount: 980,
    farms: [
      {
        id: 'f-e1',
        farmLabel: 'Station E · 0 g/L NaCl',
        values: {
          o2: [6.7, 6.4, 6.2, 6.0, 5.9, 6.1, 6.0, 6.2],
          poids: [20, 56, 108, 172, 248, 322, 392, 458],
          tan: [0.40, 0.82, 1.48, 1.26, 0.96, 0.82, 0.71, 0.65],
          mes: [125, 195, 260, 315, 348, 375, 398, 412],
        },
      },
      {
        id: 'f-f2',
        farmLabel: 'Station F · 5 g/L NaCl',
        values: {
          o2: [6.6, 6.5, 6.4, 6.2, 6.2, 6.3, 6.3, 6.4],
          poids: [20, 62, 118, 190, 276, 358, 436, 508],
          tan: [0.36, 0.68, 1.12, 0.95, 0.74, 0.60, 0.51, 0.45],
          mes: [115, 185, 245, 298, 328, 352, 374, 388],
        },
      },
    ],
  },
];

export const DEFAULT_RESEARCH_SIMULATIONS: ResearchSimulationItem[] = [
  {
    id: 'rsim-1',
    title: 'Densité 80 / m³',
    timestamp: 'aujourd’hui · 10:12',
    status: 'running',
    progressPct: 65,
  },
  {
    id: 'rsim-2',
    title: 'Témoin 28 °C',
    timestamp: 'hier',
    status: 'ready',
    progressPct: 100,
    harvestKg: 1940,
    fcr: 1.25,
  },
  {
    id: 'rsim-3',
    title: 'Son de blé',
    timestamp: '21/12',
    status: 'ready',
    progressPct: 100,
    harvestKg: 1870,
    fcr: 1.31,
  },
];

export const SCIENTIFIC_REFERENCES = [
  {
    id: 'ref-1',
    authors: 'Emerson, K., Russo, R. C., Lund, R. E., & Thurston, R. V. (1975)',
    title: 'Aqueous ammonia equilibrium calculations: effect of pH and temperature',
    journal: 'Journal of the Fisheries Research Board of Canada',
  },
  {
    id: 'ref-2',
    authors: 'Avnimelech, Y. (2009)',
    title: 'Biofloc Technology — A Practical Guide Book',
    journal: 'World Aquaculture Society',
  },
  {
    id: 'ref-3',
    authors: 'Hargreaves, J. A. (2013)',
    title: 'Biofloc Production Systems for Aquaculture',
    journal: 'Southern Regional Aquaculture Center (SRAC Pub. 4503)',
  },
  {
    id: 'ref-4',
    authors: 'Ebeling, J. M., Timmons, M. B., & Bisogni, J. J. (2006)',
    title: 'Engineering analysis of the stoichiometry of photoautotrophic, autotrophic, and heterotrophic removal of ammonia–nitrogen',
    journal: 'Aquaculture, 257(1–4), 346–358',
  },
];

export const RESEARCH_STORAGE_KEYS = {
  reminders: 'bftsim_reminders_v1',
  projects: 'bftsim_research_projects_v1',
  simulations: 'bftsim_research_sims_v1',
} as const;

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}
