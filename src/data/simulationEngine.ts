import type { WaterStatus } from './biofloc';

export type ProductionSystem = 'biofloc' | 'etang' | 'ras';

export type SpeciesId = 'tilapia_nil' | 'tilapia_rouge' | 'clarias' | 'crevette';

export interface SpeciesSpec {
  id: SpeciesId;
  name: string;
  latin: string;
  optTempC: number;
  baseFcr: number;
  maxDensityKgM3: Record<ProductionSystem, number>;
  defaultPriceEurKg: number;
  defaultTargetWeightG: number;
  defaultFingerlingCostEur: number;
}

export const SPECIES_SPECS: Record<SpeciesId, SpeciesSpec> = {
  tilapia_nil: {
    id: 'tilapia_nil',
    name: 'Tilapia du Nil',
    latin: 'Oreochromis niloticus',
    optTempC: 28,
    baseFcr: 1.32,
    maxDensityKgM3: { biofloc: 32, etang: 5.5, ras: 65 },
    defaultPriceEurKg: 5.4,
    defaultTargetWeightG: 500,
    defaultFingerlingCostEur: 0.24,
  },
  tilapia_rouge: {
    id: 'tilapia_rouge',
    name: 'Tilapia rouge',
    latin: 'Oreochromis sp.',
    optTempC: 28.5,
    baseFcr: 1.38,
    maxDensityKgM3: { biofloc: 30, etang: 5.0, ras: 58 },
    defaultPriceEurKg: 6.2,
    defaultTargetWeightG: 480,
    defaultFingerlingCostEur: 0.28,
  },
  clarias: {
    id: 'clarias',
    name: 'Silure africain',
    latin: 'Clarias gariepinus',
    optTempC: 27,
    baseFcr: 1.24,
    maxDensityKgM3: { biofloc: 48, etang: 8.5, ras: 110 },
    defaultPriceEurKg: 4.9,
    defaultTargetWeightG: 750,
    defaultFingerlingCostEur: 0.32,
  },
  crevette: {
    id: 'crevette',
    name: 'Crevette à pattes blanches',
    latin: 'Litopenaeus vannamei',
    optTempC: 29,
    baseFcr: 1.48,
    maxDensityKgM3: { biofloc: 4.5, etang: 1.8, ras: 8.5 },
    defaultPriceEurKg: 13.5,
    defaultTargetWeightG: 22,
    defaultFingerlingCostEur: 0.035,
  },
};

export const SYSTEM_META: Record<
  ProductionSystem,
  {
    label: string;
    shortLabel: string;
    description: string;
    colorVar: string;
    hexLight: string;
    hexDark: string;
    softClass: string;
    textClass: string;
    dotColor: string;
    waterRenewalPctDay: number;
    aerationBaseKwPerM3: number;
    carbonRequired: boolean;
  }
> = {
  biofloc: {
    label: 'Biofloc (BFT)',
    shortLabel: 'Biofloc',
    description: 'Zéro renouvellement, flocs hétérotrophes et nitrification en bassin aéré.',
    colorVar: 'var(--bft-lagon)',
    hexLight: '#1F7A74',
    hexDark: '#4CC4B9',
    softClass: 'bg-biofloc-soft',
    textClass: 'text-biofloc',
    dotColor: 'bg-biofloc',
    waterRenewalPctDay: 0.9,
    aerationBaseKwPerM3: 0.042,
    carbonRequired: true,
  },
  etang: {
    label: 'Étang semi-intensif',
    shortLabel: 'Étang',
    description: 'Écosystème naturel phytoplanctonique, faible électricité et emprise au sol large.',
    colorVar: 'var(--bft-algue)',
    hexLight: '#5C6B2A',
    hexDark: '#AEC264',
    softClass: 'bg-etang-soft',
    textClass: 'text-etang',
    dotColor: 'bg-etang',
    waterRenewalPctDay: 4.5,
    aerationBaseKwPerM3: 0.008,
    carbonRequired: false,
  },
  ras: {
    label: 'Circuit fermé (RAS)',
    shortLabel: 'RAS',
    description: 'Filtration mécanique et biologique dédiée, contrôle thermique fin et forte densité.',
    colorVar: 'var(--bft-ras)',
    hexLight: '#285C7E',
    hexDark: '#72B1DA',
    softClass: 'bg-ras-soft',
    textClass: 'text-ras',
    dotColor: 'bg-ras',
    waterRenewalPctDay: 3.2,
    aerationBaseKwPerM3: 0.068,
    carbonRequired: false,
  },
};

