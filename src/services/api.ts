export type StatutPlan = 'calcul' | 'pret' | 'echec';
export type TypeEntree = 'mesure' | 'tache' | 'bilan' | 'message';
export type EtatTache = 'fait' | 'defait' | 'plus_tard' | 'annule';

export interface Sante {
  etat: string;
  api: number;
  app_min: number;
}

export interface Moi {
  ferme: string;
  ferme_id: number;
  nom?: string | null;
}

export interface DateServeur {
  date: string;
}

export interface ChampFiche {
  cle: string;
  libelle: string;
  groupe: string;
  type: 'nombre' | 'entier' | 'booleen' | 'choix' | 'date' | 'texte';
  unite: string;
  aide: string;
  defaut?: string | number | boolean | null;
  mini?: number | null;
  maxi?: number | null;
  pas?: number | null;
  choix: string[][];
}

export interface Fiche {
  nom: string;
  mise_en_eau: string;
  duree_j: number;
  n_poissons?: number | null;
  volume_m3?: number | null;
  monnaie?: string | null;
  [cle: string]: unknown;
}

export interface PlanResume {
  id: number;
  statut: StatutPlan | string;
  version?: number | null;
  message?: string | null;
  progression?: number | null;
  fiche_calage?: { nom: string; version: number } | null;
}

export interface ResumeBassin {
  bassin: string;
  nom: string;
  fiche: Fiche;
  monnaie: string;
  jour: number;
  archive_le?: string | null;
  plan?: PlanResume | null;
}

export interface Tache {
  id: string;
  moment: string;
  heure?: string | null;
  type: string;
  titre: string;
  quantite?: number | null;
  unite: string;
  pourquoi: string;
  cles: string[];
}

export interface Prelevement {
  cle: string;
  libelle: string;
  unite: string;
  quand: string;
  si_fait: boolean;
  rappel: boolean;
  aide: string;
  mini: number;
  maxi: number;
  pas: number;
}

export interface Consigne {
  j: number;
  aliment_kg: number;
  repas: number;
  aliment_par_repas_kg: number;
  heures_repas: string[];
  carbone_source?: string | null;
  carbone_kg?: number;
  bicarbonate_kg?: number;
  purge_m3?: number;
  echange_m3?: number;
  curage_boues_kg?: number;
  sel_kg?: number;
  phosphore_g?: number;
}

export interface Message {
  id: number;
  bassin: string;
  auteur: string;
  texte: string;
  cree_le: string;
  statut: string;
  lu_le?: string | null;
  fait_le?: string | null;
  reponse: string;
  repondu_le?: string | null;
  reponse_vue: number;
}

export interface Journee {
  j: number;
  date: string;
  duree_d: number;
  hors_cycle: boolean;
  plan?: {
    id: number;
    statut: StatutPlan | string;
    message?: string | null;
    version?: number | null;
  } | null;
  consignes?: Consigne | null;
  prelevements: Prelevement[];
  taches: Tache[];
  o2_horaire: (number | null)[];
  prevu: Record<string, number | null>;
  saisi: Record<string, number | null>;
  alertes: string[];
  actions_alerte: string[];
  rappels: string[];
  messages: Message[];
}

export interface JourneeBassin {
  bassin: string;
  nom: string;
  journee: Journee;
}

export interface JourneeFerme {
  date: string;
  bassins: JourneeBassin[];
}

export interface Repere {
  libelle: string;
  unite: string;
  bas?: number | null;
  haut?: number | null;
  texte: string;
  source: string;
}

export interface Mesure {
  cle: string;
  libelle: string;
  unite: string;
  mini: number;
  maxi: number;
  pas: number;
  groupe: string;
  aide: string;
  seuil?: {
    bas?: number | null;
    haut?: number | null;
    texte: string;
    source: string;
  } | null;
}

export interface Comparaison {
  plan?: { id: number; statut: StatutPlan | string } | null;
  prevu?: Record<string, (number | null)[]> | null;
  unites: Record<string, string[]>;
  resume?: ResumePlan | null;
  reel: Record<string, number[][]>;
}

export interface PlanLigne {
  id: number;
  bassin: string;
  statut: StatutPlan | string;
  version?: number | null;
  message?: string | null;
  progression?: number | null;
  duree_d?: number | null;
  cree_le?: string | null;
  pret_le?: string | null;
  calcul_id?: number | null;
  empreinte_modele?: string | null;
  reference?: number | null;
  fiche_calage?: { nom: string; version: number } | null;
}

/** Ce que les chiffres du plan ne disent pas seuls (coupure de courant, coûts oubliés…). */
export interface Avertissement {
  cle: string;
  niveau: 'important' | 'info' | string;
  titre: string;
  texte: string;
}

export interface ResumePlan {
  aliment_total_kg?: number | null;
  biomasse_finale_kg?: number | null;
  fcr?: number | null;
  poids_final_g?: number | null;
  survie_pct?: number | null;
  marge?: number | null;
  libelle_marge?: string | null;
  /** Trois cas : prudent, prévu, bon. Absent d'un plan calculé avant le 27/12/2026. */
  marges?: Record<string, number | null> | null;
  marges_texte?: string | null;
  monnaie?: string | null;
  [cle: string]: unknown;
}

export interface ContenuPlan {
  duree_d: number;
  consignes: Consigne[];
  series: Record<string, (number | null)[]>;
  unites: Record<string, string[]>;
  resume: ResumePlan;
  avertissements?: Avertissement[] | null;
  o2_horaire?: (number | null)[][];
  taches?: Tache[][];
  protocole?: Record<string, unknown> | null;
  [cle: string]: unknown;
}

export interface Plan {
  plan: PlanLigne;
  mise_en_eau: string;
  contenu?: ContenuPlan | null;
}

export interface EntreeJournal {
  uuid: string;
  type: TypeEntree;
  bassin: string;
  jour?: number;
  corps: Record<string, unknown>;
}

export interface EntreeRecue {
  uuid: string;
  type: string;
  bassin: string;
  jour: number;
  corps: Record<string, unknown>;
  par: string;
  recu_le: string;
}

export interface ReponseJournal {
  acceptees: string[];
  doublons: number;
  refusees: { uuid: string; motif: string }[];
}

// Alias rétrocompatibles pour les écrans existants avant les étapes 4-6
export type ApiSanteResponse = Sante;
export type ApiMoiResponse = Moi;
export type ApiPlanMeta = PlanResume;
export type ApiResumeBassin = ResumeBassin;
export type ApiRepere = Repere;
export type JournalEntryType = TypeEntree;
export type ApiReponseJournal = ReponseJournal;
export type ApiEntreeRecue = EntreeRecue;

export interface ApiConfig {
  baseUrl: string;
  accessCode: string;
  farmId: number | null;
  farmName: string;
  userName: string;
  lastSyncedAt: string | null;
}

export interface JournalQueueItem {
  uuid: string;
  type: TypeEntree;
  bassin: string;
  jour?: number | null;
  corps: Record<string, unknown>;
  createdAt: string;
  farmId?: number | null;
  baseUrl?: string | null;
  refus?: string;
  attenteConfirmationFerme?: boolean;
  erreurMigration?: string;
  aVerifier?: boolean;
}

export interface UnreadableQueueInfo {
  rawStrings: string[];
  entries: unknown[];
  updatedAt: string;
}

export interface OfflineFarmCache {
  farmId: number | null;
  baseUrl: string;
  bassins: ResumeBassin[];
  journeeFerme: JourneeFerme | null;
  bassinsSavedAt: string | null;
  journeeSavedAt: string | null;
}

export function getJourneeStaleLabel(
  journeeDate: string | null | undefined,
  referenceDate: Date = new Date()
): string | null {
  const parsed = parseDateOnly(journeeDate);
  const today = toLocalDateOnly(referenceDate);
  if (!parsed || !today) return null;
  if (
    parsed.year !== today.year ||
    parsed.month !== today.month ||
    parsed.day !== today.day
  ) {
    const jj = String(parsed.day).padStart(2, '0');
    const mm = String(parsed.month).padStart(2, '0');
    return `Journée du ${jj}/${mm}, pas à jour`;
  }
  return null;
}

export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;
  retryAfterSec?: number;

  constructor(
    message: string,
    opts: { status?: number; isNetworkError?: boolean; retryAfterSec?: number } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = opts.status ?? 0;
    this.isNetworkError = Boolean(opts.isNetworkError);
    this.retryAfterSec = opts.retryAfterSec;
  }
}

export const API_CONFIG_KEY = 'bftsim_api_config_v1';
export const SYNC_QUEUE_KEY = 'bftsim_sync_queue_v1';
export const SYNC_QUEUE_BACKUP_KEY = 'bftsim_sync_queue_v1_sauvegarde';
export const SYNC_QUEUE_UNREADABLE_KEY = 'bftsim_sync_queue_v1_illisible';
export const OFFLINE_CACHE_KEY = 'bftsim_offline_cache_v1';
export const APP_CLIENT_VERSION = 1;
const DEFAULT_TIMEOUT_MS = 15000;
const JOURNAL_BATCH_MAX = 50;

