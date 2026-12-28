import { Button, Div, Section, Span } from './ui/balises';
import { localStorage, signalerEchecEcriture } from './stockage';
import { partagerTexte } from './export';
import { appVisible, surRetour } from './reseau';
import { changerMode, MARQUE } from './ui/theme';
import { BackHandler, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AcademyView } from './ecrans/AcademyView';
import { AmmoniaProtocolModal } from './ecrans/AmmoniaProtocolModal';
import { DashboardShell, type DashboardSection } from './ecrans/dashboard/DashboardShell';
import { BilanSoirView } from './ecrans/field/BilanSoirView';
import { CarboneCalculatorView } from './ecrans/field/CarboneCalculatorView';
import { HistoriqueView } from './ecrans/field/HistoriqueView';
import { NotificationsView } from './ecrans/field/NotificationsView';
import { LimitesView } from './ecrans/field/LimitesView';
import { NouveauBassinView } from './ecrans/field/NouveauBassinView';
import { OutilsGridView } from './ecrans/field/OutilsGridView';
import { PrevuReelView } from './ecrans/field/PrevuReelView';
import { ProfilView } from './ecrans/field/ProfilView';
import { ReglagesView } from './ecrans/field/ReglagesView';
import { OnboardingFlow } from './ecrans/OnboardingFlow';
import { RappelsView } from './ecrans/research/RappelsView';
import { RoutinesView, type ReleveAffiche } from './ecrans/RoutinesView';
import { TssCalculatorModal } from './ecrans/TssCalculatorModal';
import {
  ConfirmDialog,
  FeedbackBanner,
  type FeedbackMessage,
  type FeedbackTone,
} from './ecrans/ui/FeedbackBanner';
import { OfflineIndicator } from './ecrans/ui/OfflineIndicator';
import { MESSAGES } from './data/messages';
import {
  INITIAL_STORAGE_STATE,
  loadState,
  saveState,
  virgules,
  type AuthMode,
  type BftStorageState,
  type TssCalculationRecord,
} from './data/biofloc';
import {
  DEFAULT_APP_PREFERENCES,
  DEFAULT_USER_PROFILE,
  FIELD_STORAGE_KEYS,
  type AppNotification,
  type AppPreferences,
  type SavedTank,
  type UserProfile,
} from './data/fieldPages';
import {
  DEFAULT_REMINDERS,
  RESEARCH_STORAGE_KEYS,
  loadJson,
  saveJson,
  type RemindersState,
} from './data/research';
import {
  ApiError,
  DEFAULT_API_CONFIG,
  appendSyncQueueItem,
  clearOfflineCache,
  computeJourFromMiseEnEau,
  computeTaskStates,
  confirmQueueItemForFarm,
  discardQueueItem,
  flushSyncQueue,
  getBassins,
  getHistoriqueBassin,
  getJourneeFerme,
  getMesuresSchema,
  getQueueLoadError,
  getUnreadableQueueInfo,
  isItemMatchingConnection,
  loadApiConfig,
  loadCachedMesuresSchema,
  loadOfflineCache,
  loadSyncQueue,
  migrateSyncQueueWithBassins,
  normalizeBaseUrl,
  registerKnownServerTaskIds,
  saveApiConfig,
  saveOfflineCache,
  verifyAndConnectFarmCode,
  verifyQueueItemCorps,
  SYNC_QUEUE_BACKUP_KEY,
  type ApiConfig,
  type ApiMoiResponse,
  type ApiResumeBassin,
  type EntreeRecue,
  type EtatTache,
  type TypeEntree,
  type JournalQueueItem,
  type Mesure,
  type OfflineFarmCache,
  type ResumeBassin,
} from './services/api';


/** Où mène le bouton « retour » du téléphone depuis chaque page ; « Ma journée » quitte l'app. */
const PAGE_PRECEDENTE: Partial<Record<DashboardSection, DashboardSection>> = {
  limites: 'comparaison',
  carbone: 'outils',
  reglages: 'profil',
};

const SCENARIOS_KEY = 'bftsim_scenarios_v2';
const THEME_KEY = 'bftsim_theme_v2';

function mapServerBassinToTank(b: ApiResumeBassin): SavedTank {
  const fiche = b.fiche ?? {};
  const num = (key: string, fallback: number) =>
    typeof fiche[key] === 'number' && Number.isFinite(fiche[key] as number)
      ? (fiche[key] as number)
      : fallback;
  const volumeM3 = num('volume_m3', 0);
  const fishCount = num('n_poissons', 0);

  return {
    id: b.bassin,
    name: b.nom || b.bassin,
    system: 'biofloc',
    volumeM3,
    species: '',
    fishCount,
    initialWeightG: num('poids_initial_g', 0),
    densityPerM3: volumeM3 > 0 ? Math.round(fishCount / volumeM3) : 0,
    targetWeightG: 0,
    cycleDays: num('duree_j', 0),
    feedProteinPct: 0,
    feedCostEurKg: num('prix_aliment', 0),
    aerationKw: 0,
    notes: `Jour ${b.jour ?? 0}`,
    createdAt: 'Serveur',
    miseEnEau: typeof fiche.mise_en_eau === 'string' ? fiche.mise_en_eau : undefined,
  };
}

function loadSavedLocalOnlyTanks(): SavedTank[] {
  try {
    const raw = localStorage.getItem(FIELD_STORAGE_KEYS.tanks);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((t): t is SavedTank => {
      if (!t || typeof t !== 'object') return false;
      const candidate = t as Partial<SavedTank>;
      if (typeof candidate.id !== 'string' || typeof candidate.name !== 'string') {
        return false;
      }
      if (candidate.createdAt === 'Serveur') return false;
      // Ignorer l'ancien exemple fictif prérempli s'il n'est pas un vrai bassin local saisi
      if (
        candidate.id === 'tank-b1' &&
        candidate.name === 'Bassin B1' &&
        candidate.createdAt === '01/11/2026'
      ) {
        return false;
      }
      return true;
    });
  } catch {
    return [];
  }
}

/** Lit une clé du téléphone telle quelle, pour l'export (texte brut si elle est illisible). */
function lireBrut(cle: string): unknown {
  const raw = localStorage.getItem(cle);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return raw;
  }
}

/** Efface l'identité d'exemple que les anciennes versions enregistraient sur le téléphone. */
function sansProfilExemple(p: UserProfile): UserProfile {
  if (p.lastName !== 'Ben Ali' || p.birthDate !== '07/03/1990') return p;
  return { ...p, firstName: p.firstName === 'Salah' ? '' : p.firstName, lastName: '', birthDate: '' };
}