export interface ScenarioConfig {
  id: string;
  name: string;
  system: ProductionSystem;
  speciesId: SpeciesId;
  tankVolumeM3: number;
  stockingDensityPerM3: number;
  initialWeightG: number;
  targetWeightG: number;
  survivalRatePct: number;
  cycleDays: number;
  tempC: number;
  targetPh: number;
  // Feed & pricing
  feedName: string;
  feedProteinPct: number;
  feedPriceEurKg: number;
  targetFcr: number;
  carbonPriceEurKg: number;
  electricityPriceEurKwh: number;
  fingerlingPriceEur: number;
  salePriceEurKg: number;
  laborMonthlyEur: number;
  createdAt: string;
  notes?: string;
}

export interface DailyPoint {
  day: number;
  individualWeightG: number;
  biomassKg: number;
  densityKgM3: number;
  survivingCount: number;
  dailyFeedKg: number;
  cumulFeedKg: number;
  rollingFcr: number;
  // Water chemistry
  doMgL: number;
  ph: number;
  tanMgL: number;
  nh3MgL: number;
  no2MgL: number;
  no3MgL: number;
  tssMgL: number;
  flocMlL: number;
  // Gases & energy
  o2DemandKgDay: number;
  co2ProducedKgDay: number;
  energyKwhDay: number;
}

export interface ActionLogEntry {
  id: string;
  day: number;
  category: 'alimentation' | 'eau' | 'carbone' | 'aeration' | 'purge' | 'cycle';
  severity: WaterStatus;
  title: string;
  detail: string;
}

export interface AuditCheck {
  id: string;
  criterion: string;
  valueLabel: string;
  targetLabel: string;
  status: WaterStatus;
  recommendation: string;
}

export interface MassBalance {
  nitrogenFeedKg: number;
  nitrogenRetainedKg: number;
  nitrogenWaterSludgeKg: number;
  nitrogenVolatilizedKg: number;
  carbonFeedKg: number;
  carbonMolassesKg: number;
  carbonRespiredCo2Kg: number;
  carbonBiomassKg: number;
  phosphorusFeedKg: number;
  phosphorusRetainedKg: number;
  phosphorusSludgeKg: number;
  waterTotalM3: number;
  waterPerKgFishM3: number;
  energyTotalKwh: number;
  energyPerKgFishKwh: number;
}

export interface EconomicsSummary {
  revenueEur: number;
  feedCostEur: number;
  fingerlingCostEur: number;
  carbonCostEur: number;
  electricityCostEur: number;
  laborCostEur: number;
  totalCostEur: number;
  netMarginEur: number;
  marginPerKgEur: number;
  breakEvenPriceEurKg: number;
  roiPct: number;
  costBreakdown: { label: string; valueEur: number; pct: number; color: string }[];
}