export const DEFAULT_API_CONFIG: ApiConfig = {
  baseUrl:
    (import.meta.env?.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '') ??
    '',
  accessCode: '',
  farmId: null,
  farmName: '',
  userName: '',
  lastSyncedAt: null,
};

export function normalizeBaseUrl(raw: string): string {
  let cleaned = raw.trim();
  if (!cleaned) return '';

  if (!/^https?:\/\//i.test(cleaned) && !cleaned.startsWith('/')) {
    const isLocalHost = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(
      cleaned
    );
    cleaned = `${isLocalHost ? 'http' : 'https'}://${cleaned}`;
  }

  cleaned = cleaned.replace(/\/+$/, '');
  if (cleaned.toLowerCase().endsWith('/api')) {
    cleaned = cleaned.slice(0, -4).replace(/\/+$/, '');
  }
  return cleaned;
}

export function loadApiConfig(): ApiConfig {
  try {
    const raw = localStorage.getItem(API_CONFIG_KEY);
    if (!raw) return DEFAULT_API_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ApiConfig>;
    return {
      ...DEFAULT_API_CONFIG,
      ...parsed,
      baseUrl: normalizeBaseUrl(parsed.baseUrl ?? DEFAULT_API_CONFIG.baseUrl),
      accessCode: (parsed.accessCode ?? '').trim(),
    };
  } catch {
    return DEFAULT_API_CONFIG;
  }
}