const MESSAGE_MEMOIRE_PLEINE = 'Saisie non enregistrée : mémoire du téléphone pleine.';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [apiConfig, setApiConfig] = useState<ApiConfig>(() => loadApiConfig());
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !loadApiConfig().accessCode
  );
  const [onboardingStep, setOnboardingStep] = useState<number>(() =>
    loadApiConfig().accessCode ? 0 : 3
  );

  const insets = useSafeAreaInsets();
  const [section, setSection] = useState<DashboardSection>('journee');
  const [toolsSubTab, setToolsSubTab] = useState<'rapides' | 'calculs'>('rapides');

  // Field tools state (routines, TSS history, measurements, NH3 checklist)
  const [fieldState, setFieldState] = useState<BftStorageState>(() => {
    const loaded = loadState();
    return loaded ?? INITIAL_STORAGE_STATE;
  });

  // Rappels & Chercheur state
  const [reminders, setReminders] = useState<RemindersState>(() =>
    loadJson(RESEARCH_STORAGE_KEYS.reminders, DEFAULT_REMINDERS)
  );
  // Account & offline queue state
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    sansProfilExemple(loadJson(FIELD_STORAGE_KEYS.profile, DEFAULT_USER_PROFILE))
  );
  const [prefs, setPrefs] = useState<AppPreferences>(() =>
    loadJson(FIELD_STORAGE_KEYS.prefs, DEFAULT_APP_PREFERENCES)
  );

  const [offlineCache, setOfflineCache] = useState<OfflineFarmCache | null>(() => {
    const initialCfg = loadApiConfig();
    return initialCfg.accessCode
      ? loadOfflineCache(initialCfg.farmId, initialCfg.baseUrl)
      : null;
  });
  const [serverBassins, setServerBassins] = useState<ResumeBassin[]>(() => {
    const initialCfg = loadApiConfig();
    if (!initialCfg.accessCode) return [];
    const cached = loadOfflineCache(initialCfg.farmId, initialCfg.baseUrl);
    return cached ? cached.bassins.filter((b) => !b.archive_le) : [];
  });
  const [tanks, setTanks] = useState<SavedTank[]>(() => {
    const initialCfg = loadApiConfig();
    if (!initialCfg.accessCode) return [];
    const cached = loadOfflineCache(initialCfg.farmId, initialCfg.baseUrl);
    return cached
      ? cached.bassins.filter((b) => !b.archive_le).map(mapServerBassinToTank)
      : [];
  });
  const [localOnlyTanks, setLocalOnlyTanks] = useState<SavedTank[]>(() =>
    loadSavedLocalOnlyTanks()
  );

  const [tssModalOpen, setTssModalOpen] = useState(false);
  const [ammoniaModalOpen, setAmmoniaModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const [syncQueue, setSyncQueue] = useState<JournalQueueItem[]>(() => loadSyncQueue());
  const [queueStorageWarning, setQueueStorageWarning] = useState<string | null>(() =>
    getQueueLoadError()
  );
  const [pendingLogoutWarning, setPendingLogoutWarning] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAuthBlocked, setIsAuthBlocked] = useState(false);

  const [mesuresSchema, setMesuresSchema] = useState<Mesure[]>(() => loadCachedMesuresSchema());

  useEffect(() => {
    if (apiConfig.accessCode) {
      void getMesuresSchema({ baseUrl: apiConfig.baseUrl, token: apiConfig.accessCode })
        .then((m) => {
          if (Array.isArray(m) && m.length > 0) {
            setMesuresSchema(m);
          }
        })
        .catch(() => {});
    }
  }, [apiConfig.accessCode, apiConfig.baseUrl]);

  const activeServerBassin = useMemo(() => {
    if (serverBassins.length === 0) return null;
    return (
      serverBassins.find((b) => b.bassin === fieldState.activeTank) ??
      serverBassins.find((b) => b.nom === fieldState.activeTank) ??
      serverBassins[0]
    );
  }, [serverBassins, fieldState.activeTank]);

  const currentJournee = useMemo(() => {
    if (!activeServerBassin || !offlineCache?.journeeFerme) return null;
    return (
      offlineCache.journeeFerme.bassins.find((b) => b.bassin === activeServerBassin.bassin)
        ?.journee ?? null
    );
  }, [activeServerBassin, offlineCache]);

  const [serverJournalEntries, setServerJournalEntries] = useState<EntreeRecue[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (!activeServerBassin || !apiConfig.accessCode) {
      setServerJournalEntries([]);
      return;
    }
    const currentJour = activeServerBassin.fiche?.mise_en_eau
      ? computeJourFromMiseEnEau(activeServerBassin.fiche.mise_en_eau, new Date())
      : activeServerBassin.jour ?? 0;

    void getHistoriqueBassin(activeServerBassin.bassin, 'tache', currentJour ?? undefined, {
      baseUrl: apiConfig.baseUrl,
      token: apiConfig.accessCode,
    })
      .then((res) => {
        if (!cancelled && Array.isArray(res)) {
          setServerJournalEntries(res);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeServerBassin?.bassin, apiConfig.accessCode, apiConfig.baseUrl, syncQueue.length]);

  // Relevés du bassin : ce que le serveur a reçu, plus ce qui attend encore sur ce téléphone.
  const [releves, setReleves] = useState<{ bassin: string; entrees: EntreeRecue[] } | null>(null);
  const [relevesErreur, setRelevesErreur] = useState(false);

  useEffect(() => {
    const bassin = activeServerBassin?.bassin;
    if (!bassin || !apiConfig.accessCode) {
      setReleves(null);
      return;
    }
    let cancelled = false;
    void getHistoriqueBassin(bassin, 'mesure', undefined, {
      baseUrl: apiConfig.baseUrl,
      token: apiConfig.accessCode,
    })
      .then((res) => {
        if (cancelled) return;
        setReleves({ bassin, entrees: Array.isArray(res) ? res : [] });
        setRelevesErreur(false);
      })
      .catch(() => {
        if (!cancelled) setRelevesErreur(true);
      });
    return () => {
      cancelled = true;
    };
  }, [
    activeServerBassin?.bassin,
    apiConfig.accessCode,
    apiConfig.baseUrl,
    syncQueue.length,
    offlineCache?.journeeSavedAt,
  ]);

  const recentMeasurements = useMemo<ReleveAffiche[]>(() => {
    const bassin = activeServerBassin?.bassin;
    if (!bassin) return [];
    const nombres = (v: unknown): Record<string, number> =>
      v && typeof v === 'object'
        ? Object.fromEntries(
            Object.entries(v as Record<string, unknown>).filter(
              (e): e is [string, number] => typeof e[1] === 'number'
            )
          )
        : {};
    const quand = (iso: string | undefined) =>
      iso
        ? new Date(iso).toLocaleString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })
        : '';
    const locaux = syncQueue
      .filter(
        (q) =>
          q.type === 'mesure' && q.bassin === bassin && isItemMatchingConnection(q, apiConfig)
      )
      .reverse()
      .map((q) => ({
        id: q.uuid,
        quand: quand(q.createdAt),
        jour: q.jour ?? null,
        valeurs: nombres(q.corps.valeurs),
        remarque: typeof q.corps.remarque === 'string' ? q.corps.remarque : undefined,
        etat: q.refus
          ? `Refusé : ${q.refus}`
          : q.aVerifier || q.erreurMigration
          ? 'À vérifier dans Réglages'
          : 'En attente d’envoi',
      }));
    const enFile = new Set(locaux.map((l) => l.id));
    const recus = (releves?.bassin === bassin ? releves.entrees : [])
      .filter((e) => !enFile.has(e.uuid))
      .map((e) => ({
        id: e.uuid,
        quand: quand(e.recu_le),
        jour: e.jour,
        valeurs: nombres(e.corps?.valeurs),
        remarque: typeof e.corps?.remarque === 'string' ? e.corps.remarque : undefined,
        etat: null,
      }));
    return [...locaux, ...recus].slice(0, 10);
  }, [activeServerBassin?.bassin, apiConfig, releves, syncQueue]);

  const taskStates = useMemo(() => {
    if (!activeServerBassin) return {};
    const currentJour = activeServerBassin.fiche?.mise_en_eau
      ? computeJourFromMiseEnEau(activeServerBassin.fiche.mise_en_eau, new Date())
      : activeServerBassin.jour ?? 0;
    return computeTaskStates(
      serverJournalEntries,
      syncQueue,
      activeServerBassin.bassin,
      currentJour
    );
  }, [activeServerBassin, serverJournalEntries, syncQueue]);

  const syncInFlightRef = useRef(false);
  const activeSyncPromiseRef = useRef<Promise<void> | null>(null);
  const pendingSyncRequestRef = useRef<{
    silent?: boolean;
    isManual?: boolean;
    configOverride?: ApiConfig;
  } | null>(null);
  const retryAfterUntilRef = useRef(0);
  const authBlockedRef = useRef(false);

  const notify = useCallback(
    (
      tone: FeedbackTone,
      text: string,
      opts?: { actionLabel?: string; onAction?: () => void }
    ) => {
      setFeedback({ id: Date.now() + Math.random(), tone, text, ...opts });
    },
    []
  );

  // Afficher un message clair au démarrage si la mémoire était pleine lors de la lecture de la file
  useEffect(() => {
    const err = getQueueLoadError();
    if (err) {
      setQueueStorageWarning(err);
      notify('error', err);
    }
  }, [notify]);

  const handleAuthRefusedOnce = useCallback(() => {
    const wasBlocked = authBlockedRef.current;
    authBlockedRef.current = true;
    setIsAuthBlocked(true);
    if (!wasBlocked) {
      notify('error', 'Code refusé');
    }
  }, [notify]);

  const resetAuthBlocked = useCallback(() => {
    authBlockedRef.current = false;
    setIsAuthBlocked(false);
  }, []);

  const syncWithServer = useCallback(
    async (opts?: {
      silent?: boolean;
      isManual?: boolean;
      configOverride?: ApiConfig;
    }): Promise<void> => {
      const cfg = opts?.configOverride ?? loadApiConfig();
      if (!cfg.accessCode) return;

      if (syncInFlightRef.current) {
        const prevPending = pendingSyncRequestRef.current;
        pendingSyncRequestRef.current = {
          silent: opts?.silent ?? prevPending?.silent,
          isManual: Boolean(opts?.isManual || prevPending?.isManual),
          configOverride: opts?.configOverride ?? prevPending?.configOverride,
        };
        if (activeSyncPromiseRef.current) {
          await activeSyncPromiseRef.current;
        }
        return;
      }

      if (opts?.isManual) {
        resetAuthBlocked();
      } else if (authBlockedRef.current) {
        return;
      }

      if (!opts?.isManual && Date.now() < retryAfterUntilRef.current) {
        return;
      }

      const executeOneSync = async (runOpts?: {
        silent?: boolean;
        isManual?: boolean;
        configOverride?: ApiConfig;
      }): Promise<void> => {
        const runCfg = runOpts?.configOverride ?? loadApiConfig();
        if (!runCfg.accessCode) return;
        if (runOpts?.isManual) {
          resetAuthBlocked();
        } else if (authBlockedRef.current) {
          return;
        }
        if (!runOpts?.isManual && Date.now() < retryAfterUntilRef.current) {
          return;
        }

        try {
          // Ne jamais bloquer sur navigator.onLine : seule la réponse ou l'échec réseau compte
          const allBassins = await getBassins(true, {
            baseUrl: runCfg.baseUrl,
            token: runCfg.accessCode,
          });
          const afterBassinsCfg = loadApiConfig();
          if (
            afterBassinsCfg.accessCode !== runCfg.accessCode ||
            normalizeBaseUrl(afterBassinsCfg.baseUrl) !== normalizeBaseUrl(runCfg.baseUrl)
          ) {
            return;
          }

          const migration = migrateSyncQueueWithBassins(allBassins, runCfg.farmId, runCfg.baseUrl);
          setSyncQueue(migration.queue);

          // La liste du serveur remplace toute la liste affichée, même si elle est vide
          const activeBassins = allBassins.filter((b) => !b.archive_le);
          const mapped = activeBassins.map(mapServerBassinToTank);
          setServerBassins(activeBassins);
          setTanks(mapped);
          setFieldState((prev) => {
            if (mapped.length === 0) {
              return prev.activeTank ? { ...prev, activeTank: '' } : prev;
            }
            const stillExists = mapped.some((t) => t.id === prev.activeTank);
            return stillExists ? prev : { ...prev, activeTank: mapped[0].id };
          });

          const res = await flushSyncQueue(runCfg, { bassins: allBassins });
          setSyncQueue(res.remaining);
          const latestCfg = loadApiConfig();
          if (
            latestCfg.accessCode !== runCfg.accessCode ||
            normalizeBaseUrl(latestCfg.baseUrl) !== normalizeBaseUrl(runCfg.baseUrl)
          ) {
            return;
          }
          setApiConfig(latestCfg);

          // Mettre à jour bassinsSavedAt et journeeSavedAt séparément
          const bassinsNow = new Date().toISOString();
          try {
            const journeeFerme = await getJourneeFerme({
              baseUrl: runCfg.baseUrl,
              token: runCfg.accessCode,
            });
            const postJourneeCfg = loadApiConfig();
            if (
              postJourneeCfg.accessCode !== runCfg.accessCode ||
              normalizeBaseUrl(postJourneeCfg.baseUrl) !== normalizeBaseUrl(runCfg.baseUrl)
            ) {
              return;
            }
            const journeeNow = new Date().toISOString();
            const nextCache: OfflineFarmCache = {
              farmId: latestCfg.farmId,
              baseUrl: normalizeBaseUrl(runCfg.baseUrl),
              bassins: allBassins,
              journeeFerme,
              bassinsSavedAt: bassinsNow,
              journeeSavedAt: journeeNow,
            };
            saveOfflineCache(nextCache);
            setOfflineCache(nextCache);

            if (journeeFerme && Array.isArray(journeeFerme.bassins)) {
              for (const b of journeeFerme.bassins) {
                if (b.journee && Array.isArray(b.journee.taches)) {
                  registerKnownServerTaskIds(b.journee.taches.map((t) => t.id));
                }
              }
            }
          } catch (journeeErr) {
            const postJourneeErrCfg = loadApiConfig();
            if (
              postJourneeErrCfg.accessCode !== runCfg.accessCode ||
              normalizeBaseUrl(postJourneeErrCfg.baseUrl) !== normalizeBaseUrl(runCfg.baseUrl)
            ) {
              return;
            }
            const existing = loadOfflineCache(latestCfg.farmId, runCfg.baseUrl);
            const nextCache: OfflineFarmCache = {
              farmId: latestCfg.farmId,
              baseUrl: normalizeBaseUrl(runCfg.baseUrl),
              bassins: allBassins,
              journeeFerme: existing?.journeeFerme ?? null,
              bassinsSavedAt: bassinsNow,
              journeeSavedAt: existing?.journeeSavedAt ?? null,
            };
            saveOfflineCache(nextCache);
            setOfflineCache(nextCache);

            if (journeeErr instanceof ApiError && journeeErr.status === 401) {
              handleAuthRefusedOnce();
              return;
            }
            if (journeeErr instanceof ApiError && journeeErr.status === 429) {
              const waitSec =
                journeeErr.retryAfterSec && journeeErr.retryAfterSec > 0
                  ? journeeErr.retryAfterSec
                  : 60;
              retryAfterUntilRef.current = Date.now() + waitSec * 1000;
              if (!runOpts?.silent) {
                notify('vigilance', journeeErr.message);
              }
              return;
            }
            if (!runOpts?.silent) {
              notify(
                'vigilance',
                journeeErr instanceof Error
                  ? journeeErr.message
                  : 'Impossible de lire la journée du serveur.'
              );
            }
            return;
          }

          if (res.syncedCount > 0) {
            notify('success', 'Envoyé');
          } else if (!runOpts?.silent) {
            notify('success', MESSAGES.success.serverConnected(runCfg.farmName || 'BFTSim'));
          }
          if (res.rejected.length > 0) {
            notify('error', res.rejected[0].motif || 'Entrée refusée par le serveur.');
          }
        } catch (err) {
          const errCfg = loadApiConfig();
          if (
            errCfg.accessCode !== runCfg.accessCode ||
            normalizeBaseUrl(errCfg.baseUrl) !== normalizeBaseUrl(runCfg.baseUrl)
          ) {
            return;
          }
          if (err instanceof ApiError && err.status === 429) {
            const waitSec = err.retryAfterSec && err.retryAfterSec > 0 ? err.retryAfterSec : 60;
            retryAfterUntilRef.current = Date.now() + waitSec * 1000;
            if (!runOpts?.silent) {
              notify('vigilance', err.message);
            }
          } else if (err instanceof ApiError && err.status === 401) {
            handleAuthRefusedOnce();
          } else if (err instanceof ApiError && err.status === 403) {
            notify('error', err.message);
          } else if (!runOpts?.silent) {
            notify(
              'error',
              err instanceof Error
                ? err.message
                : 'Synchronisation impossible pour le moment.'
            );
          }
        }
      };

      const runPromise = (async () => {
        syncInFlightRef.current = true;
        setIsSyncing(true);
        try {
          let nextRunOpts:
            | { silent?: boolean; isManual?: boolean; configOverride?: ApiConfig }
            | undefined = opts ?? {};
          while (nextRunOpts) {
            await executeOneSync(nextRunOpts);
            const queued = pendingSyncRequestRef.current;
            pendingSyncRequestRef.current = null;
            if (queued) {
              const targetCfg = queued.configOverride ?? loadApiConfig();
              nextRunOpts = targetCfg.accessCode ? queued : undefined;
            } else {
              nextRunOpts = undefined;
            }
          }
        } finally {
          syncInFlightRef.current = false;
          activeSyncPromiseRef.current = null;
          setIsSyncing(false);
        }
      })();

      activeSyncPromiseRef.current = runPromise;
      await runPromise;
    },
    [handleAuthRefusedOnce, notify, resetAuthBlocked]
  );

  // Synchroniser à l'ouverture, au retour réseau (online) et au retour sur l'app (même si file vide)
  useEffect(() => {
    if (apiConfig.accessCode) {
      setOfflineCache(loadOfflineCache(apiConfig.farmId, apiConfig.baseUrl));
      void syncWithServer({ silent: true });
    } else {
      setOfflineCache(null);
      setServerBassins([]);
      setTanks([]);
    }

    const triggerSync = () => {
      if (loadApiConfig().accessCode) {
        void syncWithServer({ silent: true });
      }
    };
    return surRetour(triggerSync);
  }, [apiConfig.accessCode, apiConfig.farmId, apiConfig.baseUrl, syncWithServer]);

  // Essayer d'envoyer chaque minute s'il reste des saisies envoyables et pas de blocage 401
  useEffect(() => {
    if (!apiConfig.accessCode || isAuthBlocked) return;
    const hasPendingSendable = syncQueue.some(
      (item) =>
        isItemMatchingConnection(item, apiConfig) &&
        !item.refus &&
        !item.aVerifier &&
        !item.erreurMigration &&
        !item.attenteConfirmationFerme
    );
    if (!hasPendingSendable) return;

    const timer = setInterval(() => {
      if (authBlockedRef.current) return;
      if (Date.now() < retryAfterUntilRef.current) return;
      if (loadApiConfig().accessCode) {
        void syncWithServer({ silent: true });
      }
    }, 60_000);
    return () => clearInterval(timer);
  }, [apiConfig, isAuthBlocked, syncQueue, syncWithServer]);

  // Tant qu'un plan est en calcul, relire le serveur pour afficher la journée dès qu'elle est prête.
  const planEnCalcul = serverBassins.some((b) => b.plan?.statut === 'calcul');
  useEffect(() => {
    if (!planEnCalcul || !apiConfig.accessCode || isAuthBlocked) return;
    const timer = setInterval(() => {
      if (appVisible()) void syncWithServer({ silent: true });
    }, 10_000);
    return () => clearInterval(timer);
  }, [planEnCalcul, apiConfig.accessCode, isAuthBlocked, syncWithServer]);

  // Couleurs de l'app : le plein soleil l'emporte sur la nuit.
  useEffect(() => {
    changerMode(prefs.sunlightMode ? 'soleil' : isDark ? 'nuit' : 'clair');
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark, prefs.sunlightMode]);

  useEffect(() => {
    saveState(fieldState);
  }, [fieldState]);

  useEffect(() => {
    saveJson(RESEARCH_STORAGE_KEYS.reminders, reminders);
  }, [reminders]);

  useEffect(() => {
    saveJson(FIELD_STORAGE_KEYS.profile, userProfile);
  }, [userProfile]);

  useEffect(() => {
    saveJson(FIELD_STORAGE_KEYS.prefs, prefs);
  }, [prefs]);

  useEffect(() => {
    saveJson(FIELD_STORAGE_KEYS.tanks, localOnlyTanks);
  }, [localOnlyTanks]);

  const handleSaveTssRecord = (record: TssCalculationRecord) => {
    setFieldState((prev) => ({
      ...prev,
      tssHistory: [record, ...prev.tssHistory].slice(0, 20),
    }));
    notify('success', MESSAGES.success.tssSaved(Math.round(record.tssMgL).toLocaleString('fr-FR')));
  };

  /**
   * Ajoute une saisie à la file du téléphone, puis l'envoie.
   * Lève une erreur si rien n'a été écrit : l'écran garde alors ce qui a été tapé.
   */
  const enregistrerSaisie = (type: TypeEntree, corps: Record<string, unknown>) => {
    if (!activeServerBassin) {
      throw new Error('Sélectionnez un bassin du serveur pour saisir');
    }
    const jour = activeServerBassin.fiche?.mise_en_eau
      ? computeJourFromMiseEnEau(activeServerBassin.fiche.mise_en_eau, new Date())
      : activeServerBassin.jour ?? 0;
    const updatedQueue = appendSyncQueueItem({
      type,
      bassin: activeServerBassin.bassin,
      jour: jour ?? 0,
      farmId: apiConfig.farmId ?? null,
      baseUrl: apiConfig.accessCode ? normalizeBaseUrl(apiConfig.baseUrl) : null,
      corps,
    });
    setSyncQueue(updatedQueue);
    notify('info', 'Enregistré sur ce téléphone');
    if (apiConfig.accessCode) {
      void syncWithServer({ silent: true });
    }
  };

  /** Pour les gestes sans formulaire : l'erreur s'affiche en bandeau. */
  const essayerSaisie = (type: TypeEntree, corps: Record<string, unknown>): boolean => {
    try {
      enregistrerSaisie(type, corps);
      return true;
    } catch (err) {
      notify('error', err instanceof Error ? err.message : MESSAGE_MEMOIRE_PLEINE);
      return false;
    }
  };

  const handleToggleTask = (taskId: string) => {
    const nextEtat: EtatTache = taskStates[taskId] ? 'defait' : 'fait';
    essayerSaisie('tache', { tache: taskId, etat: nextEtat });
  };

  const handleAddMeasurement = (valeurs: Record<string, number>, remarque?: string) =>
    enregistrerSaisie('mesure', { valeurs, ...(remarque ? { remarque } : {}) });

  const handleActionMessage = (
    messageId: number,
    statut: 'lu' | 'fait',
    reponse?: string
  ): boolean =>
    essayerSaisie('message', { message: messageId, statut, ...(reponse ? { reponse } : {}) });

  const handleTogglePurgeStep = (stepId: string) => {
    setFieldState((prev) => {
      const exists = prev.purgeStepsChecked.includes(stepId);
      return {
        ...prev,
        purgeStepsChecked: exists
          ? prev.purgeStepsChecked.filter((i) => i !== stepId)
          : [...prev.purgeStepsChecked, stepId],
      };
    });
  };

  const resetDisplayedServerData = useCallback(() => {
    clearOfflineCache();
    setOfflineCache(null);
    setServerBassins([]);
    setTanks([]);
    setFieldState((prev) => ({ ...prev, activeTank: '' }));
  }, []);

  const handleAuthenticate = (
    mode: AuthMode,
    serverSession?: { baseUrl: string; accessCode: string; moi: ApiMoiResponse }
  ) => {
    resetAuthBlocked();
    retryAfterUntilRef.current = 0;
    setFieldState((prev) => ({
      ...prev,
      hasCompletedOnboarding: true,
      authMode: mode,
      ...(serverSession
        ? {
            farmName: serverSession.moi.ferme,
            userDisplayName: serverSession.moi.nom || prev.userDisplayName,
          }
        : {}),
    }));
    if (serverSession) {
      // Comparer avec l'état React apiConfig d'avant connexion (verifyAndConnectFarmCode a déjà écrit localStorage)
      const prevCfg = apiConfig;
      const nextUrl = normalizeBaseUrl(serverSession.baseUrl);
      const cleanedCode = serverSession.accessCode.trim();
      const changedConnection =
        prevCfg.farmId !== serverSession.moi.ferme_id ||
        normalizeBaseUrl(prevCfg.baseUrl) !== nextUrl ||
        prevCfg.accessCode !== cleanedCode;
      if (changedConnection) {
        resetDisplayedServerData();
      }

      const nextCfg: ApiConfig = {
        ...prevCfg,
        baseUrl: nextUrl,
        accessCode: cleanedCode,
        farmId: serverSession.moi.ferme_id,
        farmName: serverSession.moi.ferme,
        userName: serverSession.moi.nom ?? '',
        ...(changedConnection ? { lastSyncedAt: null } : {}),
      };
      saveApiConfig(nextCfg);
      setApiConfig(nextCfg);
      const serverFirstName = serverSession.moi.nom?.trim();
      if (serverFirstName) {
        setUserProfile((prev) => ({ ...prev, firstName: serverFirstName }));
      }
      void syncWithServer({ silent: true, configOverride: nextCfg });
      notify('success', MESSAGES.success.serverConnected(serverSession.moi.ferme));
    }
    setShowOnboarding(false);
    setSection('journee');
  };

  const handleConnectServer = async (url: string, code: string) => {
    const cleanedCode = code.trim();
    const prevCfg = apiConfig;
    const { moi, normalizedUrl } = await verifyAndConnectFarmCode(cleanedCode, url);
    resetAuthBlocked();
    retryAfterUntilRef.current = 0;

    const changedConnection =
      prevCfg.farmId !== moi.ferme_id ||
      normalizeBaseUrl(prevCfg.baseUrl) !== normalizedUrl ||
      prevCfg.accessCode !== cleanedCode;
    if (changedConnection) {
      resetDisplayedServerData();
    }

    const nextCfg: ApiConfig = {
      ...loadApiConfig(),
      baseUrl: normalizedUrl,
      accessCode: cleanedCode,
      farmId: moi.ferme_id,
      farmName: moi.ferme,
      userName: moi.nom ?? '',
      ...(changedConnection ? { lastSyncedAt: null } : {}),
    };
    saveApiConfig(nextCfg);
    setApiConfig(nextCfg);
    setFieldState((prev) => ({
      ...prev,
      authMode: 'farm_code',
      farmName: moi.ferme,
      userDisplayName: moi.nom || prev.userDisplayName,
    }));
    await syncWithServer({ silent: true, configOverride: nextCfg });
    notify('success', MESSAGES.success.serverConnected(moi.ferme));
  };

  const handleDisconnectServer = (opts?: { silent?: boolean }) => {
    pendingSyncRequestRef.current = null;
    resetAuthBlocked();
    retryAfterUntilRef.current = 0;
    resetDisplayedServerData();
    const nextCfg: ApiConfig = {
      ...DEFAULT_API_CONFIG,
      baseUrl: apiConfig.baseUrl,
    };
    saveApiConfig(nextCfg);
    setApiConfig(nextCfg);
    if (!opts?.silent) {
      notify('info', MESSAGES.success.serverDisconnected);
    }
  };

  const handleBassinCreated = useCallback(
    (created: ResumeBassin) => {
      setServerBassins((prev) => {
        const exists = prev.some((b) => b.bassin === created.bassin);
        const next = exists
          ? prev.map((b) => (b.bassin === created.bassin ? created : b))
          : [created, ...prev];
        return next.filter((b) => !b.archive_le);
      });
      const mapped = mapServerBassinToTank(created);
      setTanks((prev) => {
        const exists = prev.some((t) => t.id === mapped.id);
        return exists
          ? prev.map((t) => (t.id === mapped.id ? mapped : t))
          : [mapped, ...prev];
      });
      setFieldState((prev) => ({ ...prev, activeTank: created.bassin }));

      const existingCache = loadOfflineCache(apiConfig.farmId, apiConfig.baseUrl);
      if (existingCache) {
        const others = existingCache.bassins.filter((b) => b.bassin !== created.bassin);
        const nextCache: OfflineFarmCache = {
          ...existingCache,
          bassins: [created, ...others],
          bassinsSavedAt: new Date().toISOString(),
        };
        saveOfflineCache(nextCache);
        setOfflineCache(nextCache);
      }

      void syncWithServer({ silent: true });
    },
    [apiConfig.baseUrl, apiConfig.farmId, syncWithServer]
  );

  const handleSubmitEveningReport = (report: { morts?: number; observations?: string }) =>
    enregistrerSaisie('bilan', {
      ...(report.morts !== undefined ? { morts: report.morts } : {}),
      ...(report.observations ? { observations: report.observations } : {}),
    });

  const handleExportJson = async () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        profile: userProfile,
        preferences: prefs,
        tanks,
        localOnlyTanks,
        reminders,
        // Tout ce qui n'est pas encore sur le serveur : la file, sa copie, et l'illisible.
        saisiesEnAttente: syncQueue,
        saisiesCopieDeSauvegarde: lireBrut(SYNC_QUEUE_BACKUP_KEY),
        saisiesIllisibles: getUnreadableQueueInfo(),
        calculsMes: fieldState.tssHistory,
        anciensScenariosLocaux: lireBrut(SCENARIOS_KEY),
      };
      // Le code d'accès n'est dans aucun de ces blocs ; ceinture et bretelles.
      const code = apiConfig.accessCode;
      let texte = JSON.stringify(payload, null, 2);
      if (code) texte = texte.split(code).join('[code retiré]');
      await partagerTexte('bftsim-donnees.json', texte);
      notify('success', MESSAGES.success.exportReady);
    } catch {
      notify('error', MESSAGES.errors.exportFailed);
    }
  };

  const handleDeleteAccount = () => {
    try {
      localStorage.clear();
    } catch {
      notify('error', MESSAGES.errors.storageResetFailed);
      return;
    }
    pendingSyncRequestRef.current = null;
    resetAuthBlocked();
    retryAfterUntilRef.current = 0;
    clearOfflineCache();
    setOfflineCache(null);
    setUserProfile(DEFAULT_USER_PROFILE);
    setPrefs(DEFAULT_APP_PREFERENCES);
    setServerBassins([]);
    setTanks([]);
    setLocalOnlyTanks([]);
    setFieldState(INITIAL_STORAGE_STATE);
    setApiConfig(DEFAULT_API_CONFIG);
    setSyncQueue([]);
    setQueueStorageWarning(null);
    setOnboardingStep(3);
    setShowOnboarding(true);
    notify('success', MESSAGES.success.accountDeleted);
  };


  // Notifications : uniquement ce que le serveur signale dans la journée de chaque bassin.
  const notifications: AppNotification[] = [
    ...(offlineCache?.journeeFerme?.bassins ?? []).flatMap((b): AppNotification[] => [
      ...b.journee.alertes.map((texte, i) => ({
        id: `${b.bassin}-alerte-${i}`,
        bassin: b.bassin,
        title: virgules(texte),
        meta: b.nom,
        level: 'urgence' as const,
        icon: 'warning' as const,
      })),
      // Conseil sans alerte (chute du floc, par exemple) : à signaler aussi.
      ...(b.journee.alertes.length === 0 ? b.journee.actions_alerte : []).map((texte, i) => ({
        id: `${b.bassin}-action-${i}`,
        bassin: b.bassin,
        title: virgules(texte),
        meta: b.nom,
        level: 'vigilance' as const,
        icon: 'warning' as const,
      })),
      ...b.journee.messages
        .filter((m) => m.statut !== 'lu' && m.statut !== 'fait')
        .map((m) => ({
          id: `${b.bassin}-message-${m.id}`,
          bassin: b.bassin,
          title: m.texte,
          meta: `${b.nom} · message du conseiller`,
          level: 'vigilance' as const,
          icon: 'schedule' as const,
        })),
    ]),
    ...serverBassins
      .filter((b) => b.plan?.statut === 'calcul' || b.plan?.statut === 'echec')
      .map((b): AppNotification => ({
        id: `${b.bassin}-plan`,
        bassin: b.bassin,
        title: b.plan?.statut === 'echec' ? 'Le calcul du plan a échoué' : 'Plan en calcul',
        meta: b.nom,
        level: b.plan?.statut === 'echec' ? 'vigilance' : 'stable',
        icon: 'calc',
      })),
  ];
  const unreadNotificationsCount = notifications.filter((n) => n.level !== 'stable').length;
  const heuresRepas = [
    ...new Set(
      (offlineCache?.journeeFerme?.bassins ?? [])
        .map((b) => (b.journee.consignes?.heures_repas ?? []).join(' · '))
        .filter(Boolean)
    ),
  ];
  const choisirBassin = (id: string) => setFieldState((prev) => ({ ...prev, activeTank: id }));

  const pendingSyncCount = apiConfig.accessCode
    ? syncQueue.filter(
        (item) =>
          isItemMatchingConnection(item, apiConfig) &&
          !item.refus &&
          !item.aVerifier &&
          !item.erreurMigration &&
          !item.attenteConfirmationFerme
      ).length
    : 0;
  const refusedCount = apiConfig.accessCode
    ? syncQueue.filter((item) => Boolean(item.refus)).length
    : 0;
  const attentionCount = apiConfig.accessCode
    ? syncQueue.filter(
        (item) =>
          !item.refus &&
          (Boolean(item.aVerifier) ||
            Boolean(item.erreurMigration) ||
            item.farmId === undefined ||
            item.farmId === null ||
            typeof item.baseUrl !== 'string' ||
            !isItemMatchingConnection(item, apiConfig) ||
            Boolean(item.attenteConfirmationFerme))
      ).length
    : 0;

  useEffect(() => {
    const retour = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showOnboarding) {
        if (onboardingStep === 0) return false;
        setOnboardingStep(onboardingStep - 1);
        return true;
      }
      if (section === 'journee') return false;
      setSection(PAGE_PRECEDENTE[section] ?? 'journee');
      return true;
    });
    return () => retour.remove();
  }, [showOnboarding, onboardingStep, section]);

  useEffect(() => {
    signalerEchecEcriture(() => notify('error', MESSAGES.errors.storageWriteFailed));
    return () => signalerEchecEcriture(null);
  }, [notify]);

  if (showOnboarding) {
    return (
      <>
        <View style={{ flex: 1, backgroundColor: MARQUE.fond, paddingTop: insets.top, paddingBottom: insets.bottom }}>
          <ScrollView
            key={onboardingStep}
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <OnboardingFlow
              step={onboardingStep}
              onChangeStep={setOnboardingStep}
              onOpenTssCalculator={() => setTssModalOpen(true)}
              onOpenAmmoniaProtocol={() => setAmmoniaModalOpen(true)}
              onAuthenticate={handleAuthenticate}
            />
          </ScrollView>
        </View>
        <TssCalculatorModal
          open={tssModalOpen}
          onClose={() => setTssModalOpen(false)}
          onSaveRecord={handleSaveTssRecord}
        />
        <AmmoniaProtocolModal
          open={ammoniaModalOpen}
          onClose={() => setAmmoniaModalOpen(false)}
          checkedSteps={fieldState.purgeStepsChecked}
          onToggleStep={handleTogglePurgeStep}
        />
        <FeedbackBanner message={feedback} onDismiss={() => setFeedback(null)} />
        <OfflineIndicator
          pendingSyncCount={pendingSyncCount}
          refusedCount={refusedCount}
          attentionCount={attentionCount}
          offlineDataDate={offlineCache?.journeeSavedAt ?? null}
          journeeDate={offlineCache?.journeeFerme?.date ?? null}
          isAuthBlocked={isAuthBlocked}
          isSyncing={isSyncing}
          onSyncNow={() => void syncWithServer({ isManual: true })}
        />
      </>
    );
  }

  return (
    <>
      <DashboardShell
        section={section}
        onChangeSection={setSection}
        bassinNom={activeServerBassin?.nom ?? 'Aucun bassin'}
        unreadNotificationsCount={unreadNotificationsCount}
        isDark={isDark && !prefs.sunlightMode}
        onToggleTheme={() => {
          if (prefs.sunlightMode) {
            setPrefs((prev) => ({ ...prev, sunlightMode: false }));
          }
          setIsDark((d) => !d);
        }}
        onOpenOnboarding={() => {
          setOnboardingStep(0);
          setShowOnboarding(true);
        }}
      >
        {localOnlyTanks.length > 0 && (
          <Section
            aria-label="Bassins locaux inconnus du serveur"
            className="mb-6 rounded-2xl border border-warn/40 bg-warn-soft/30 px-4 py-3 flex flex-col gap-2"
          >
            <Span className="text-xs font-semibold text-ink">
              Bassins locaux conservés en lecture seule (saisie désactivée)
            </Span>
            <Div className="flex flex-wrap gap-2">
              {localOnlyTanks.map((lt) => (
                <Div
                  key={lt.id}
                  className="rounded-xl border border-hairline bg-surface px-3 py-2 text-xs flex items-center gap-2"
                >
                  <Span className="font-semibold text-ink">{lt.name}</Span>
                  <Span className="text-ink-soft">
                    · Bassin local, inconnu du serveur
                  </Span>
                </Div>
              ))}
            </Div>
          </Section>
        )}

        {section === 'journee' && (
          <RoutinesView
            serverBassins={serverBassins}
            activeServerBassin={activeServerBassin}
            journee={currentJournee}
            taskStates={taskStates}
            onToggleTask={handleToggleTask}
            onAddMeasurement={handleAddMeasurement}
            onActionMessage={handleActionMessage}
            mesuresSchema={mesuresSchema}
            recentMeasurements={recentMeasurements}
            relevesIncomplets={relevesErreur && Boolean(activeServerBassin)}
            onOpenAmmoniaProtocol={() => setAmmoniaModalOpen(true)}
            onSelectTank={choisirBassin}
            onCreateBassin={() => setSection('nouveau_bassin')}
          />
        )}

        {section === 'comparaison' && (
          <PrevuReelView
            bassin={activeServerBassin}
            serverBassins={serverBassins}
            apiConfig={apiConfig}
            onSelectTank={choisirBassin}
            onOpenLimites={() => setSection('limites')}
          />
        )}

        {section === 'limites' && <LimitesView onBack={() => setSection('comparaison')} />}

        {section === 'outils' && (
          <Div className="flex flex-col gap-6">
            <Div
              role="tablist"
              aria-label="Sections Outils et Terrain"
              className="flex items-center gap-6 border-b border-hairline overflow-x-auto"
            >
              <Button
                type="button"
                role="tab"
                aria-selected={toolsSubTab === 'rapides'}
                onClick={() => setToolsSubTab('rapides')}
                className={`relative min-h-[44px] pb-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 -mb-px ${
                  toolsSubTab === 'rapides'
                    ? 'border-biofloc text-ink font-semibold'
                    : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                Outils rapides
              </Button>
              <Button
                type="button"
                role="tab"
                aria-selected={toolsSubTab === 'calculs'}
                onClick={() => setToolsSubTab('calculs')}
                className={`relative min-h-[44px] pb-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 -mb-px ${
                  toolsSubTab === 'calculs'
                    ? 'border-biofloc text-ink font-semibold'
                    : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                Laboratoire
              </Button>
            </Div>

            {toolsSubTab === 'rapides' && (
              <OutilsGridView
                onOpenCarbone={() => setSection('carbone')}
                onOpenTssModal={() => setTssModalOpen(true)}
                onOpenLab={() => setToolsSubTab('calculs')}
              />
            )}

            {toolsSubTab === 'calculs' && (
              <AcademyView
                tssHistory={fieldState.tssHistory}
                onSaveTssRecord={handleSaveTssRecord}
              />
            )}
          </Div>
        )}

        {section === 'nouveau_bassin' && (
          <NouveauBassinView
            apiConfig={apiConfig}
            onBack={() => setSection('journee')}
            onCreatedBassin={handleBassinCreated}
            onOpenJournee={(bassinId) => {
              setFieldState((prev) => ({ ...prev, activeTank: bassinId }));
              setSection('journee');
            }}
          />
        )}

        {section === 'bilan_soir' && (
          <BilanSoirView
            tankName={activeServerBassin ? activeServerBassin.nom : fieldState.activeTank}
            hasServerBassin={Boolean(activeServerBassin)}
            onBack={() => setSection('historique')}
            onSubmitReport={handleSubmitEveningReport}
          />
        )}

        {section === 'historique' && (
          <HistoriqueView
            tankName={activeServerBassin ? activeServerBassin.nom : fieldState.activeTank}
            serverBassinId={activeServerBassin?.bassin}
            serverBassins={serverBassins}
            onSelectTank={(tId) => setFieldState((prev) => ({ ...prev, activeTank: tId }))}
            onBack={() => setSection('journee')}
          />
        )}

        {section === 'carbone' && (
          <CarboneCalculatorView onBack={() => setSection('outils')} />
        )}

        {section === 'rappels' && (
          <RappelsView
            reminders={reminders}
            heuresRepas={heuresRepas}
            onToggleItem={(id) =>
              setReminders((prev) => ({
                ...prev,
                items: prev.items.map((item) =>
                  item.id === id ? { ...item, enabled: !item.enabled } : item
                ),
              }))
            }
            onToggleQuietNight={() =>
              setReminders((prev) => ({
                ...prev,
                quietNightEnabled: !prev.quietNightEnabled,
              }))
            }
            onBack={() => setSection('journee')}
          />
        )}

        {section === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            onBack={() => setSection('profil')}
            onOpenNotification={(notif) => {
              choisirBassin(notif.bassin);
              setSection('journee');
            }}
            onOpenRappels={() => setSection('rappels')}
          />
        )}

        {section === 'profil' && (
          <ProfilView
            profile={userProfile}
            unreadNotificationsCount={unreadNotificationsCount}
            onSaveProfile={(next) => {
              setUserProfile(next);
              notify('success', MESSAGES.success.profileSaved);
            }}
            onOpenNotifications={() => setSection('notifications')}
            onOpenReglages={() => setSection('reglages')}
          />
        )}

        {section === 'reglages' && (
          <ReglagesView
            prefs={prefs}
            onUpdatePrefs={setPrefs}
            apiConfig={apiConfig}
            pendingSyncCount={pendingSyncCount}
            syncQueue={syncQueue}
            isSyncing={isSyncing}
            offlineDataDate={offlineCache?.journeeSavedAt ?? null}
            journeeDate={offlineCache?.journeeFerme?.date ?? null}
            isAuthBlocked={isAuthBlocked}
            queueStorageWarning={queueStorageWarning}
            onConnectServer={handleConnectServer}
            onDisconnectServer={handleDisconnectServer}
            onSyncNow={() => syncWithServer({ isManual: true })}
            onConfirmQueueFarm={(uuid) => {
              if (apiConfig.farmId === null) return;
              try {
                const updated = confirmQueueItemForFarm(
                  uuid,
                  apiConfig.farmId,
                  apiConfig.baseUrl
                );
                setSyncQueue(updated);
                void syncWithServer({ silent: true });
              } catch (err) {
                notify(
                  'error',
                  err instanceof Error
                    ? err.message
                    : 'Saisie non enregistrée : mémoire du téléphone pleine.'
                );
              }
            }}
            onVerifyQueueItem={(uuid, nextCorps) => {
              const updated = verifyQueueItemCorps(uuid, nextCorps);
              setSyncQueue(updated);
              if (apiConfig.accessCode) {
                void syncWithServer({ silent: true });
              }
            }}
            onDiscardQueueItem={(uuid) => {
              try {
                const updated = discardQueueItem(uuid);
                setSyncQueue(updated);
              } catch (err) {
                notify(
                  'error',
                  err instanceof Error
                    ? err.message
                    : 'Saisie non enregistrée : mémoire du téléphone pleine.'
                );
              }
            }}
            onBack={() => setSection('profil')}
            onOpenRappels={() => setSection('rappels')}
            onLogout={() => {
              if (syncQueue.length > 0) {
                setPendingLogoutWarning(true);
                return;
              }
              handleDisconnectServer({ silent: true });
              setOnboardingStep(3);
              setShowOnboarding(true);
              notify('info', MESSAGES.success.logoutDone);
            }}
            onDeleteAccount={handleDeleteAccount}
            onExportJson={handleExportJson}
          />
        )}
      </DashboardShell>

      <TssCalculatorModal
        open={tssModalOpen}
        onClose={() => setTssModalOpen(false)}
        onSaveRecord={handleSaveTssRecord}
      />

      <AmmoniaProtocolModal
        open={ammoniaModalOpen}
        onClose={() => setAmmoniaModalOpen(false)}
        checkedSteps={fieldState.purgeStepsChecked}
        onToggleStep={handleTogglePurgeStep}
        latestTan={currentJournee?.saisi?.tan}
        latestPh={currentJournee?.saisi?.ph}
        latestTemp={currentJournee?.saisi?.temp}
      />

      <ConfirmDialog
        open={pendingLogoutWarning}
        title={'Se déconnecter avec des saisies en attente\u00A0?'}
        description={`La file hors ligne contient ${syncQueue.length} saisie(s). Elles restent sur ce téléphone et ne partiront jamais vers une autre ferme.`}
        confirmLabel="Se déconnecter quand même"
        onCancel={() => setPendingLogoutWarning(false)}
        onConfirm={() => {
          setPendingLogoutWarning(false);
          handleDisconnectServer({ silent: true });
          setOnboardingStep(3);
          setShowOnboarding(true);
          notify('info', MESSAGES.success.logoutDone);
        }}
      />

      <FeedbackBanner message={feedback} onDismiss={() => setFeedback(null)} />
      <OfflineIndicator
        pendingSyncCount={pendingSyncCount}
        refusedCount={refusedCount}
        attentionCount={attentionCount}
        offlineDataDate={offlineCache?.journeeSavedAt ?? null}
        journeeDate={offlineCache?.journeeFerme?.date ?? null}
        isAuthBlocked={isAuthBlocked}
        isSyncing={isSyncing}
        onSyncNow={() => void syncWithServer({ isManual: true })}
        onOpenQueue={() => setSection('reglages')}
      />
    </>
  );
}