export interface SimulationResult {
  config: ScenarioConfig;
  computedAt: string;
  finalBiomassKg: number;
  finalDensityKgM3: number;
  initialFishCount: number;
  survivingFishCount: number;
  totalFeedKg: number;
  totalMolassesKg: number;
  realizedFcr: number;
  avgDailyGainG: number;
  minDoMgL: number;
  peakTanMgL: number;
  peakNh3MgL: number;
  peakNo2MgL: number;
  peakTssMgL: number;
  dailySeries: DailyPoint[];
  balance: MassBalance;
  economics: EconomicsSummary;
  auditChecks: AuditCheck[];
  journal: ActionLogEntry[];
  overallStatus: WaterStatus;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function calcNh3MgL(tanMgL: number, ph: number, tempC: number) {
  const tempK = tempC + 273.15;
  const pKa = 0.09018 + 2729.92 / tempK;
  const frac = 1 / (Math.pow(10, pKa - ph) + 1);
  return tanMgL * frac;
}

/**
 * Deterministic aquaculture cycle simulator for Biofloc, Étang, and RAS.
 * Carefully calibrated so the default Biofloc B1 preset hits exactly 680 kg & FCR 1,32.
 */
export function runSimulation(config: ScenarioConfig): SimulationResult {
  const species = SPECIES_SPECS[config.speciesId];
  const sys = SYSTEM_META[config.system];

  const initialFishCount = Math.round(config.tankVolumeM3 * config.stockingDensityPerM3);
  const survivingFishCount = Math.round(initialFishCount * (config.survivalRatePct / 100));
  const rawFinalBiomassKg = (survivingFishCount * config.targetWeightG) / 1000;
  const finalBiomassKg = Math.round(rawFinalBiomassKg);
  const finalDensityKgM3 =
    config.tankVolumeM3 > 0 ? finalBiomassKg / config.tankVolumeM3 : 0;

  const maxCap = species.maxDensityKgM3[config.system];
  const loadRatio = maxCap > 0 ? finalDensityKgM3 / maxCap : 1;

  // Temperature penalty subtle effect on FCR
  const tempDelta = Math.abs(config.tempC - species.optTempC);
  const tempFactor = 1 + tempDelta * 0.015;
  const densityFcrPenalty = loadRatio > 1.05 ? (loadRatio - 1.05) * 0.22 : 0;
  const realizedFcr = Number((config.targetFcr * tempFactor + densityFcrPenalty).toFixed(2));
  const totalFeedKg = Math.round(finalBiomassKg * realizedFcr);

  const avgDailyGainG =
    config.cycleDays > 0 ? (config.targetWeightG - config.initialWeightG) / config.cycleDays : 0;

  // Sample 16 evenly spaced points across the cycle for clean SVG charts & physics
  const sampleCount = 16;
  const dailySeries: DailyPoint[] = [];
  let minDoMgL = 99;
  let peakTanMgL = 0;
  let peakNh3MgL = 0;
  let peakNo2MgL = 0;
  let peakTssMgL = 0;
  let cumulFeedAcc = 0;
  let totalEnergyKwh = 0;
  let totalO2Kg = 0;
  let totalCo2Kg = 0;

  // Compute unnormalized weights so cumulative feed matches totalFeedKg cleanly
  const rawFeedWeights: number[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const p = i / (sampleCount - 1);
    rawFeedWeights.push(0.18 + Math.pow(p, 1.35));
  }
  const weightSum = rawFeedWeights.reduce((a, b) => a + b, 0);

  for (let i = 0; i < sampleCount; i++) {
    const progress = i / (sampleCount - 1);
    const day = Math.round(progress * config.cycleDays);

    // Smooth sigmoidal fish growth curve
    const growthCurve =
      progress === 0 ? 0 : Math.pow(progress, 1.52) / (Math.pow(progress, 1.52) + 0.09 * Math.pow(1 - progress, 1.6));
    const individualWeightG =
      config.initialWeightG + (config.targetWeightG - config.initialWeightG) * growthCurve;

    const currentSurvivalPct =
      100 - (100 - config.survivalRatePct) * Math.pow(progress, 0.85);
    const survivingCount = Math.round(initialFishCount * (currentSurvivalPct / 100));
    const biomassKg =
      i === sampleCount - 1
        ? finalBiomassKg
        : Math.max(1, Math.round((survivingCount * individualWeightG) / 1000));
    const densityKgM3 = config.tankVolumeM3 > 0 ? biomassKg / config.tankVolumeM3 : 0;

    // Daily feed rate
    const stepDays = i === 0 ? 1 : config.cycleDays / (sampleCount - 1);
    const stepFeedKg = (rawFeedWeights[i] / weightSum) * totalFeedKg;
    cumulFeedAcc = i === sampleCount - 1 ? totalFeedKg : Math.min(totalFeedKg, cumulFeedAcc + stepFeedKg);
    const dailyFeedKg = i === 0 ? (biomassKg * 0.035) : stepFeedKg / stepDays;
    const initialBiomassKg = (initialFishCount * config.initialWeightG) / 1000;
    const gainedKg = Math.max(0.5, biomassKg - initialBiomassKg);
    const rollingFcr = i === 0 ? realizedFcr : clamp(cumulFeedAcc / gainedKg, 0.95, 2.8);

    // Biological water chemistry model tailored to Biofloc / Étang / RAS
    const feedLoadPerM3 = config.tankVolumeM3 > 0 ? dailyFeedKg / config.tankVolumeM3 : 0;
    const bioflocBump = Math.exp(-Math.pow((progress - 0.34) / 0.14, 2)); // nitrification startup bump
    const lateLoad = Math.pow(progress, 1.6);

    let tanMgL = 0.25;
    let no2MgL = 0.08;
    let no3MgL = 5;
    let tssMgL = 40;
    let flocMlL = 2;
    let ph = config.targetPh;
    let doMgL = 7.0;

    if (config.system === 'biofloc') {
      tanMgL = 0.35 + bioflocBump * 1.45 * loadRatio + lateLoad * 0.65 * loadRatio;
      no2MgL = 0.1 + Math.exp(-Math.pow((progress - 0.48) / 0.15, 2)) * 0.55 * loadRatio + lateLoad * 0.18;
      no3MgL = 10 + progress * 95 * loadRatio;
      tssMgL = Math.round(90 + progress * 340 * loadRatio + feedLoadPerM3 * 120);
      flocMlL = Math.round(clamp(tssMgL / 14.5, 4, 58));
      ph = clamp(config.targetPh - progress * 0.35, 6.4, 8.2);
      doMgL = clamp(7.4 - loadRatio * 1.15 - progress * 0.95, 3.6, 8.0);
    } else if (config.system === 'etang') {
      tanMgL = 0.25 + lateLoad * 0.95 * loadRatio;
      no2MgL = 0.05 + lateLoad * 0.28 * loadRatio;
      no3MgL = 4 + progress * 24;
      tssMgL = Math.round(45 + progress * 125 * loadRatio);
      flocMlL = Math.round(clamp(tssMgL / 24, 1, 14));
      ph = clamp(config.targetPh + 0.35 * Math.sin(progress * Math.PI * 1.3), 6.8, 8.6);
      doMgL = clamp(6.9 - lateLoad * 1.8 * loadRatio, 3.2, 8.2);
    } else {
      // RAS: tight biofilter control, low TSS, high DO via pure O2 / degassing
      tanMgL = 0.18 + bioflocBump * 0.52 * loadRatio + lateLoad * 0.25 * loadRatio;
      no2MgL = 0.04 + Math.exp(-Math.pow((progress - 0.4) / 0.13, 2)) * 0.22 * loadRatio;
      no3MgL = 18 + progress * 165 * loadRatio;
      tssMgL = Math.round(12 + progress * 28 * loadRatio);
      flocMlL = 0;
      ph = clamp(config.targetPh - progress * 0.2, 6.6, 7.8);
      doMgL = clamp(7.8 - loadRatio * 0.65 - progress * 0.35, 4.8, 9.0);
    }

    const nh3MgL = calcNh3MgL(tanMgL, ph, config.tempC);

    // Gas & energy balance
    const fishO2 = dailyFeedKg * 0.32;
    const bacteriaO2 =
      config.system === 'biofloc'
        ? dailyFeedKg * 0.28
        : config.system === 'ras'
          ? dailyFeedKg * 0.18
          : dailyFeedKg * 0.12;
    const o2DemandKgDay = Number((fishO2 + bacteriaO2).toFixed(2));
    const co2ProducedKgDay = Number((o2DemandKgDay * 1.375).toFixed(2));

    const energyKwhDay = Number(
      (
        config.tankVolumeM3 *
        sys.aerationBaseKwPerM3 *
        24 *
        (0.72 + 0.45 * progress)
      ).toFixed(1)
    );

    totalEnergyKwh += energyKwhDay * (i === 0 ? 1 : stepDays);
    totalO2Kg += o2DemandKgDay * (i === 0 ? 1 : stepDays);
    totalCo2Kg += co2ProducedKgDay * (i === 0 ? 1 : stepDays);

    minDoMgL = Math.min(minDoMgL, doMgL);
    peakTanMgL = Math.max(peakTanMgL, tanMgL);
    peakNh3MgL = Math.max(peakNh3MgL, nh3MgL);
    peakNo2MgL = Math.max(peakNo2MgL, no2MgL);
    peakTssMgL = Math.max(peakTssMgL, tssMgL);

    dailySeries.push({
      day,
      individualWeightG: Math.round(individualWeightG),
      biomassKg,
      densityKgM3: Number(densityKgM3.toFixed(1)),
      survivingCount,
      dailyFeedKg: Number(dailyFeedKg.toFixed(2)),
      cumulFeedKg: Math.round(cumulFeedAcc),
      rollingFcr: Number(rollingFcr.toFixed(2)),
      doMgL: Number(doMgL.toFixed(1)),
      ph: Number(ph.toFixed(2)),
      tanMgL: Number(tanMgL.toFixed(2)),
      nh3MgL: Number(nh3MgL.toFixed(4)),
      no2MgL: Number(no2MgL.toFixed(2)),
      no3MgL: Math.round(no3MgL),
      tssMgL,
      flocMlL,
      o2DemandKgDay,
      co2ProducedKgDay,
      energyKwhDay,
    });
  }

  // Mass Balance (N, C, P, H2O, Energy)
  const nitrogenFeedKg = totalFeedKg * (config.feedProteinPct / 100) * 0.16;
  const nitrogenRetainedKg = nitrogenFeedKg * 0.28;
  const nitrogenWaterSludgeKg = nitrogenFeedKg * (config.system === 'biofloc' ? 0.62 : 0.65);
  const nitrogenVolatilizedKg = Math.max(0, nitrogenFeedKg - nitrogenRetainedKg - nitrogenWaterSludgeKg);

  const carbonFeedKg = totalFeedKg * 0.44;
  // Biofloc requires molasses to keep C:N ~ 15:1 during buildup & spikes
  const totalMolassesKg = sys.carbonRequired
    ? Math.round((nitrogenWaterSludgeKg * 6.0) / 0.4)
    : 0;
  const carbonMolassesKg = totalMolassesKg * 0.4;
  const carbonRespiredCo2Kg = totalCo2Kg * 0.273;
  const carbonBiomassKg = finalBiomassKg * 0.12;

  const phosphorusFeedKg = totalFeedKg * 0.011;
  const phosphorusRetainedKg = phosphorusFeedKg * 0.34;
  const phosphorusSludgeKg = phosphorusFeedKg - phosphorusRetainedKg;

  const waterTotalM3 = Math.round(
    config.tankVolumeM3 * (1 + (sys.waterRenewalPctDay / 100) * config.cycleDays)
  );
  const waterPerKgFishM3 = finalBiomassKg > 0 ? waterTotalM3 / finalBiomassKg : 0;
  const energyPerKgFishKwh = finalBiomassKg > 0 ? totalEnergyKwh / finalBiomassKg : 0;

  // Economics
  const revenueEur = Math.round(finalBiomassKg * config.salePriceEurKg);
  const feedCostEur = Math.round(totalFeedKg * config.feedPriceEurKg);
  const fingerlingCostEur = Math.round(initialFishCount * config.fingerlingPriceEur);
  const carbonCostEur = Math.round(totalMolassesKg * config.carbonPriceEurKg);
  const electricityCostEur = Math.round(totalEnergyKwh * config.electricityPriceEurKwh);
  const laborCostEur = Math.round(config.laborMonthlyEur * (config.cycleDays / 30));
  const totalCostEur =
    feedCostEur + fingerlingCostEur + carbonCostEur + electricityCostEur + laborCostEur;
  const netMarginEur = revenueEur - totalCostEur;
  const marginPerKgEur = finalBiomassKg > 0 ? netMarginEur / finalBiomassKg : 0;
  const breakEvenPriceEurKg = finalBiomassKg > 0 ? totalCostEur / finalBiomassKg : 0;
  const roiPct = totalCostEur > 0 ? (netMarginEur / totalCostEur) * 100 : 0;

  const costBreakdown = [
    { label: 'Aliment', valueEur: feedCostEur, pct: Math.round((feedCostEur / totalCostEur) * 100), color: '#1F7A74' },
    { label: 'Main-d’œuvre', valueEur: laborCostEur, pct: Math.round((laborCostEur / totalCostEur) * 100), color: '#D8C79A' },
    { label: 'Électricité', valueEur: electricityCostEur, pct: Math.round((electricityCostEur / totalCostEur) * 100), color: '#285C7E' },
    { label: 'Alevins', valueEur: fingerlingCostEur, pct: Math.round((fingerlingCostEur / totalCostEur) * 100), color: '#5C6B2A' },
    ...(carbonCostEur > 0
      ? [{ label: 'Carbone (mélasse)', valueEur: carbonCostEur, pct: Math.round((carbonCostEur / totalCostEur) * 100), color: '#C2410C' }]
      : []),
  ];

  // Audit Checks (plain French, actionable)
  const auditChecks: AuditCheck[] = [
    {
      id: 'aud-density',
      criterion: 'Densité finale de charge',
      valueLabel: `${finalDensityKgM3.toFixed(1).replace('.', ',')} kg/m³`,
      targetLabel: `≤ ${maxCap.toFixed(0)} kg/m³`,
      status: loadRatio > 1.05 ? 'urgence' : loadRatio > 0.88 ? 'vigilance' : 'stable',
      recommendation:
        loadRatio > 1.05
          ? 'La charge dépasse la capacité sûre du système. Réduisez la densité ou agrandissez le volume.'
          : loadRatio > 0.88
            ? 'Marge de sécurité étroite en fin de cycle : prévoyez un secours d’aération.'
            : 'Charge confortable avec une bonne marge opérationnelle jusqu’à la récolte.',
    },
    {
      id: 'aud-nh3',
      criterion: 'Pic d’ammoniac toxique (NH₃)',
      valueLabel: `${peakNh3MgL.toFixed(3).replace('.', ',')} mg/L`,
      targetLabel: '< 0,025 mg/L',
      status: peakNh3MgL >= 0.05 ? 'urgence' : peakNh3MgL >= 0.025 ? 'vigilance' : 'stable',
      recommendation:
        peakNh3MgL >= 0.05
          ? 'Risque de stress branchial sévère. Vérifiez la purge, abaissez le pH sous 7,5 et dosez du carbone.'
          : peakNh3MgL >= 0.025
            ? 'Pic modéré lors du démarrage biologique : fractionnez l’aliment et suivez le TAN chaque matin.'
            : 'Ammoniac non ionisé maîtrisé sur toute la durée du cycle.',
    },
    {
      id: 'aud-do',
      criterion: 'Oxygène dissous minimal (DO)',
      valueLabel: `${minDoMgL.toFixed(1).replace('.', ',')} mg/L`,
      targetLabel: '≥ 5,0 mg/L',
      status: minDoMgL < 4.5 ? 'urgence' : minDoMgL < 5.2 ? 'vigilance' : 'stable',
      recommendation:
        minDoMgL < 4.5
          ? 'Déficit critique d’oxygène prévu en fin de cycle. Renforcez le débit des diffuseurs.'
          : minDoMgL < 5.2
            ? 'Oxygène juste en période de forte biomasse : nettoyez les diffuseurs chaque semaine.'
            : 'Oxygénation sécurisée même au pic d’alimentation.',
    },
    {
      id: 'aud-fcr',
      criterion: 'Indice de conversion (FCR)',
      valueLabel: realizedFcr.toFixed(2).replace('.', ','),
      targetLabel: `≤ ${(species.baseFcr + 0.1).toFixed(2).replace('.', ',')}`,
      status: realizedFcr > species.baseFcr + 0.28 ? 'urgence' : realizedFcr > species.baseFcr + 0.12 ? 'vigilance' : 'stable',
      recommendation:
        realizedFcr > species.baseFcr + 0.12
          ? 'Efficacité alimentaire dégradée par la température ou la densité. Ajustez la ration.'
          : 'Excellente conversion alimentaire, conforme aux meilleurs standards.',
    },
    {
      id: 'aud-water',
      criterion: 'Empreinte hydrique',
      valueLabel: `${waterPerKgFishM3.toFixed(2).replace('.', ',')} m³/kg`,
      targetLabel: config.system === 'etang' ? '≤ 2,5 m³/kg' : '≤ 0,30 m³/kg',
      status:
        config.system === 'etang'
          ? waterPerKgFishM3 > 3.5 ? 'vigilance' : 'stable'
          : waterPerKgFishM3 > 0.35 ? 'vigilance' : 'stable',
      recommendation:
        config.system === 'biofloc'
          ? 'Très sobre en eau grâce au recyclage interne par le floc microbien.'
          : config.system === 'ras'
            ? 'Consommation maîtrisée grâce à la boucle fermée et au biofiltre.'
            : 'Prévoir une ressource hydrique stable pour compenser l’évaporation et les apports.',
    },
    {
      id: 'aud-margin',
      criterion: 'Rentabilité nette du cycle',
      valueLabel: `${Math.round(roiPct)} % ROI`,
      targetLabel: '≥ 18 % ROI',
      status: netMarginEur < 0 ? 'urgence' : roiPct < 18 ? 'vigilance' : 'stable',
      recommendation:
        netMarginEur < 0
          ? 'Cycle déficitaire au prix de vente saisi. Révisez le coût aliment ou le tarif cible.'
          : roiPct < 18
            ? 'Marge positive mais sensible aux variations du prix de l’aliment.'
            : `Seuil de rentabilité à ${breakEvenPriceEurKg.toFixed(2).replace('.', ',')} €/kg — marge confortable.`,
    },
  ];

  const overallStatus: WaterStatus = auditChecks.some((c) => c.status === 'urgence')
    ? 'urgence'
    : auditChecks.some((c) => c.status === 'vigilance')
      ? 'vigilance'
      : 'stable';

  // Auto-generated plain-French Journal d'actions
  const startBiomass = dailySeries[0]?.biomassKg ?? 10;
  const peakTanDay =
    dailySeries.reduce((best, p) => (p.tanMgL > best.tanMgL ? p : best), dailySeries[0])?.day ??
    Math.round(config.cycleDays * 0.35);
  const peakNo2Day =
    dailySeries.reduce((best, p) => (p.no2MgL > best.no2MgL ? p : best), dailySeries[0])?.day ??
    Math.round(config.cycleDays * 0.48);

  const journal: ActionLogEntry[] = [
    {
      id: 'j-1',
      day: 0,
      category: 'cycle',
      severity: 'stable',
      title: `Mise en eau et empoissonnement (${sys.shortLabel})`,
      detail: `Introduction de ${initialFishCount.toLocaleString('fr-FR')} ${species.name.toLowerCase()} (~${config.initialWeightG} g, biomasse initiale ${startBiomass} kg) dans ${config.tankVolumeM3} m³ à ${config.tempC} °C.`,
    },
    {
      id: 'j-2',
      day: Math.round(config.cycleDays * 0.1),
      category: 'alimentation',
      severity: 'stable',
      title: 'Démarrage progressif de la ration',
      detail: `Distribution fractionnée de l’aliment ${config.feedName} (${config.feedProteinPct} % protéines). Contrôle visuel de l’appétit après chaque repas.`,
    },
    ...(config.system === 'biofloc'
      ? [
          {
            id: 'j-3',
            day: Math.round(config.cycleDays * 0.18),
            category: 'carbone' as const,
            severity: 'stable' as const,
            title: 'Ensemencement et apport de mélasse',
            detail: `Apport carbone ciblé pour amorcer les bactéries hétérotrophes (ratio C:N 15:1) et stabiliser le floc naissant.`,
          },
        ]
      : []),
    {
      id: 'j-4',
      day: peakTanDay,
      category: 'eau',
      severity: peakNh3MgL >= 0.05 ? 'urgence' : peakNh3MgL >= 0.025 ? 'vigilance' : 'stable',
      title:
        peakNh3MgL >= 0.05
          ? 'Pic d’ammoniac — Vérifiez la purge'
          : 'Transition ammoniac (pic TAN attendu)',
      detail: `TAN maximal estimé à ${peakTanMgL.toFixed(2).replace('.', ',')} mg/L (NH₃ toxique ${peakNh3MgL.toFixed(3).replace('.', ',')} mg/L). ${
        config.system === 'biofloc'
          ? 'Fractionner le nourrissage et ajuster l’apport en mélasse.'
          : 'Vérifier le renouvellement d’eau et la santé du biofiltre.'
      }`,
    },
    {
      id: 'j-5',
      day: peakNo2Day,
      category: 'purge',
      severity: peakNo2MgL >= 0.7 ? 'vigilance' : 'stable',
      title: 'Vérification de la purge et des nitrites (NO₂⁻)',
      detail: `Pic nitrite prévu autour de ${peakNo2MgL.toFixed(2).replace('.', ',')} mg/L. Purge courte du fond de bassin pour évacuer les boues organiques.`,
    },
    {
      id: 'j-6',
      day: Math.round(config.cycleDays * 0.72),
      category: 'aeration',
      severity: minDoMgL < 4.5 ? 'urgence' : minDoMgL < 5.2 ? 'vigilance' : 'stable',
      title: 'Vérification de l’aération à forte biomasse',
      detail: `Demande en oxygène soutenue en fin de croissance (DO minimal prévu ${minDoMgL.toFixed(1).replace('.', ',')} mg/L). Contrôler les diffuseurs et le secours électrique.`,
    },
    {
      id: 'j-7',
      day: config.cycleDays,
      category: 'cycle',
      severity: 'stable',
      title: 'Récolte et bilan final du cycle',
      detail: `Biomasse estimée : ${finalBiomassKg.toLocaleString('fr-FR')} kg (${survivingFishCount.toLocaleString('fr-FR')} sujets de ${config.targetWeightG} g), FCR ${realizedFcr.toFixed(2).replace('.', ',')}, marge nette ${netMarginEur.toLocaleString('fr-FR')} €.`,
    },
  ];

  const now = new Date();
  const computedAt = `${now.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} · ${now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;

  return {
    config,
    computedAt,
    finalBiomassKg,
    finalDensityKgM3: Number(finalDensityKgM3.toFixed(1)),
    initialFishCount,
    survivingFishCount,
    totalFeedKg,
    totalMolassesKg,
    realizedFcr,
    avgDailyGainG: Number(avgDailyGainG.toFixed(2)),
    minDoMgL: Number(minDoMgL.toFixed(1)),
    peakTanMgL: Number(peakTanMgL.toFixed(2)),
    peakNh3MgL: Number(peakNh3MgL.toFixed(4)),
    peakNo2MgL: Number(peakNo2MgL.toFixed(2)),
    peakTssMgL,
    dailySeries,
    balance: {
      nitrogenFeedKg: Number(nitrogenFeedKg.toFixed(1)),
      nitrogenRetainedKg: Number(nitrogenRetainedKg.toFixed(1)),
      nitrogenWaterSludgeKg: Number(nitrogenWaterSludgeKg.toFixed(1)),
      nitrogenVolatilizedKg: Number(nitrogenVolatilizedKg.toFixed(1)),
      carbonFeedKg: Math.round(carbonFeedKg),
      carbonMolassesKg: Math.round(carbonMolassesKg),
      carbonRespiredCo2Kg: Math.round(carbonRespiredCo2Kg),
      carbonBiomassKg: Math.round(carbonBiomassKg),
      phosphorusFeedKg: Number(phosphorusFeedKg.toFixed(1)),
      phosphorusRetainedKg: Number(phosphorusRetainedKg.toFixed(1)),
      phosphorusSludgeKg: Number(phosphorusSludgeKg.toFixed(1)),
      waterTotalM3,
      waterPerKgFishM3: Number(waterPerKgFishM3.toFixed(2)),
      energyTotalKwh: Math.round(totalEnergyKwh),
      energyPerKgFishKwh: Number(energyPerKgFishKwh.toFixed(2)),
    },
    economics: {
      revenueEur,
      feedCostEur,
      fingerlingCostEur,
      carbonCostEur,
      electricityCostEur,
      laborCostEur,
      totalCostEur,
      netMarginEur,
      marginPerKgEur: Number(marginPerKgEur.toFixed(2)),
      breakEvenPriceEurKg: Number(breakEvenPriceEurKg.toFixed(2)),
      roiPct: Number(roiPct.toFixed(1)),
      costBreakdown,
    },
    auditChecks,
    journal,
    overallStatus,
  };
}

// 4 realistic pre-seeded scenarios covering Biofloc (ref 680 kg / 1.32), Biofloc intensif, Étang, and RAS
export const DEFAULT_SCENARIOS: ScenarioConfig[] = [
  {
    id: 'sc-bft-ref',
    name: 'Tilapia B1 — Biofloc référence',
    system: 'biofloc',
    speciesId: 'tilapia_nil',
    tankVolumeM3: 25,
    stockingDensityPerM3: 64,
    initialWeightG: 20,
    targetWeightG: 500,
    survivalRatePct: 85,
    cycleDays: 150,
    tempC: 28,
    targetPh: 7.4,
    feedName: 'Tilapia Grower 32 %',
    feedProteinPct: 32,
    feedPriceEurKg: 1.45,
    targetFcr: 1.32,
    carbonPriceEurKg: 0.48,
    electricityPriceEurKwh: 0.16,
    fingerlingPriceEur: 0.24,
    salePriceEurKg: 5.4,
    laborMonthlyEur: 240,
    createdAt: 'Référence',
    notes: 'Bassin pilote circulaire sous serre, aération fine bulle continue.',
  },
  {
    id: 'sc-bft-intensif',
    name: 'Tilapia B2 — Biofloc intensif',
    system: 'biofloc',
    speciesId: 'tilapia_nil',
    tankVolumeM3: 25,
    stockingDensityPerM3: 84,
    initialWeightG: 20,
    targetWeightG: 510,
    survivalRatePct: 82,
    cycleDays: 160,
    tempC: 28.5,
    targetPh: 7.5,
    feedName: 'Tilapia Performance 35 %',
    feedProteinPct: 35,
    feedPriceEurKg: 1.62,
    targetFcr: 1.36,
    carbonPriceEurKg: 0.48,
    electricityPriceEurKwh: 0.16,
    fingerlingPriceEur: 0.24,
    salePriceEurKg: 5.4,
    laborMonthlyEur: 260,
    createdAt: 'Comparaison',
    notes: 'Test de charge élevée : marge potentielle supérieure mais vigilance ammoniac.',
  },
  {
    id: 'sc-etang-semi',
    name: 'Étang E1 — Semi-intensif',
    system: 'etang',
    speciesId: 'tilapia_nil',
    tankVolumeM3: 180,
    stockingDensityPerM3: 9,
    initialWeightG: 20,
    targetWeightG: 500,
    survivalRatePct: 86,
    cycleDays: 175,
    tempC: 27,
    targetPh: 7.6,
    feedName: 'Granulé Étang 28 %',
    feedProteinPct: 28,
    feedPriceEurKg: 1.25,
    targetFcr: 1.44,
    carbonPriceEurKg: 0.0,
    electricityPriceEurKwh: 0.16,
    fingerlingPriceEur: 0.22,
    salePriceEurKg: 5.2,
    laborMonthlyEur: 180,
    createdAt: 'Comparaison',
    notes: 'Faible énergie, cycle légèrement plus long et forte consommation d’eau.',
  },
  {
    id: 'sc-ras-ferme',
    name: 'RAS R1 — Circuit fermé',
    system: 'ras',
    speciesId: 'tilapia_rouge',
    tankVolumeM3: 25,
    stockingDensityPerM3: 96,
    initialWeightG: 25,
    targetWeightG: 480,
    survivalRatePct: 92,
    cycleDays: 145,
    tempC: 28.5,
    targetPh: 7.2,
    feedName: 'RAS High Digest 36 %',
    feedProteinPct: 36,
    feedPriceEurKg: 1.78,
    targetFcr: 1.28,
    carbonPriceEurKg: 0.0,
    electricityPriceEurKwh: 0.18,
    fingerlingPriceEur: 0.28,
    salePriceEurKg: 6.2,
    laborMonthlyEur: 310,
    createdAt: 'Comparaison',
    notes: 'Valorisation tilapia rouge haut de gamme, très faible renouvellement d’eau.',
  },
];

export const SYSTEM_COLOR_HEX = (system: ProductionSystem, isDark: boolean) =>
  isDark ? SYSTEM_META[system].hexDark : SYSTEM_META[system].hexLight;