export function saveApiConfig(config: ApiConfig): void {
  try {
    localStorage.setItem(
      API_CONFIG_KEY,
      JSON.stringify({
        ...config,
        baseUrl: normalizeBaseUrl(config.baseUrl),
        accessCode: config.accessCode.trim(),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function parseDateOnly(
  raw: unknown
): { year: number; month: number; day: number } | null {
  if (typeof raw !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  return { year, month, day };
}

export function toLocalDateOnly(
  input: Date | string = new Date()
): { year: number; month: number; day: number } | null {
  if (typeof input === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
      return parseDateOnly(input);
    }
    const parsed = new Date(input);
    if (Number.isNaN(parsed.getTime())) return null;
    return {
      year: parsed.getFullYear(),
      month: parsed.getMonth() + 1,
      day: parsed.getDate(),
    };
  }
  if (Number.isNaN(input.getTime())) return null;
  return {
    year: input.getFullYear(),
    month: input.getMonth() + 1,
    day: input.getDate(),
  };
}

export function computeJourFromMiseEnEau(
  miseEnEau: unknown,
  referenceDate: Date | string = new Date()
): number | null {
  const start = parseDateOnly(miseEnEau);
  const ref = toLocalDateOnly(referenceDate);
  if (!start || !ref) return null;
  const startUtc = Date.UTC(start.year, start.month - 1, start.day);
  const refUtc = Date.UTC(ref.year, ref.month - 1, ref.day);
  return Math.round((refUtc - startUtc) / 86_400_000);
}

export function createEntryUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
    return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex
      .slice(6, 8)
      .join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
  }
  return `bft-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function parseQueueNumber(val: unknown): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val === 'string') {
    const cleaned = val.trim().replace(/\s+/g, '').replace(',', '.');
    if (!cleaned || !/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(cleaned)) {
      return null;
    }
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

const knownServerTaskIds = new Set<string>();

export function registerKnownServerTaskIds(ids: string[]): void {
  for (const id of ids) {
    if (id && typeof id === 'string') {
      knownServerTaskIds.add(id.trim());
    }
  }
}

const TITRES_TACHES: Record<string, string> = {
  'mesures-matin': 'Mesures du matin',
  pesee: 'Pesée',
  'releve-soir': 'Relevé du soir',
  'apport-carbone_kg': 'Carbone',
  'apport-bicarbonate_kg': 'Bicarbonate',
  'apport-purge_m3': 'Purge des boues',
  'apport-echange_m3': 'Renouvellement d’eau',
  'apport-curage_boues_kg': 'Curage du fond',
  'apport-sel_kg': 'Sel',
  'apport-phosphore_g': 'Phosphore',
  'apport-probiotique': 'Probiotique',
};

/** Nom lisible d'une tâche du serveur ; l'identifiant lui-même s'il est inconnu. */
export function titreTache(id: string): string {
  return id.startsWith('repas-') ? `Repas de ${id.slice(6)}` : (TITRES_TACHES[id] ?? id);
}

export function isAllowedTaskId(tache: string, extraAllowedIds?: Set<string>): boolean {
  if (knownServerTaskIds.has(tache)) {
    return true;
  }
  if (extraAllowedIds && extraAllowedIds.has(tache)) {
    return true;
  }
  if (
    tache === 'mesures-matin' ||
    tache === 'mesures-midi' ||
    tache === 'mesures-soir' ||
    tache === 'pesee' ||
    tache === 'releve-soir' ||
    tache === 'releve-matin' ||
    tache === 'purge' ||
    tache === 'echange' ||
    tache === 'curage-boues' ||
    tache === 'curage' ||
    tache === 'sel' ||
    tache === 'bicarbonate' ||
    tache === 'probiotique' ||
    tache === 'floc'
  ) {
    return true;
  }
  if (/^repas-\d{2}:\d{2}$/.test(tache)) {
    return true;
  }
  if (tache.startsWith('apport-')) {
    return true;
  }
  return false;
}


export function backupSyncQueueOnce(rawQueueJson: string | null): void {
  if (!rawQueueJson) return;
  try {
    if (localStorage.getItem(SYNC_QUEUE_BACKUP_KEY) === null) {
      localStorage.setItem(SYNC_QUEUE_BACKUP_KEY, rawQueueJson);
    }
  } catch {
    // ignore storage errors
  }
}

export function getUnreadableQueueInfo(): UnreadableQueueInfo {
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_UNREADABLE_KEY);
    if (!raw) return { rawStrings: [], entries: [], updatedAt: '' };
    const parsed = JSON.parse(raw) as Partial<UnreadableQueueInfo>;
    return {
      rawStrings: Array.isArray(parsed.rawStrings) ? parsed.rawStrings : [],
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return { rawStrings: [], entries: [], updatedAt: '' };
  }
}

export function clearUnreadableQueueInfo(): void {
  try {
    localStorage.removeItem(SYNC_QUEUE_UNREADABLE_KEY);
  } catch {
    // ignore storage errors
  }
}

function recordUnreadableQueueData(opts: {
  rawString?: string;
  entries?: unknown[];
}): boolean {
  const current = getUnreadableQueueInfo();
  const rawSet = new Set(current.rawStrings);
  if (opts.rawString && opts.rawString.trim()) {
    rawSet.add(opts.rawString);
  }

  const entryKeys = new Set(
    current.entries.map((e) => {
      try {
        return JSON.stringify(e);
      } catch {
        return String(e);
      }
    })
  );
  const nextEntries = [...current.entries];
  for (const item of opts.entries ?? []) {
    let key: string;
    try {
      key = JSON.stringify(item);
    } catch {
      key = String(item);
    }
    if (!entryKeys.has(key)) {
      entryKeys.add(key);
      nextEntries.push(item);
    }
  }

  const payload: UnreadableQueueInfo = {
    rawStrings: Array.from(rawSet),
    entries: nextEntries,
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(SYNC_QUEUE_UNREADABLE_KEY, JSON.stringify(payload));
  } catch {
    return false;
  }

  // Relire la copie pour vérifier qu'elle contient bien les données
  try {
    const reread = getUnreadableQueueInfo();
    if (opts.rawString && opts.rawString.trim() && !reread.rawStrings.includes(opts.rawString)) {
      return false;
    }
    if ((opts.entries ?? []).length > 0 && reread.entries.length < nextEntries.length) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isReadableRawQueueEntry(raw: unknown): raw is JournalQueueItem {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  if (
    obj.type !== 'mesure' &&
    obj.type !== 'tache' &&
    obj.type !== 'bilan' &&
    obj.type !== 'message'
  ) {
    return false;
  }
  if (typeof obj.bassin !== 'string') {
    return false;
  }
  return true;
}

function isRawQueueStringUnreadable(raw: string | null): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = JSON.parse(raw);
    return !Array.isArray(parsed);
  } catch {
    return true;
  }
}

export function migrateQueueItemFormat(raw: JournalQueueItem): JournalQueueItem {
  const uuid =
    typeof raw.uuid === 'string' && raw.uuid.trim() ? raw.uuid : createEntryUuid();
  const corps = raw.corps && typeof raw.corps === 'object' ? { ...raw.corps } : {};
  let nextCorps: Record<string, unknown> = corps;
  let erreurMigration = raw.erreurMigration;
  let refus = raw.refus;
  let aVerifier = Boolean(raw.aVerifier);

  const hasFarmId =
    typeof raw.farmId === 'number' && Number.isInteger(raw.farmId);
  const hasBaseUrl = typeof raw.baseUrl === 'string';
  const normalizedItemBaseUrl = hasBaseUrl
    ? normalizeBaseUrl(raw.baseUrl as string)
    : null;

  // Toute entrée mesure, tache ou bilan sans farmId ou sans baseUrl est une ancienne entrée -> aVerifier = true
  if (
    (!hasFarmId || !hasBaseUrl) &&
    (raw.type === 'mesure' || raw.type === 'tache' || raw.type === 'bilan')
  ) {
    aVerifier = true;
    erreurMigration =
      erreurMigration ??
      (!hasFarmId
        ? 'Ancienne saisie sans identifiant de ferme : rattachez puis vérifiez les valeurs avant envoi.'
        : 'Ancienne saisie sans adresse de serveur : rattachez puis vérifiez les valeurs avant envoi.');
  }

  if (raw.type === 'mesure') {
    const hasNestedValeurs =
      corps.valeurs &&
      typeof corps.valeurs === 'object' &&
      !Array.isArray(corps.valeurs);

    const sourceVals = hasNestedValeurs
      ? (corps.valeurs as Record<string, unknown>)
      : corps;

    const valeurs: Record<string, number> = {};
    let hasUnconvertible = false;

    for (const [k, v] of Object.entries(sourceVals)) {
      if (!hasNestedValeurs && k === 'remarque') continue;
      const key = k === 'temp_c' ? 'temp' : k;
      const num = parseQueueNumber(v);
      if (num === null) {
        hasUnconvertible = true;
        break;
      }
      if (!(key in valeurs)) {
        valeurs[key] = num;
      }
    }

    const remarque =
      typeof corps.remarque === 'string' && corps.remarque.trim()
        ? corps.remarque.trim()
        : undefined;

    if (hasUnconvertible) {
      nextCorps = corps;
      aVerifier = true;
      erreurMigration =
        erreurMigration ??
        'Valeur non numérique détectée : vérification requise avant envoi.';
    } else {
      nextCorps = {
        valeurs,
        ...(remarque ? { remarque } : {}),
      };
      if (!hasNestedValeurs) {
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          'Ancien relevé à vérifier (des valeurs étaient préremplies ou mises à 0) : contrôlez ou videz les champs avant envoi.';
      } else if (Object.keys(valeurs).length === 0 && !remarque) {
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          'Mesure vide (aucune valeur ni remarque) : complétez ou abandonnez cette saisie.';
      }
    }
  } else if (raw.type === 'tache') {
    const isModernTask =
      typeof corps.tache === 'string' && typeof corps.etat === 'string';
    if (isModernTask) {
      const tache = String(corps.tache);
      const etat = String(corps.etat);
      if (!tache || !isAllowedTaskId(tache)) {
        nextCorps = corps;
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          `Tâche «\u00A0${tache || '?'}\u00A0» non reconnue : choisissez une tâche du jour ou abandonnez.`;
      } else if (!['fait', 'defait', 'plus_tard', 'annule'].includes(etat)) {
        nextCorps = corps;
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          `État de tâche «\u00A0${etat}\u00A0» invalide : vérification requise.`;
      } else {
        nextCorps = { tache, etat };
      }
    } else {
      const tache =
        typeof corps.tache === 'string'
          ? corps.tache
          : typeof corps.tache_id === 'string'
          ? corps.tache_id
          : '';
      const etat =
        typeof corps.etat === 'string' &&
        ['fait', 'defait', 'plus_tard', 'annule'].includes(corps.etat)
          ? corps.etat
          : typeof corps.fait === 'boolean'
          ? corps.fait
            ? 'fait'
            : 'defait'
          : null;

      if (!tache || !isAllowedTaskId(tache)) {
        nextCorps = corps;
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          `Ancienne tâche «\u00A0${tache || '?'}\u00A0» à vérifier : non reconnue pour envoi automatique.`;
      } else if (etat === null) {
        nextCorps = corps;
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          `Ancienne tâche «\u00A0${tache}\u00A0» sans état (fait/défait) : vérification requise.`;
      } else {
        nextCorps = { tache, etat };
      }
    }
  } else if (raw.type === 'bilan') {
    const hasLegacyKeys =
      'comportements' in corps || 'couleur_eau' in corps || 'horodatage' in corps;
    if (hasLegacyKeys) {
      const parts: string[] = [];
      if (Array.isArray(corps.comportements) && corps.comportements.length > 0) {
        parts.push(
          `Comportement : ${corps.comportements.map((v) => String(v)).join(', ')}`
        );
      }
      if (typeof corps.couleur_eau === 'string' && corps.couleur_eau.trim()) {
        parts.push(`Eau : ${corps.couleur_eau.trim()}`);
      }
      if (typeof corps.observations === 'string' && corps.observations.trim()) {
        parts.push(corps.observations.trim());
      }
      const observations = parts.join('. ').slice(0, 1000);
      const mortsParsed =
        'morts' in corps && corps.morts !== undefined && corps.morts !== null
          ? parseQueueNumber(corps.morts)
          : undefined;
      if (mortsParsed === null) {
        nextCorps = corps;
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          'Ancien bilan avec nombre de morts invalide : vérification requise.';
      } else {
        nextCorps = {
          ...(mortsParsed !== undefined ? { morts: mortsParsed } : {}),
          ...(observations ? { observations } : {}),
        };
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          'Ancien bilan à vérifier (des valeurs étaient préremplies) : contrôlez avant envoi.';
      }
    } else {
      let mortsCleaned: number | undefined = undefined;
      let mortsInvalid = false;
      if (
        'morts' in corps &&
        corps.morts !== undefined &&
        corps.morts !== null &&
        corps.morts !== ''
      ) {
        const parsed = parseQueueNumber(corps.morts);
        if (parsed === null || parsed < 0 || !Number.isInteger(parsed)) {
          mortsInvalid = true;
        } else {
          mortsCleaned = parsed;
        }
      }
      const obsCleaned =
        typeof corps.observations === 'string' && corps.observations.trim()
          ? corps.observations.trim().slice(0, 1000)
          : undefined;

      if (mortsInvalid) {
        nextCorps = corps;
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          'Nombre de morts invalide : un entier positif est attendu.';
      } else if (mortsCleaned === undefined && !obsCleaned) {
        nextCorps = corps;
        aVerifier = true;
        erreurMigration =
          erreurMigration ??
          'Bilan vide (aucun mort ni observation) : complétez ou abandonnez cette saisie.';
      } else {
        nextCorps = {
          ...(mortsCleaned !== undefined ? { morts: mortsCleaned } : {}),
          ...(obsCleaned ? { observations: obsCleaned } : {}),
        };
      }
    }
  } else if (raw.type === 'message') {
    const rawMsgId = corps.message;
    const messageId =
      typeof rawMsgId === 'number' && Number.isInteger(rawMsgId)
        ? rawMsgId
        : parseQueueNumber(rawMsgId);
    const hasMessageId = messageId !== null && Number.isInteger(messageId);
    const statut =
      typeof corps.statut === 'string' ? corps.statut.trim() : '';
    const reponse =
      typeof corps.reponse === 'string' && corps.reponse.trim()
        ? corps.reponse.trim().slice(0, 1000)
        : undefined;

    if (!hasMessageId) {
      const msgErr =
        'Ancien message sans identifiant serveur : impossible à envoyer.';
      erreurMigration = erreurMigration ?? msgErr;
      refus = refus ?? msgErr;
      nextCorps = corps;
    } else if (!['lu', 'fait'].includes(statut)) {
      const msgErr = `Statut de message «\u00A0${statut}\u00A0» invalide (lu ou fait attendu).`;
      erreurMigration = erreurMigration ?? msgErr;
      refus = refus ?? msgErr;
      nextCorps = corps;
    } else {
      nextCorps = {
        message: messageId,
        statut,
        ...(reponse ? { reponse } : {}),
      };
    }
  }

  if (
    raw.type !== 'message' &&
    raw.jour !== undefined &&
    raw.jour !== null &&
    (typeof raw.jour !== 'number' || !Number.isInteger(raw.jour))
  ) {
    refus = refus ?? 'Jour invalide : un nombre entier est attendu.';
  }

  const hasValidIdentity = hasFarmId && hasBaseUrl;

  return {
    ...raw,
    uuid,
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt
        ? raw.createdAt
        : new Date().toISOString(),
    corps: nextCorps,
    farmId: hasFarmId ? raw.farmId : null,
    baseUrl: normalizedItemBaseUrl,
    ...(hasValidIdentity
      ? { attenteConfirmationFerme: false }
      : { attenteConfirmationFerme: true }),
    ...(aVerifier ? { aVerifier: true } : { aVerifier: false }),
    ...(refus !== undefined ? { refus } : {}),
    ...(erreurMigration !== undefined ? { erreurMigration } : {}),
  };
}

let queueLoadError: string | null = null;
const startupGeneratedUuids = new Map<string, string>();

export function getQueueLoadError(): string | null {
  return queueLoadError;
}

export function clearQueueLoadError(): void {
  queueLoadError = null;
}

export function loadSyncQueue(): JournalQueueItem[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SYNC_QUEUE_KEY);
  } catch {
    return [];
  }
  if (!raw || !raw.trim()) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    recordUnreadableQueueData({ rawString: raw });
    return [];
  }

  if (!Array.isArray(parsed)) {
    recordUnreadableQueueData({ rawString: raw });
    return [];
  }

  const readable: JournalQueueItem[] = [];
  const unreadableEntries: unknown[] = [];
  let missingUuidCreated = false;
  let formatChanged = false;

  for (let idx = 0; idx < parsed.length; idx++) {
    const rawEntry = parsed[idx];
    if (!isReadableRawQueueEntry(rawEntry)) {
      unreadableEntries.push(rawEntry);
      continue;
    }
    try {
      const hadUuid =
        typeof rawEntry.uuid === 'string' && rawEntry.uuid.trim().length > 0;
      let entryWithStableUuid: JournalQueueItem = rawEntry;
      if (!hadUuid) {
        missingUuidCreated = true;
        const fp = `${idx}:${JSON.stringify(rawEntry)}`;
        let stableUuid = startupGeneratedUuids.get(fp);
        if (!stableUuid) {
          stableUuid = createEntryUuid();
          startupGeneratedUuids.set(fp, stableUuid);
        }
        entryWithStableUuid = { ...rawEntry, uuid: stableUuid };
      }
      const migrated = migrateQueueItemFormat(entryWithStableUuid);
      if (JSON.stringify(migrated) !== JSON.stringify(rawEntry)) {
        formatChanged = true;
      }
      readable.push(migrated);
    } catch {
      unreadableEntries.push(rawEntry);
    }
  }

  let unreadableEntriesCopied = true;
  if (unreadableEntries.length > 0) {
    unreadableEntriesCopied = recordUnreadableQueueData({ entries: unreadableEntries });
    if (!unreadableEntriesCopied) {
      queueLoadError =
        'Mémoire du téléphone pleine : certaines données illisibles restent en attente sans écraser la file.';
    }
  }

  if (parsed.length > 0 && (missingUuidCreated || formatChanged)) {
    backupSyncQueueOnce(raw);
  }

  // Un uuid manquant doit être créé une seule fois et enregistré avant le premier envoi
  if (missingUuidCreated && unreadableEntriesCopied) {
    try {
      saveSyncQueue(readable);
    } catch (err) {
      queueLoadError =
        err instanceof Error
          ? err.message
          : 'Saisie non enregistrée : mémoire du téléphone pleine.';
    }
  }

  return readable;
}

export function saveSyncQueue(queue: JournalQueueItem[]): void {
  let existingRaw: string | null = null;
  try {
    existingRaw = localStorage.getItem(SYNC_QUEUE_KEY);
  } catch {
    existingRaw = null;
  }

  if (isRawQueueStringUnreadable(existingRaw) && existingRaw !== null) {
    const copied = recordUnreadableQueueData({ rawString: existingRaw });
    if (!copied) {
      throw new ApiError(
        'Saisie non enregistrée : mémoire du téléphone pleine.'
      );
    }
  }

  try {
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    queueLoadError = null;
  } catch {
    throw new ApiError(
      'Saisie non enregistrée : mémoire du téléphone pleine.'
    );
  }
}

export function appendSyncQueueItem(
  item: Omit<JournalQueueItem, 'uuid' | 'createdAt' | 'farmId' | 'baseUrl'> & {
    farmId?: number | null;
    baseUrl?: string | null;
    miseEnEau?: string | null;
  }
): JournalQueueItem[] {
  const cfg = loadApiConfig();
  const resolvedFarmId =
    item.farmId !== undefined ? item.farmId : cfg.farmId ?? null;
  const resolvedBaseUrl =
    item.baseUrl !== undefined
      ? item.baseUrl === null
        ? null
        : normalizeBaseUrl(item.baseUrl)
      : cfg.accessCode || cfg.baseUrl
      ? normalizeBaseUrl(cfg.baseUrl)
      : null;

  const now = new Date();
  const computedJour =
    item.jour !== undefined && item.jour !== null
      ? item.jour
      : item.miseEnEau
      ? computeJourFromMiseEnEau(item.miseEnEau, now)
      : null;

  const { miseEnEau: _unusedMiseEnEau, ...rest } = item;
  const next = migrateQueueItemFormat({
    ...rest,
    jour: computedJour,
    farmId: resolvedFarmId,
    baseUrl: resolvedBaseUrl,
    uuid: createEntryUuid(),
    createdAt: now.toISOString(),
  });

  const updated = [...loadSyncQueue(), next];
  saveSyncQueue(updated);
  return updated;
}

export function confirmQueueItemForFarm(
  uuid: string,
  farmId: number,
  baseUrl?: string
): JournalQueueItem[] {
  const resolvedUrl = normalizeBaseUrl(baseUrl ?? loadApiConfig().baseUrl);
  const updated = loadSyncQueue().map((item) =>
    item.uuid === uuid
      ? {
          ...item,
          farmId,
          baseUrl: resolvedUrl,
          attenteConfirmationFerme: false,
          // Ne jamais retirer aVerifier ici : seule la validation de l'éleveur l'enlève
        }
      : item
  );
  saveSyncQueue(updated);
  return updated;
}

export function verifyQueueItemCorps(
  uuid: string,
  nextCorps: Record<string, unknown>
): JournalQueueItem[] {
  const updated = loadSyncQueue().map((item) => {
    if (item.uuid !== uuid) return item;
    if (item.type === 'tache') {
      const tache = typeof nextCorps.tache === 'string' ? nextCorps.tache : '';
      const etat = typeof nextCorps.etat === 'string' ? nextCorps.etat : '';
      if (
        !tache ||
        !isAllowedTaskId(tache) ||
        !['fait', 'defait', 'plus_tard', 'annule'].includes(etat)
      ) {
        return {
          ...item,
          corps: nextCorps,
          aVerifier: true,
          erreurMigration: `Tâche «\u00A0${tache || '?'}\u00A0» non reconnue : choisissez une tâche du jour ou abandonnez.`,
        };
      }
    }
    return {
      ...item,
      uuid: item.refus ? createEntryUuid() : item.uuid,
      corps: nextCorps,
      aVerifier: false,
      refus: undefined,
      erreurMigration: undefined,
    };
  });
  saveSyncQueue(updated);
  return updated;
}

export function discardQueueItem(uuid: string): JournalQueueItem[] {
  const updated = loadSyncQueue().filter((item) => item.uuid !== uuid);
  saveSyncQueue(updated);
  return updated;
}

export function migrateSyncQueueWithBassins(
  bassins: ApiResumeBassin[],
  currentFarmId: number | null,
  currentBaseUrl?: string
): { queue: JournalQueueItem[]; changed: boolean } {
  const rawString = localStorage.getItem(SYNC_QUEUE_KEY);
  const rawQueue = loadSyncQueue();
  const effectiveBaseUrl = normalizeBaseUrl(
    currentBaseUrl ?? loadApiConfig().baseUrl
  );
  const idMap = new Map<string, ApiResumeBassin>();
  for (const b of bassins) {
    idMap.set(b.bassin, b);
  }

  let changed = false;
  const migrated = rawQueue.map((orig) => {
    const item = migrateQueueItemFormat(orig);
    if (
      item.uuid !== orig.uuid ||
      JSON.stringify(item.corps) !== JSON.stringify(orig.corps) ||
      item.attenteConfirmationFerme !== orig.attenteConfirmationFerme ||
      item.aVerifier !== orig.aVerifier ||
      item.baseUrl !== orig.baseUrl
    ) {
      changed = true;
    }

    if (
      item.farmId === undefined ||
      item.farmId === null ||
      typeof item.baseUrl !== 'string'
    ) {
      return item;
    }

    if (
      currentFarmId === null ||
      item.farmId !== currentFarmId ||
      normalizeBaseUrl(item.baseUrl) !== effectiveBaseUrl
    ) {
      return item;
    }

    if (
      item.type === 'message' &&
      (typeof item.corps.message !== 'number' ||
        !Number.isInteger(item.corps.message))
    ) {
      return item;
    }

    let matchedBassin = idMap.get(item.bassin);
    let nextBassin = item.bassin;
    let nextErreurMigration = item.erreurMigration;

    if (!matchedBassin) {
      const exactNameMatches = bassins.filter((b) => b.nom === item.bassin);
      if (exactNameMatches.length === 1) {
        matchedBassin = exactNameMatches[0];
        nextBassin = matchedBassin.bassin;
        if (
          nextErreurMigration &&
          (nextErreurMigration.includes('introuvable') ||
            nextErreurMigration.includes('Plusieurs bassins'))
        ) {
          nextErreurMigration = undefined;
        }
        changed = true;
      } else if (exactNameMatches.length === 0) {
        const msg = `Bassin «\u00A0${item.bassin}\u00A0» introuvable sur cette ferme : entrée conservée et non envoyée.`;
        if (nextErreurMigration !== msg) {
          nextErreurMigration = msg;
          changed = true;
        }
        return {
          ...item,
          erreurMigration: nextErreurMigration,
        };
      } else {
        const msg = `Plusieurs bassins portent le nom exact «\u00A0${item.bassin}\u00A0» : entrée conservée et non envoyée.`;
        if (nextErreurMigration !== msg) {
          nextErreurMigration = msg;
          changed = true;
        }
        return {
          ...item,
          erreurMigration: nextErreurMigration,
        };
      }
    } else if (
      nextErreurMigration &&
      (nextErreurMigration.includes('introuvable') ||
        nextErreurMigration.includes('Plusieurs bassins'))
    ) {
      nextErreurMigration = undefined;
      changed = true;
    }

    let nextJour = item.jour;
    if (
      item.type !== 'message' &&
      (nextJour === undefined || nextJour === null)
    ) {
      const computed = computeJourFromMiseEnEau(
        matchedBassin.fiche?.mise_en_eau,
        item.createdAt
      );
      if (computed !== null && Number.isInteger(computed)) {
        nextJour = computed;
        if (nextErreurMigration?.includes('Jour manquant')) {
          nextErreurMigration = undefined;
        }
        changed = true;
      } else {
        const msg =
          'Jour manquant et date de mise en eau absente : entrée conservée et non envoyée.';
        if (nextErreurMigration !== msg) {
          nextErreurMigration = msg;
          changed = true;
        }
      }
    }

    return {
      ...item,
      bassin: nextBassin,
      jour: nextJour,
      ...(nextErreurMigration !== undefined
        ? { erreurMigration: nextErreurMigration }
        : { erreurMigration: undefined }),
    };
  });

  if (changed) {
    if (rawQueue.length > 0) {
      backupSyncQueueOnce(rawString);
    }
    try {
      saveSyncQueue(migrated);
    } catch {
      // avoid throwing during background migration if storage is full
    }
  }
  return { queue: migrated, changed };
}

function buildUrl(path: string, baseUrl?: string): string {
  const base = normalizeBaseUrl(baseUrl ?? loadApiConfig().baseUrl);
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

const FIELD_LABELS_FR: Record<string, string> = {
  jour: 'Jour',
  bassin: 'Bassin',
  type: 'Type',
  corps: 'Contenu',
  valeurs: 'Mesures',
  temp: 'Température',
  ph: 'pH',
  o2: 'Oxygène dissous',
  tan: 'TAN',
  no2: 'Nitrites',
  no3: 'Nitrates',
  imhoff: 'Floc (Imhoff)',
  tss: 'MES',
  morts: 'Morts',
  observations: 'Observations',
  tache: 'Tâche',
  etat: 'État de la tâche',
  message: 'Message',
  statut: 'Statut',
  nom: 'Nom du bassin',
  mise_en_eau: 'Date de mise en eau',
  duree_j: 'Durée du cycle',
  n_poissons: 'Nombre de poissons',
  volume_m3: 'Volume',
  poids_initial_g: 'Poids initial',
  prix_aliment: 'Prix de l’aliment',
  monnaie: 'Monnaie',
};

function translateValidationMsgFr(rawMsg: string): string {
  const msg = rawMsg.trim();
  const lower = msg.toLowerCase();
  if (lower.includes('valid integer') || lower.includes('fractional part')) {
    return 'un nombre entier est attendu';
  }
  if (lower.includes('valid number') || lower.includes('float')) {
    return 'un nombre valide est attendu';
  }
  if (lower.includes('field required') || lower.includes('missing')) {
    return 'champ obligatoire manquant';
  }
  if (lower.includes('valid string')) {
    return 'texte attendu';
  }
  if (lower.includes('greater than or equal to')) {
    const val = msg.match(/([\d.,+-]+)/)?.[1];
    return val ? `la valeur doit être au moins égale à ${val}` : 'valeur trop basse';
  }
  if (lower.includes('less than or equal to')) {
    const val = msg.match(/([\d.,+-]+)/)?.[1];
    return val ? `la valeur doit être au plus égale à ${val}` : 'valeur trop élevée';
  }
  if (lower.includes('at most') && lower.includes('character')) {
    const val = msg.match(/(\d+)/)?.[1];
    return val ? `maximum ${val} caractères` : 'texte trop long';
  }
  if (lower.includes('input should be')) {
    return 'valeur non acceptée';
  }
  return msg;
}

function formatValidationLocFr(loc: unknown): string {
  if (!Array.isArray(loc)) return '';
  const meaningful = loc
    .filter(
      (part) =>
        part !== 'body' &&
        part !== 'query' &&
        part !== 'path' &&
        typeof part === 'string' &&
        !/^\d+$/.test(part)
    )
    .map((part) => FIELD_LABELS_FR[String(part)] ?? String(part));
  if (meaningful.length === 0) return '';
  return meaningful[meaningful.length - 1];
}

function extractErrorDetail(rawText: string): string | undefined {
  if (!rawText || !rawText.trim()) return undefined;
  try {
    const payload = JSON.parse(rawText) as { detail?: unknown };
    if (typeof payload.detail === 'string') {
      return payload.detail.trim() || undefined;
    }
    if (Array.isArray(payload.detail)) {
      const parts = payload.detail
        .map((entry) => {
          if (typeof entry === 'string') return entry.trim();
          if (entry && typeof entry === 'object') {
            const obj = entry as { loc?: unknown; msg?: unknown };
            const rawMsg = typeof obj.msg === 'string' ? obj.msg : '';
            const frMsg = rawMsg ? translateValidationMsgFr(rawMsg) : 'valeur invalide';
            const label = formatValidationLocFr(obj.loc);
            return label ? `${label}\u00A0: ${frMsg}` : frMsg;
          }
          return '';
        })
        .filter(Boolean);
      if (parts.length > 0) {
        return Array.from(new Set(parts)).join(' ; ');
      }
    }
    return undefined;
  } catch {
    const trimmed = rawText.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[') && !trimmed.startsWith('<')) {
      return trimmed.slice(0, 240);
    }
    return undefined;
  }
}

function mapHttpErrorMessage(status: number, detail?: string): string {
  if (status === 401) {
    return 'Code refusé';
  }
  if (detail && detail.trim()) {
    return detail.trim();
  }
  if (status === 403) return 'Accès non permis pour ce compte.';
  if (status === 404) return 'Bassin introuvable sur ce serveur.';
  if (status === 409) return 'Cette opération existe déjà ou un plan est déjà en cours.';
  if (status === 422) return 'Donnée invalide : vérifiez les champs saisis.';
  if (status === 429) return 'Trop de demandes envoyées. Patientez puis réessayez.';
  if (status >= 500) return 'Le serveur BFTSim rencontre une panne temporaire.';
  return `Réponse inattendue du serveur (${status}).`;
}

function buildNetworkErrorMessage(targetBaseUrl: string): string {
  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';

  if (
    isHttpsPage &&
    targetBaseUrl.startsWith('http://') &&
    !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(targetBaseUrl)
  ) {
    return 'Serveur injoignable : le navigateur en HTTPS bloque une API en HTTP sur une IP ou un autre domaine. Utilisez une URL HTTPS ou http://localhost:8000.';
  }

  if (targetBaseUrl && appOrigin && !targetBaseUrl.startsWith(appOrigin)) {
    return `Serveur injoignable (${targetBaseUrl}). Vérifiez que le serveur FastAPI est démarré et que BFTSIM_CORS autorise «\u00A0${appOrigin}\u00A0».`;
  }

  return 'Serveur injoignable';
}

async function apiRequest<T>(
  path: string,
  opts: {
    method?: string;
    body?: unknown;
    baseUrl?: string;
    token?: string;
    skipAuth?: boolean;
    timeoutMs?: number;
    allow304?: boolean;
  } = {}
): Promise<T> {
  const cfg = loadApiConfig();
  const effectiveBaseUrl = normalizeBaseUrl(opts.baseUrl ?? cfg.baseUrl);
  const token = (opts.token ?? cfg.accessCode).trim();
  const headers: Record<string, string> = {};

  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (!opts.skipAuth && token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = globalThis.setTimeout(
    () => controller.abort(),
    opts.timeoutMs ?? DEFAULT_TIMEOUT_MS
  );

  let response: Response;
  let contentType = '';
  let rawText = '';
  try {
    response = await fetch(buildUrl(path, effectiveBaseUrl), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
    contentType = response.headers.get('content-type') ?? '';
    if (response.status !== 304 && response.status !== 204) {
      rawText = await response.text();
    }
  } catch (err) {
    globalThis.clearTimeout(timer);
    if (
      (err instanceof Error || (typeof err === 'object' && err !== null)) &&
      (err as { name?: unknown }).name === 'AbortError'
    ) {
      throw new ApiError('Serveur injoignable', { isNetworkError: true });
    }
    throw new ApiError(buildNetworkErrorMessage(effectiveBaseUrl), {
      isNetworkError: true,
    });
  }
  globalThis.clearTimeout(timer);

  if (response.status === 304) {
    if (opts.allow304) {
      return null as T;
    }
    return undefined as T;
  }

  if (!response.ok) {
    const detail = extractErrorDetail(rawText);
    const retryAfterHeader = response.headers.get('Retry-After');
    const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : undefined;
    throw new ApiError(mapHttpErrorMessage(response.status, detail), {
      status: response.status,
      retryAfterSec: Number.isFinite(retryAfterSec) ? retryAfterSec : undefined,
    });
  }

  if (response.status === 204 || !rawText.trim()) {
    return undefined as T;
  }

  const looksHtml =
    contentType.includes('text/html') || /^\s*<!doctype|^\s*<html/i.test(rawText);
  if (looksHtml) {
    throw new ApiError(
      effectiveBaseUrl
        ? 'Serveur injoignable : cette adresse renvoie une page HTML au lieu de l’API FastAPI.'
        : 'Aucune adresse de serveur API configurée : saisissez l’URL du serveur Python.',
      { status: 404 }
    );
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new ApiError(
      'Réponse invalide reçue du serveur (JSON attendu).',
      { status: 502 }
    );
  }
}

// ── Routes publiques & identification ──────────────────────────────────────

export async function getSante(baseUrl?: string): Promise<Sante> {
  const res = await apiRequest<Sante>('/api/sante', {
    baseUrl,
    skipAuth: true,
    timeoutMs: DEFAULT_TIMEOUT_MS,
  });
  if (!res || typeof res.app_min !== 'number') {
    throw new ApiError(
      'Le serveur a répondu mais ne correspond pas à l’API BFTSim (/api/sante).'
    );
  }
  return res;
}

export async function getMoi(opts?: {
  baseUrl?: string;
  token?: string;
}): Promise<Moi> {
  return apiRequest<Moi>('/api/moi', {
    baseUrl: opts?.baseUrl,
    token: opts?.token,
  });
}

export async function verifyAndConnectFarmCode(
  accessCode: string,
  baseUrl: string
): Promise<{ sante: Sante; moi: Moi; normalizedUrl: string }> {
  const cleanedUrl = normalizeBaseUrl(baseUrl);
  const cleanedCode = accessCode.trim();

  const sante = await getSante(cleanedUrl);
  if (sante.app_min > APP_CLIENT_VERSION) {
    throw new ApiError("Mettez l'application à jour", { status: 426 });
  }
  const moi = await getMoi({ baseUrl: cleanedUrl, token: cleanedCode });
  saveApiConfig({
    ...loadApiConfig(),
    baseUrl: cleanedUrl,
    accessCode: cleanedCode,
    farmId: moi.ferme_id,
    farmName: moi.ferme,
    userName: moi.nom ?? '',
  });
  return { sante, moi, normalizedUrl: cleanedUrl };
}

export async function getAujourdhui(opts?: {
  baseUrl?: string;
  token?: string;
}): Promise<DateServeur> {
  return apiRequest<DateServeur>('/api/aujourdhui', {
    baseUrl: opts?.baseUrl,
    token: opts?.token,
  });
}

// ── Référentiels & schémas ─────────────────────────────────────────────────

export async function getFicheSchema(opts?: {
  baseUrl?: string;
  token?: string;
}): Promise<ChampFiche[]> {
  return apiRequest<ChampFiche[]>('/api/fiche', {
    baseUrl: opts?.baseUrl,
    token: opts?.token,
  });
}

export const MESURES_SCHEMA_KEY = 'bftsim_mesures_schema_v1';

export const DEFAULT_MESURES: Mesure[] = [
  { cle: 'temp', libelle: 'Température', unite: '°C', mini: 15, maxi: 38, pas: 0.1, groupe: 'physico_chimie', aide: 'Température de l’eau' },
  { cle: 'ph', libelle: 'pH', unite: 'pH', mini: 5.5, maxi: 9.5, pas: 0.1, groupe: 'physico_chimie', aide: 'Potentiel hydrogène' },
  { cle: 'o2', libelle: 'Oxygène dissous', unite: 'mg/L', mini: 0, maxi: 25, pas: 0.1, groupe: 'physico_chimie', aide: 'Oxygène dissous' },
  { cle: 'tan', libelle: 'TAN', unite: 'mg/L', mini: 0, maxi: 20, pas: 0.01, groupe: 'azote', aide: 'Azote ammoniacal total' },
  { cle: 'no2', libelle: 'Nitrites (NO₂⁻)', unite: 'mg/L', mini: 0, maxi: 20, pas: 0.01, groupe: 'azote', aide: 'Nitrites' },
  { cle: 'no3', libelle: 'Nitrates (NO₃⁻)', unite: 'mg/L', mini: 0, maxi: 500, pas: 1, groupe: 'azote', aide: 'Nitrates' },
  { cle: 'imhoff', libelle: 'Cône Imhoff (floc)', unite: 'mL/L', mini: 0, maxi: 100, pas: 1, groupe: 'solides', aide: 'Volume de floc après 30 min' },
  { cle: 'tss', libelle: 'MES', unite: 'mg/L', mini: 0, maxi: 2000, pas: 1, groupe: 'solides', aide: 'Matières en suspension' },
  { cle: 'alk', libelle: 'Alcalinité', unite: 'mg/L CaCO₃', mini: 0, maxi: 500, pas: 1, groupe: 'physico_chimie', aide: 'Capacité tampon' },
  { cle: 'salinite', libelle: 'Salinité', unite: 'g/L', mini: 0, maxi: 45, pas: 0.1, groupe: 'physico_chimie', aide: 'Salinité de l’eau' },
  { cle: 'co2', libelle: 'CO₂', unite: 'mg/L', mini: 0, maxi: 100, pas: 1, groupe: 'physico_chimie', aide: 'Dioxyde de carbone dissous' },
  { cle: 'po4', libelle: 'Orthophosphates (PO₄)', unite: 'mg/L', mini: 0, maxi: 50, pas: 0.01, groupe: 'physico_chimie', aide: 'Phosphates' },
  { cle: 'poids_moyen', libelle: 'Poids moyen', unite: 'g', mini: 0.1, maxi: 2000, pas: 0.1, groupe: 'biometrie', aide: 'Poids moyen mesuré lors de la pesée' },
  { cle: 'n_peses', libelle: 'Nombre pesés', unite: 'poissons', mini: 1, maxi: 5000, pas: 1, groupe: 'biometrie', aide: 'Nombre d’échantillons pesés' },
  { cle: 'morts', libelle: 'Mortalité', unite: 'poissons', mini: 0, maxi: 100000, pas: 1, groupe: 'biometrie', aide: 'Nombre de poissons morts retirés' },
  { cle: 'recolte_nombre', libelle: 'Nombre récoltés', unite: 'poissons', mini: 1, maxi: 1000000, pas: 1, groupe: 'recolte', aide: 'Nombre de poissons récoltés' },
  { cle: 'recolte_kg', libelle: 'Poids récolté', unite: 'kg', mini: 0.1, maxi: 50000, pas: 0.1, groupe: 'recolte', aide: 'Biomasse récoltée' },
  { cle: 'aliment', libelle: 'Aliment distribué', unite: 'kg', mini: 0, maxi: 1000, pas: 0.01, groupe: 'nutrition', aide: 'Quantité d’aliment distribuée' },
  { cle: 'carbone', libelle: 'Source de carbone', unite: 'kg', mini: 0, maxi: 500, pas: 0.01, groupe: 'nutrition', aide: 'Apport de carbone organique' },
  { cle: 'bicarbonate', libelle: 'Bicarbonate', unite: 'kg', mini: 0, maxi: 200, pas: 0.01, groupe: 'eau', aide: 'Apport de bicarbonate pour le tampon' },
  { cle: 'purge_m3', libelle: 'Purge d’eau', unite: 'm³', mini: 0, maxi: 1000, pas: 0.1, groupe: 'eau', aide: 'Volume d’eau purgé' },
  { cle: 'echange_m3', libelle: 'Échange d’eau', unite: 'm³', mini: 0, maxi: 1000, pas: 0.1, groupe: 'eau', aide: 'Volume d’eau renouvelé' },
  { cle: 'sel_kg', libelle: 'Sel (NaCl)', unite: 'kg', mini: 0, maxi: 2000, pas: 0.1, groupe: 'eau', aide: 'Apport de sel' },
  { cle: 'phosphore_g', libelle: 'Phosphore', unite: 'g', mini: 0, maxi: 10000, pas: 1, groupe: 'nutrition', aide: 'Apport de phosphore' },
  { cle: 'curage_m3', libelle: 'Curage de boues', unite: 'kg', mini: 0, maxi: 5000, pas: 0.1, groupe: 'solides', aide: 'Boues décantées extraites' },
  { cle: 'probiotique_g', libelle: 'Probiotiques', unite: 'g', mini: 0, maxi: 5000, pas: 1, groupe: 'sante', aide: 'Apport de probiotiques' },
];

export function loadCachedMesuresSchema(): Mesure[] {
  try {
    const raw = localStorage.getItem(MESURES_SCHEMA_KEY);
    if (!raw) return DEFAULT_MESURES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as Mesure[]) : DEFAULT_MESURES;
  } catch {
    return DEFAULT_MESURES;
  }
}

export async function getMesuresSchema(opts?: {
  baseUrl?: string;
  token?: string;
}): Promise<Mesure[]> {
  try {
    const res = await apiRequest<Mesure[]>('/api/mesures', {
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    });
    if (Array.isArray(res) && res.length > 0) {
      try {
        localStorage.setItem(MESURES_SCHEMA_KEY, JSON.stringify(res));
      } catch {
        // ignore
      }
      return res;
    }
    return loadCachedMesuresSchema();
  } catch {
    return loadCachedMesuresSchema();
  }
}


export async function getReperes(opts?: {
  baseUrl?: string;
  token?: string;
}): Promise<Record<string, Repere>> {
  return apiRequest<Record<string, Repere>>('/api/reperes', {
    baseUrl: opts?.baseUrl,
    token: opts?.token,
  });
}

// ── Bassins & plan ─────────────────────────────────────────────────────────

export async function getBassins(
  archives = false,
  opts?: { baseUrl?: string; token?: string }
): Promise<ResumeBassin[]> {
  return apiRequest<ResumeBassin[]>(
    `/api/bassins?archives=${archives ? 'true' : 'false'}`,
    {
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    }
  );
}

export async function creerBassin(
  fiche: Record<string, unknown>,
  opts?: { baseUrl?: string; token?: string }
): Promise<ResumeBassin> {
  return apiRequest<ResumeBassin>('/api/bassins', {
    method: 'POST',
    body: fiche,
    baseUrl: opts?.baseUrl,
    token: opts?.token,
  });
}

export async function getBassin(
  bassin: string,
  opts?: { baseUrl?: string; token?: string }
): Promise<ResumeBassin> {
  return apiRequest<ResumeBassin>(
    `/api/bassins/${encodeURIComponent(bassin)}`,
    {
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    }
  );
}

export async function archiverBassin(
  bassin: string,
  opts?: { baseUrl?: string; token?: string }
): Promise<ResumeBassin> {
  return apiRequest<ResumeBassin>(
    `/api/bassins/${encodeURIComponent(bassin)}`,
    {
      method: 'DELETE',
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    }
  );
}

export async function getPlanBassin(
  bassin: string,
  depuisVersion?: number,
  opts?: { baseUrl?: string; token?: string }
): Promise<Plan | null> {
  const qs =
    depuisVersion !== undefined
      ? `?depuis_version=${encodeURIComponent(String(depuisVersion))}`
      : '';
  return apiRequest<Plan | null>(
    `/api/bassins/${encodeURIComponent(bassin)}/plan${qs}`,
    {
      baseUrl: opts?.baseUrl,
      token: opts?.token,
      allow304: true,
    }
  );
}

export async function relancerPlanBassin(
  bassin: string,
  opts?: { baseUrl?: string; token?: string }
): Promise<ResumeBassin> {
  return apiRequest<ResumeBassin>(
    `/api/bassins/${encodeURIComponent(bassin)}/plan`,
    {
      method: 'POST',
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    }
  );
}

// ── Journée, comparaison, messages & journal ───────────────────────────────

export async function getJourneeFerme(opts?: {
  baseUrl?: string;
  token?: string;
}): Promise<JourneeFerme> {
  return apiRequest<JourneeFerme>('/api/journee', {
    baseUrl: opts?.baseUrl,
    token: opts?.token,
  });
}

export async function getBassinAujourdhui(
  bassin: string,
  opts?: { baseUrl?: string; token?: string }
): Promise<Journee> {
  return apiRequest<Journee>(
    `/api/bassins/${encodeURIComponent(bassin)}/aujourdhui`,
    {
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    }
  );
}

export async function getBassinJour(
  bassin: string,
  jour: number,
  opts?: { baseUrl?: string; token?: string }
): Promise<Journee> {
  return apiRequest<Journee>(
    `/api/bassins/${encodeURIComponent(bassin)}/jour/${encodeURIComponent(String(jour))}`,
    {
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    }
  );
}

export async function getComparaisonBassin(
  bassin: string,
  opts?: { baseUrl?: string; token?: string }
): Promise<Comparaison> {
  return apiRequest<Comparaison>(
    `/api/bassins/${encodeURIComponent(bassin)}/comparaison`,
    {
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    }
  );
}

export async function getMessagesBassin(
  bassin: string,
  opts?: { baseUrl?: string; token?: string }
): Promise<Message[]> {
  return apiRequest<Message[]>(
    `/api/bassins/${encodeURIComponent(bassin)}/messages`,
    {
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    }
  );
}

export async function getHistoriqueBassin(
  bassin: string,
  type?: TypeEntree,
  jour?: number,
  opts?: { baseUrl?: string; token?: string }
): Promise<EntreeRecue[]> {
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (jour !== undefined) params.set('jour', String(jour));
  const qs = params.toString();
  return apiRequest<EntreeRecue[]>(
    `/api/bassins/${encodeURIComponent(bassin)}/journal${qs ? `?${qs}` : ''}`,
    {
      baseUrl: opts?.baseUrl,
      token: opts?.token,
    }
  );
}

export async function envoyerLotJournal(
  entrees: JournalQueueItem[],
  opts?: { baseUrl?: string; token?: string }
): Promise<ReponseJournal> {
  return apiRequest<ReponseJournal>('/api/journal', {
    method: 'POST',
    baseUrl: opts?.baseUrl,
    token: opts?.token,
    body: {
      entrees: entrees.map((e) => ({
        uuid: e.uuid,
        type: e.type,
        bassin: e.bassin,
        ...(e.jour !== undefined && e.jour !== null ? { jour: e.jour } : {}),
        corps: e.corps,
      })),
    },
  });
}

// ── File hors ligne : envoi séquentiel par lots ────────────────────────────

export interface FlushSyncResult {
  syncedCount: number;
  duplicates: number;
  rejected: Array<{ uuid?: string; motif?: string }>;
  remaining: JournalQueueItem[];
}

let activeFlushPromise: Promise<FlushSyncResult> | null = null;

export function isSendableQueueItem(
  item: JournalQueueItem,
  farmId: number,
  baseUrl: string,
  knownBassinIds: Set<string>
): boolean {
  if (item.farmId !== farmId) return false;
  if (
    typeof item.baseUrl !== 'string' ||
    normalizeBaseUrl(item.baseUrl) !== normalizeBaseUrl(baseUrl)
  ) {
    return false;
  }
  if (item.attenteConfirmationFerme) return false;
  if (item.aVerifier) return false;
  if (item.refus) return false;
  if (item.erreurMigration) return false;
  if (!knownBassinIds.has(item.bassin)) return false;

  if (item.type === 'tache') {
    const tache = typeof item.corps.tache === 'string' ? item.corps.tache : '';
    const etat = typeof item.corps.etat === 'string' ? item.corps.etat : '';
    if (
      !tache ||
      !isAllowedTaskId(tache) ||
      !['fait', 'defait', 'plus_tard', 'annule'].includes(etat)
    ) {
      return false;
    }
  }

  if (item.type !== 'message') {
    if (typeof item.jour !== 'number' || !Number.isInteger(item.jour)) {
      return false;
    }
    if (item.type === 'mesure') {
      const vals = item.corps.valeurs;
      const hasVal =
        Boolean(vals && typeof vals === 'object' && !Array.isArray(vals)) &&
        Object.keys(vals as Record<string, unknown>).length > 0;
      const hasRem =
        typeof item.corps.remarque === 'string' && item.corps.remarque.trim() !== '';
      if (!hasVal && !hasRem) {
        return false;
      }
    }
    if (item.type === 'bilan') {
      const hasMorts =
        typeof item.corps.morts === 'number' && Number.isFinite(item.corps.morts);
      const hasObs =
        typeof item.corps.observations === 'string' &&
        item.corps.observations.trim().length > 0;
      if (!hasMorts && !hasObs) {
        return false;
      }
    }
  } else {
    if (
      typeof item.corps.message !== 'number' ||
      !Number.isInteger(item.corps.message) ||
      typeof item.corps.statut !== 'string' ||
      !['lu', 'fait'].includes(item.corps.statut)
    ) {
      return false;
    }
  }
  return true;
}

export function computeTaskStates(
  serverJournalEntries: EntreeRecue[],
  localQueueEntries: JournalQueueItem[],
  bassin: string,
  jour?: number | null
): Record<string, boolean> {
  const states: Record<string, boolean> = {};

  // 1. Journal serveur (les plus récentes en premier telles que renvoyées par GET /journal)
  for (const entry of serverJournalEntries) {
    if (entry.type === 'tache' && entry.bassin === bassin) {
      if (jour !== undefined && jour !== null && entry.jour !== jour) continue;
      const tacheId = typeof entry.corps?.tache === 'string' ? entry.corps.tache : '';
      if (tacheId && !(tacheId in states)) {
        states[tacheId] = entry.corps.etat === 'fait';
      }
    }
  }

  // 2. File locale : applique les saisies faites sur ce téléphone par-dessus
  for (const item of localQueueEntries) {
    if (item.type === 'tache' && item.bassin === bassin) {
      if (jour !== undefined && jour !== null && item.jour !== jour) continue;
      const tacheId = typeof item.corps?.tache === 'string' ? item.corps.tache : '';
      if (tacheId) {
        states[tacheId] = item.corps.etat === 'fait';
      }
    }
  }

  return states;
}


export function isItemMatchingConnection(
  item: JournalQueueItem,
  cfg: ApiConfig
): boolean {
  if (cfg.farmId === null || typeof item.farmId !== 'number') return false;
  if (item.farmId !== cfg.farmId) return false;
  if (typeof item.baseUrl !== 'string') return false;
  return normalizeBaseUrl(item.baseUrl) === normalizeBaseUrl(cfg.baseUrl);
}

function applyBatchOutcomeToFreshQueue(
  acceptedIds: Set<string>,
  rejectedMap: Map<string, string>
): JournalQueueItem[] {
  const updated = loadSyncQueue()
    .filter((item) => !acceptedIds.has(item.uuid))
    .map((item) => {
      const motif = rejectedMap.get(item.uuid);
      if (motif !== undefined) {
        return { ...item, refus: motif };
      }
      return item;
    });
  try {
    saveSyncQueue(updated);
  } catch {
    // keep going without crashing flush if storage quota is full
  }
  return updated;
}

export async function flushSyncQueue(
  configOverride?: ApiConfig,
  opts?: { bassins?: ResumeBassin[] }
): Promise<FlushSyncResult> {
  if (activeFlushPromise) {
    return activeFlushPromise;
  }

  activeFlushPromise = (async (): Promise<FlushSyncResult> => {
    const cfg = configOverride ?? loadApiConfig();
    const effectiveBaseUrl = normalizeBaseUrl(cfg.baseUrl);
    const initialQueue = loadSyncQueue();
    if (!cfg.accessCode || initialQueue.length === 0) {
      return {
        syncedCount: 0,
        duplicates: 0,
        rejected: [],
        remaining: initialQueue,
      };
    }

    let effectiveFarmId = cfg.farmId;
    if (effectiveFarmId === undefined || effectiveFarmId === null) {
      const moi = await getMoi({ baseUrl: effectiveBaseUrl, token: cfg.accessCode });
      effectiveFarmId = moi.ferme_id;
    }

    const actuellePostMoi = loadApiConfig();
    if (
      actuellePostMoi.accessCode !== cfg.accessCode ||
      normalizeBaseUrl(actuellePostMoi.baseUrl) !== effectiveBaseUrl
    ) {
      return {
        syncedCount: 0,
        duplicates: 0,
        rejected: [],
        remaining: loadSyncQueue(),
      };
    }

    const hasCandidatesForFarm = loadSyncQueue().some(
      (item) =>
        item.farmId === effectiveFarmId &&
        typeof item.baseUrl === 'string' &&
        normalizeBaseUrl(item.baseUrl) === effectiveBaseUrl &&
        !item.attenteConfirmationFerme &&
        !item.aVerifier &&
        !item.refus
    );

    if (!hasCandidatesForFarm) {
      return {
        syncedCount: 0,
        duplicates: 0,
        rejected: [],
        remaining: loadSyncQueue(),
      };
    }

    const bassins =
      opts?.bassins ??
      (await getBassins(true, {
        baseUrl: effectiveBaseUrl,
        token: cfg.accessCode,
      }));

    const knownBassinIds = new Set(bassins.map((b) => b.bassin));
    const attemptedIds = new Set<string>();

    let syncedCount = 0;
    let duplicates = 0;
    const rejected: Array<{ uuid?: string; motif?: string }> = [];

    while (true) {
      const actuelleAvantLot = loadApiConfig();
      if (
        actuelleAvantLot.accessCode !== cfg.accessCode ||
        normalizeBaseUrl(actuelleAvantLot.baseUrl) !== effectiveBaseUrl
      ) {
        break;
      }

      const migration = migrateSyncQueueWithBassins(
        bassins,
        effectiveFarmId,
        effectiveBaseUrl
      );
      const batch = migration.queue
        .filter(
          (item) =>
            !attemptedIds.has(item.uuid) &&
            isSendableQueueItem(
              item,
              effectiveFarmId,
              effectiveBaseUrl,
              knownBassinIds
            )
        )
        .slice(0, JOURNAL_BATCH_MAX);

      if (batch.length === 0) {
        break;
      }

      for (const item of batch) {
        attemptedIds.add(item.uuid);
      }

      try {
        const res = await envoyerLotJournal(batch, {
          baseUrl: effectiveBaseUrl,
          token: cfg.accessCode,
        });

        const acceptedIds = new Set(res.acceptees ?? []);
        const rejectedMap = new Map<string, string>();
        for (const ref of res.refusees ?? []) {
          rejected.push(ref);
          if (ref.uuid) {
            rejectedMap.set(
              ref.uuid,
              ref.motif?.trim() || 'Entrée refusée par le serveur.'
            );
          }
        }

        syncedCount += acceptedIds.size;
        duplicates += res.doublons ?? 0;
        applyBatchOutcomeToFreshQueue(acceptedIds, rejectedMap);
      } catch (err) {
        if (err instanceof ApiError && err.status === 422) {
          if (batch.length === 1) {
            const single = batch[0];
            const motif =
              err.message || 'Donnée invalide : vérifiez les champs saisis.';
            rejected.push({ uuid: single.uuid, motif });
            applyBatchOutcomeToFreshQueue(
              new Set(),
              new Map([[single.uuid, motif]])
            );
          } else {
            for (const single of batch) {
              const actuelleUnitaire = loadApiConfig();
              if (
                actuelleUnitaire.accessCode !== cfg.accessCode ||
                normalizeBaseUrl(actuelleUnitaire.baseUrl) !== effectiveBaseUrl
              ) {
                break;
              }
              try {
                const resSingle = await envoyerLotJournal([single], {
                  baseUrl: effectiveBaseUrl,
                  token: cfg.accessCode,
                });
                const acceptedIds = new Set(resSingle.acceptees ?? []);
                const rejectedMap = new Map<string, string>();
                for (const ref of resSingle.refusees ?? []) {
                  rejected.push(ref);
                  if (ref.uuid) {
                    rejectedMap.set(
                      ref.uuid,
                      ref.motif?.trim() || 'Entrée refusée par le serveur.'
                    );
                  }
                }
                syncedCount += acceptedIds.size;
                duplicates += resSingle.doublons ?? 0;
                applyBatchOutcomeToFreshQueue(acceptedIds, rejectedMap);
              } catch (singleErr) {
                if (singleErr instanceof ApiError && singleErr.status === 422) {
                  const motif =
                    singleErr.message ||
                    'Donnée invalide : vérifiez les champs saisis.';
                  rejected.push({ uuid: single.uuid, motif });
                  applyBatchOutcomeToFreshQueue(
                    new Set(),
                    new Map([[single.uuid, motif]])
                  );
                } else {
                  throw singleErr;
                }
              }
            }
          }
        } else {
          throw err;
        }
      }
    }

    if (syncedCount > 0 || duplicates > 0) {
      const actuelle = loadApiConfig();
      if (
        actuelle.accessCode === cfg.accessCode &&
        normalizeBaseUrl(actuelle.baseUrl) === effectiveBaseUrl
      ) {
        saveApiConfig({
          ...actuelle,
          farmId: effectiveFarmId,
          lastSyncedAt: new Date().toISOString(),
        });
      }
    }

    return {
      syncedCount,
      duplicates,
      rejected,
      remaining: loadSyncQueue(),
    };
  })().finally(() => {
    activeFlushPromise = null;
  });

  return activeFlushPromise;
}

// ── Cache hors ligne (dernière journée et liste des bassins) ──────────────

export function loadOfflineCache(
  farmId: number | null,
  baseUrl: string
): OfflineFarmCache | null {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineFarmCache> & { savedAt?: unknown };
    if (!Array.isArray(parsed.bassins)) {
      return null;
    }
    const normalized = normalizeBaseUrl(baseUrl);
    if (
      parsed.farmId !== farmId ||
      normalizeBaseUrl(parsed.baseUrl ?? '') !== normalized
    ) {
      return null;
    }
    const legacySavedAt =
      typeof parsed.savedAt === 'string' ? parsed.savedAt : null;
    const bassinsSavedAt =
      typeof parsed.bassinsSavedAt === 'string'
        ? parsed.bassinsSavedAt
        : parsed.bassinsSavedAt === null
        ? null
        : legacySavedAt;
    const journeeSavedAt =
      typeof parsed.journeeSavedAt === 'string'
        ? parsed.journeeSavedAt
        : parsed.journeeSavedAt === null
        ? null
        : parsed.journeeFerme && legacySavedAt
        ? legacySavedAt
        : null;

    return {
      farmId: parsed.farmId ?? null,
      baseUrl: normalized,
      bassins: parsed.bassins,
      journeeFerme: parsed.journeeFerme ?? null,
      bassinsSavedAt,
      journeeSavedAt,
    };
  } catch {
    return null;
  }
}

export function saveOfflineCache(cache: OfflineFarmCache): void {
  try {
    localStorage.setItem(
      OFFLINE_CACHE_KEY,
      JSON.stringify({
        farmId: cache.farmId,
        baseUrl: normalizeBaseUrl(cache.baseUrl),
        bassins: cache.bassins,
        journeeFerme: cache.journeeFerme,
        bassinsSavedAt: cache.bassinsSavedAt,
        journeeSavedAt: cache.journeeSavedAt,
      })
    );
  } catch {
    // ignore storage errors on read cache
  }
}

export function clearOfflineCache(): void {
  try {
    localStorage.removeItem(OFFLINE_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}
