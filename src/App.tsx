import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AcademyView } from './components/AcademyView';
import { AmmoniaProtocolModal } from './components/AmmoniaProtocolModal';
import { CompareView } from './components/dashboard/CompareView';
import { DashboardShell, type DashboardSection } from './components/dashboard/DashboardShell';
import { JournalView } from './components/dashboard/JournalView';
import { ResultsView } from './components/dashboard/ResultsView';
import { ScenariosView } from './components/dashboard/ScenariosView';
import { BilanSoirView } from './components/field/BilanSoirView';
import { CarboneCalculatorView } from './components/field/CarboneCalculatorView';
import { HistoriqueView } from './components/field/HistoriqueView';
import { NotificationsView } from './components/field/NotificationsView';
import { NouveauBassinView } from './components/field/NouveauBassinView';
import { OutilsGridView } from './components/field/OutilsGridView';
import { ProfilView } from './components/field/ProfilView';
import { ReglagesView } from './components/field/ReglagesView';
import { OnboardingFlow } from './components/OnboardingFlow';
import { RappelsView } from './components/research/RappelsView';
import { ResearchDataView } from './components/research/ResearchDataView';
import { ResearchProjectsView } from './components/research/ResearchProjectsView';
import { ResearchSimulationsView } from './components/research/ResearchSimulationsView';
import { RoutinesView } from './components/RoutinesView';
import { TssCalculatorModal } from './components/TssCalculatorModal';
import {
  ConfirmDialog,
  FeedbackBanner,
  type FeedbackMessage,
  type FeedbackTone,
} from './components/ui/FeedbackBanner';
import { OfflineIndicator } from './components/ui/OfflineIndicator';
import { MESSAGES } from './data/messages';
import {
  INITIAL_STORAGE_STATE,
  loadState,
  saveState,
  type AuthMode,
  type BftStorageState,
  type TssCalculationRecord,
  type WaterMeasurement,
} from './data/biofloc';
import {
  DEFAULT_APP_PREFERENCES,
  DEFAULT_HISTORY_EVENTS,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_USER_PROFILE,
  FIELD_STORAGE_KEYS,
  WATER_COLORS,
  type AppNotification,
  type AppPreferences,
  type EveningReport,
  type HistoryEvent,
  type SavedTank,
  type UserProfile,
} from './data/fieldPages';
import {
  DEFAULT_REMINDERS,
  DEFAULT_RESEARCH_PROJECTS,
  DEFAULT_RESEARCH_SIMULATIONS,
  RESEARCH_STORAGE_KEYS,
  loadJson,
  saveJson,
  type RemindersState,
  type ResearchProject,
  type ResearchSimulationItem,
} from './data/research';
import {
  DEFAULT_SCENARIOS,
  runSimulation,
  type ScenarioConfig,
  type SimulationResult,
} from './data/simulationEngine';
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
  type ApiConfig,
  type ApiMoiResponse,
  type ApiResumeBassin,
  type EntreeRecue,
  type EtatTache,
  type JournalQueueItem,
  type Mesure,
  type OfflineFarmCache,
  type ResumeBassin,
} from './services/api';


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

function loadScenarios(): ScenarioConfig[] {
  try {
    const raw = localStorage.getItem(SCENARIOS_KEY);
    if (!raw) return DEFAULT_SCENARIOS;
    const parsed = JSON.parse(raw) as ScenarioConfig[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SCENARIOS;
  } catch {
    return DEFAULT_SCENARIOS;
  }
}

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

  const [section, setSection] = useState<DashboardSection>('resultats');
  const [toolsSubTab, setToolsSubTab] = useState<'rapides' | 'calculs' | 'routines'>('rapides');

  const [scenarios, setScenarios] = useState<ScenarioConfig[]>(() => loadScenarios());
  const [activeScenarioId, setActiveScenarioId] = useState<string>(() => loadScenarios()[0].id);
  const [draft, setDraft] = useState<ScenarioConfig>(() => loadScenarios()[0]);
  const [comparedIds, setComparedIds] = useState<string[]>(() =>
    loadScenarios().slice(0, 4).map((s) => s.id)
  );

  // Field tools state (routines, TSS history, measurements, NH3 checklist)
  const [fieldState, setFieldState] = useState<BftStorageState>(() => {
    const loaded = loadState();
    return loaded ?? INITIAL_STORAGE_STATE;
  });

  // Rappels & Chercheur state
  const [reminders, setReminders] = useState<RemindersState>(() =>
    loadJson(RESEARCH_STORAGE_KEYS.reminders, DEFAULT_REMINDERS)
  );
  const [researchProjects, setResearchProjects] = useState<ResearchProject[]>(() =>
    loadJson(RESEARCH_STORAGE_KEYS.projects, DEFAULT_RESEARCH_PROJECTS)
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    () => loadJson(RESEARCH_STORAGE_KEYS.projects, DEFAULT_RESEARCH_PROJECTS)[0]?.id ?? ''
  );
  const [researchSims, setResearchSims] = useState<ResearchSimulationItem[]>(() =>
    loadJson(RESEARCH_STORAGE_KEYS.simulations, DEFAULT_RESEARCH_SIMULATIONS)
  );

  // Account & offline queue state
  const [historyEvents, setHistoryEvents] = useState<HistoryEvent[]>(() =>
    loadJson(FIELD_STORAGE_KEYS.history, DEFAULT_HISTORY_EVENTS)
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadJson(FIELD_STORAGE_KEYS.notifications, DEFAULT_NOTIFICATIONS)
  );
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadJson(FIELD_STORAGE_KEYS.profile, DEFAULT_USER_PROFILE)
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
  const [pendingDeleteScenarioId, setPendingDeleteScenarioId] = useState<string | null>(null);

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
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerSync();
      }
    };

    window.addEventListener('online', triggerSync);
    window.addEventListener('focus', triggerSync);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('online', triggerSync);
      window.removeEventListener('focus', triggerSync);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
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

    const timer = window.setInterval(() => {
      if (authBlockedRef.current) return;
      if (Date.now() < retryAfterUntilRef.current) return;
      if (loadApiConfig().accessCode) {
        void syncWithServer({ silent: true });
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [apiConfig, isAuthBlocked, syncQueue, syncWithServer]);

  // Apply .dark and .sunlight classes cleanly to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark && !prefs.sunlightMode);
    document.documentElement.classList.toggle('sunlight', prefs.sunlightMode);
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark, prefs.sunlightMode]);

  useEffect(() => {
    try {
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify(scenarios));
    } catch {
      // ignore
    }
  }, [scenarios]);

  useEffect(() => {
    saveState(fieldState);
  }, [fieldState]);

  useEffect(() => {
    saveJson(RESEARCH_STORAGE_KEYS.reminders, reminders);
  }, [reminders]);

  useEffect(() => {
    saveJson(RESEARCH_STORAGE_KEYS.projects, researchProjects);
  }, [researchProjects]);

  useEffect(() => {
    saveJson(RESEARCH_STORAGE_KEYS.simulations, researchSims);
  }, [researchSims]);

  useEffect(() => {
    saveJson(FIELD_STORAGE_KEYS.history, historyEvents);
  }, [historyEvents]);

  useEffect(() => {
    saveJson(FIELD_STORAGE_KEYS.notifications, notifications);
  }, [notifications]);

  useEffect(() => {
    saveJson(FIELD_STORAGE_KEYS.profile, userProfile);
  }, [userProfile]);

  useEffect(() => {
    saveJson(FIELD_STORAGE_KEYS.prefs, prefs);
  }, [prefs]);

  useEffect(() => {
    saveJson(FIELD_STORAGE_KEYS.tanks, localOnlyTanks);
  }, [localOnlyTanks]);

  // Smoothly advance any newly launched researcher simulation to ready
  useEffect(() => {
    const hasPendingNew = researchSims.some((s) => s.status === 'running' && s.id !== 'rsim-1');
    if (!hasPendingNew) return;
    const timer = window.setInterval(() => {
      setResearchSims((prev) =>
        prev.map((s) => {
          if (s.status !== 'running' || s.id === 'rsim-1') return s;
          const nextPct = Math.min(100, s.progressPct + 18);
          if (nextPct >= 100) {
            return {
              ...s,
              status: 'ready',
              progressPct: 100,
              harvestKg: 1920,
              fcr: 1.28,
            };
          }
          return { ...s, progressPct: nextPct };
        })
      );
    }, 800);
    return () => window.clearInterval(timer);
  }, [researchSims]);

  const resultsById = useMemo(() => {
    const map: Record<string, SimulationResult> = {};
    for (const sc of scenarios) {
      map[sc.id] = runSimulation(sc);
    }
    return map;
  }, [scenarios]);

  const allResults = useMemo(
    () => scenarios.map((sc) => resultsById[sc.id]).filter(Boolean),
    [scenarios, resultsById]
  );

  const activeResult = resultsById[activeScenarioId] ?? allResults[0];

  const handleSelectScenario = (id: string) => {
    const found = scenarios.find((s) => s.id === id);
    if (!found) return;
    setActiveScenarioId(found.id);
    setDraft(found);
  };

  const handleRunSimulation = () => {
    const exists = scenarios.some((s) => s.id === draft.id);
    if (exists) {
      setScenarios((prev) => prev.map((s) => (s.id === draft.id ? { ...draft } : s)));
    } else {
      setScenarios((prev) => [draft, ...prev]);
      setComparedIds((prev) => (prev.length < 4 ? [...prev, draft.id] : prev));
    }
    setActiveScenarioId(draft.id);
    setSection('resultats');
    notify('success', MESSAGES.success.simulationComputed(draft.name || 'Scénario sans titre'));
  };

  const handleDuplicateScenario = () => {
    const copy: ScenarioConfig = {
      ...draft,
      id: `sc-${Date.now()}`,
      name: `${draft.name} (copie)`,
      createdAt: 'Copie',
    };
    setScenarios((prev) => [copy, ...prev]);
    setActiveScenarioId(copy.id);
    setDraft(copy);
    setComparedIds((prev) => (prev.length < 4 ? [...prev, copy.id] : prev));
    notify('success', MESSAGES.success.scenarioDuplicated(copy.name));
  };

  const handleCreateNewScenario = () => {
    const fresh: ScenarioConfig = {
      ...DEFAULT_SCENARIOS[0],
      id: `sc-${Date.now()}`,
      name: `Nouveau scénario ${scenarios.length + 1}`,
      createdAt: 'Brouillon',
    };
    setScenarios((prev) => [fresh, ...prev]);
    setActiveScenarioId(fresh.id);
    setDraft(fresh);
    notify('success', MESSAGES.success.scenarioCreated(fresh.name));
  };

  const handleDeleteScenario = (id: string) => {
    if (scenarios.length <= 1) {
      notify('vigilance', MESSAGES.errors.lastScenarioLocked);
      return;
    }
    setPendingDeleteScenarioId(id);
  };

  const confirmDeleteScenario = () => {
    if (!pendingDeleteScenarioId) return;
    const target = scenarios.find((s) => s.id === pendingDeleteScenarioId);
    const remaining = scenarios.filter((s) => s.id !== pendingDeleteScenarioId);
    if (remaining.length === 0) {
      setPendingDeleteScenarioId(null);
      notify('vigilance', MESSAGES.errors.lastScenarioLocked);
      return;
    }
    setScenarios(remaining);
    setComparedIds((prev) => prev.filter((cid) => cid !== pendingDeleteScenarioId));
    if (activeScenarioId === pendingDeleteScenarioId) {
      setActiveScenarioId(remaining[0].id);
      setDraft(remaining[0]);
    }
    setPendingDeleteScenarioId(null);
    notify('success', MESSAGES.success.scenarioDeleted(target?.name ?? 'Sélectionné'));
  };

  const handleToggleCompare = (id: string) => {
    setComparedIds((prev) => {
      if (prev.includes(id)) return prev.filter((cid) => cid !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleSaveTssRecord = (record: TssCalculationRecord) => {
    setFieldState((prev) => ({
      ...prev,
      tssHistory: [record, ...prev.tssHistory].slice(0, 20),
    }));
    notify('success', MESSAGES.success.tssSaved(Math.round(record.tssMgL).toLocaleString('fr-FR')));
  };

  const handleToggleTask = (taskId: string) => {
    if (!activeServerBassin) {
      notify('error', 'Sélectionnez un bassin du serveur pour saisir');
      return;
    }
    const jour = activeServerBassin.fiche?.mise_en_eau
      ? computeJourFromMiseEnEau(activeServerBassin.fiche.mise_en_eau, new Date())
      : activeServerBassin.jour ?? 0;
    const isDone = Boolean(taskStates[taskId]);
    const nextEtat: EtatTache = isDone ? 'defait' : 'fait';

    try {
      const updatedQueue = appendSyncQueueItem({
        type: 'tache',
        bassin: activeServerBassin.bassin,
        jour: jour ?? 0,
        farmId: apiConfig.farmId ?? null,
        baseUrl: apiConfig.accessCode ? normalizeBaseUrl(apiConfig.baseUrl) : null,
        corps: {
          tache: taskId,
          etat: nextEtat,
        },
      });
      setSyncQueue(updatedQueue);
      notify('info', 'Enregistré sur ce téléphone');
      if (apiConfig.accessCode) {
        void syncWithServer({ silent: true });
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error
          ? err.message
          : 'Saisie non enregistrée : mémoire du téléphone pleine.'
      );
    }
  };

  const handleAddMeasurement = (valeurs: Record<string, number>, remarque?: string) => {
    if (!activeServerBassin) {
      notify('error', 'Sélectionnez un bassin du serveur pour saisir');
      return;
    }
    const jour = activeServerBassin.fiche?.mise_en_eau
      ? computeJourFromMiseEnEau(activeServerBassin.fiche.mise_en_eau, new Date())
      : activeServerBassin.jour ?? 0;

    try {
      const updatedQueue = appendSyncQueueItem({
        type: 'mesure',
        bassin: activeServerBassin.bassin,
        jour: jour ?? 0,
        farmId: apiConfig.farmId ?? null,
        baseUrl: apiConfig.accessCode ? normalizeBaseUrl(apiConfig.baseUrl) : null,
        corps: {
          valeurs,
          ...(remarque ? { remarque } : {}),
        },
      });
      setSyncQueue(updatedQueue);

      const now = new Date();
      const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      setFieldState((prev) => ({
        ...prev,
        measurements: [
          {
            id: `m-${Date.now()}`,
            tank: activeServerBassin.nom,
            date: 'Aujourd’hui',
            time,
            tempC: valeurs.temp ?? 28,
            ph: valeurs.ph ?? 7.4,
            doMgL: valeurs.o2 ?? 6,
            tanMgL: valeurs.tan ?? 0.5,
            no2MgL: valeurs.no2 ?? 0.2,
            flocMlL: valeurs.imhoff ?? 20,
            notes: remarque || 'Mesure enregistrée.',
          },
          ...prev.measurements,
        ],
        ammoniaAlertResolved:
          typeof valeurs.tan === 'number' && valeurs.tan >= 1.5
            ? false
            : prev.ammoniaAlertResolved,
      }));

      notify('info', 'Enregistré sur ce téléphone');
      if (apiConfig.accessCode) {
        void syncWithServer({ silent: true });
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error
          ? err.message
          : 'Saisie non enregistrée : mémoire du téléphone pleine.'
      );
    }
  };

  const handleActionMessage = (messageId: number, statut: 'lu' | 'fait', reponse?: string) => {
    if (!activeServerBassin) {
      notify('error', 'Sélectionnez un bassin du serveur pour saisir');
      return;
    }
    const jour = activeServerBassin.fiche?.mise_en_eau
      ? computeJourFromMiseEnEau(activeServerBassin.fiche.mise_en_eau, new Date())
      : activeServerBassin.jour ?? 0;

    try {
      const updatedQueue = appendSyncQueueItem({
        type: 'message',
        bassin: activeServerBassin.bassin,
        jour: jour ?? 0,
        farmId: apiConfig.farmId ?? null,
        baseUrl: apiConfig.accessCode ? normalizeBaseUrl(apiConfig.baseUrl) : null,
        corps: {
          message: messageId,
          statut,
          ...(reponse ? { reponse } : {}),
        },
      });
      setSyncQueue(updatedQueue);
      notify('info', 'Enregistré sur ce téléphone');
      if (apiConfig.accessCode) {
        void syncWithServer({ silent: true });
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error
          ? err.message
          : 'Saisie non enregistrée : mémoire du téléphone pleine.'
      );
    }
  };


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

  const handleCreateResearchProject = (title: string, farmsCount: number) => {
    const newProj: ResearchProject = {
      id: `proj-${Date.now()}`,
      title,
      farmsCount,
      agreementsCount: Math.max(1, farmsCount - 1),
      tanksCount: farmsCount * 2,
      measurementsCount: farmsCount * 240,
      farms: [
        {
          id: `f-${Date.now()}-1`,
          farmLabel: 'Ferme 1 · bassin témoin',
          values: {
            o2: [6.5, 6.4, 6.2, 6.1, 6.2, 6.3, 6.1, 6.3],
            poids: [24, 62, 120, 190, 270, 350, 425, 495],
            tan: [0.32, 0.58, 1.02, 0.86, 0.68, 0.54, 0.46, 0.4],
            mes: [115, 185, 250, 305, 340, 372, 395, 410],
          },
        },
        {
          id: `f-${Date.now()}-2`,
          farmLabel: 'Ferme 2 · bassin essai',
          values: {
            o2: [6.7, 6.5, 6.3, 6.0, 6.2, 6.4, 6.3, 6.5],
            poids: [24, 66, 126, 198, 285, 368, 445, 520],
            tan: [0.30, 0.52, 0.88, 0.74, 0.60, 0.48, 0.42, 0.36],
            mes: [120, 195, 265, 325, 360, 392, 415, 430],
          },
        },
      ],
    };
    setResearchProjects((prev) => [newProj, ...prev]);
    setSelectedProjectId(newProj.id);
  };

  const handleLaunchResearchSim = (title: string) => {
    const now = new Date();
    const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    setResearchSims((prev) => [
      {
        id: `rsim-${Date.now()}`,
        title,
        timestamp: `aujourd’hui · ${time}`,
        status: 'running',
        progressPct: 18,
      },
      ...prev,
    ]);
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
    setSection('resultats');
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

      setHistoryEvents((prev) => {
        if (prev.some((e) => e.id === `created-${created.bassin}`)) return prev;
        return [
          {
            id: `created-${created.bassin}`,
            day: 'aujourd_hui',
            time: new Date().toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            title: `Nouveau bassin créé\u00A0: ${created.nom} (${
              created.fiche?.volume_m3 ?? '—'
            }\u00A0m³)`,
            author: userProfile.firstName,
            category: 'tache',
            tone: 'stable',
          },
          ...prev,
        ];
      });
    },
    [apiConfig.baseUrl, apiConfig.farmId, userProfile.firstName]
  );

  const handleSubmitEveningReport = (report: { morts?: number; observations?: string }) => {
    if (!activeServerBassin) {
      notify('error', 'Sélectionnez un bassin du serveur pour saisir');
      return;
    }
    const jour = activeServerBassin.fiche?.mise_en_eau
      ? computeJourFromMiseEnEau(activeServerBassin.fiche.mise_en_eau, new Date())
      : activeServerBassin.jour ?? 0;

    try {
      const updatedQueue = appendSyncQueueItem({
        type: 'bilan',
        bassin: activeServerBassin.bassin,
        jour: jour ?? 0,
        farmId: apiConfig.farmId ?? null,
        baseUrl: apiConfig.accessCode ? normalizeBaseUrl(apiConfig.baseUrl) : null,
        corps: {
          ...(report.morts !== undefined ? { morts: report.morts } : {}),
          ...(report.observations ? { observations: report.observations } : {}),
        },
      });
      setSyncQueue(updatedQueue);

      const now = new Date();
      const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      setHistoryEvents((prev) => [
        {
          id: `h-${Date.now()}`,
          day: 'aujourd_hui',
          time,
          title: `Bilan : ${report.morts !== undefined ? `${report.morts} mort${report.morts > 1 ? 's' : ''}` : 'Mortalité non signalée'}${report.observations ? ` (${report.observations})` : ''}`,
          author: userProfile.firstName,
          category: 'bilan',
          tone: 'primary',
        },
        ...prev,
      ]);

      notify('info', 'Enregistré sur ce téléphone');
      if (apiConfig.accessCode) {
        void syncWithServer({ silent: true });
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error
          ? err.message
          : 'Saisie non enregistrée : mémoire du téléphone pleine.'
      );
    }
  };


  const handleExportJson = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        profile: userProfile,
        preferences: prefs,
        tanks,
        localOnlyTanks,
        historyEvents,
        scenarios,
        reminders,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bftsim-donnees.json';
      a.click();
      URL.revokeObjectURL(url);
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
    setHistoryEvents(DEFAULT_HISTORY_EVENTS);
    setNotifications(DEFAULT_NOTIFICATIONS);
    setServerBassins([]);
    setTanks([]);
    setLocalOnlyTanks([]);
    setScenarios(DEFAULT_SCENARIOS);
    setFieldState(INITIAL_STORAGE_STATE);
    setApiConfig(DEFAULT_API_CONFIG);
    setSyncQueue([]);
    setQueueStorageWarning(null);
    setOnboardingStep(3);
    setShowOnboarding(true);
    notify('success', MESSAGES.success.accountDeleted);
  };

  const latestMeasurement = fieldState.measurements[0];
  const activeRemindersCount = reminders.items.filter((r) => r.enabled).length;
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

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

  if (showOnboarding) {
    return (
      <>
        <OnboardingFlow
          step={onboardingStep}
          onChangeStep={setOnboardingStep}
          onOpenTssCalculator={() => setTssModalOpen(true)}
          onOpenAmmoniaProtocol={() => setAmmoniaModalOpen(true)}
          onAuthenticate={handleAuthenticate}
        />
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
          onResolve={() => setFieldState((p) => ({ ...p, ammoniaAlertResolved: true }))}
          resolved={fieldState.ammoniaAlertResolved}
          latestTan={latestMeasurement?.tanMgL ?? 2.1}
          latestPh={latestMeasurement?.ph ?? 7.4}
          latestTemp={latestMeasurement?.tempC ?? 28.4}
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
        activeScenarioName={
          serverBassins.find((b) => b.bassin === fieldState.activeTank)?.nom ??
          activeResult.config.name
        }
        activeSystem={activeResult.config.system}
        comparedCount={comparedIds.length}
        activeRemindersCount={activeRemindersCount}
        unreadNotificationsCount={unreadNotificationsCount}
        isDark={isDark && !prefs.sunlightMode}
        onToggleTheme={() => {
          if (prefs.sunlightMode) {
            setPrefs((prev) => ({ ...prev, sunlightMode: false }));
          }
          setIsDark((d) => !d);
        }}
        onRunQuickSim={() => {
          if (section === 'scenarios') {
            handleRunSimulation();
          } else {
            setSection('scenarios');
          }
        }}
        onOpenOnboarding={() => {
          setOnboardingStep(0);
          setShowOnboarding(true);
        }}
      >
        {localOnlyTanks.length > 0 && (
          <section
            aria-label="Bassins locaux inconnus du serveur"
            className="mb-6 rounded-2xl border border-warn/40 bg-warn-soft/30 px-4 py-3 flex flex-col gap-2"
          >
            <span className="text-xs font-semibold text-ink">
              Bassins locaux conservés en lecture seule (saisie désactivée)
            </span>
            <div className="flex flex-wrap gap-2">
              {localOnlyTanks.map((lt) => (
                <div
                  key={lt.id}
                  className="rounded-xl border border-hairline bg-surface px-3 py-2 text-xs flex items-center gap-2"
                >
                  <span className="font-semibold text-ink">{lt.name}</span>
                  <span className="text-ink-soft">
                    · Bassin local, inconnu du serveur
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {section === 'resultats' && (
          <ResultsView
            result={activeResult}
            allResults={allResults}
            isDark={isDark && !prefs.sunlightMode}
            isCompared={comparedIds.includes(activeResult.config.id)}
            onSelectResult={handleSelectScenario}
            onToggleCompare={handleToggleCompare}
            onEditScenario={() => setSection('scenarios')}
            onOpenJournal={() => setSection('journal')}
            onOpenAmmoniaProtocol={() => setAmmoniaModalOpen(true)}
          />
        )}

        {section === 'scenarios' && (
          <ScenariosView
            scenarios={scenarios}
            activeScenarioId={activeScenarioId}
            draft={draft}
            comparedIds={comparedIds}
            resultsById={resultsById}
            onSelectScenario={handleSelectScenario}
            onUpdateDraft={setDraft}
            onRunSimulation={handleRunSimulation}
            onDuplicateScenario={handleDuplicateScenario}
            onCreateNewScenario={handleCreateNewScenario}
            onDeleteScenario={handleDeleteScenario}
            onToggleCompare={handleToggleCompare}
          />
        )}

        {section === 'comparaison' && (
          <CompareView
            allResults={allResults}
            comparedIds={comparedIds}
            isDark={isDark && !prefs.sunlightMode}
            onToggleCompare={handleToggleCompare}
            onInspectResult={(id) => {
              handleSelectScenario(id);
              setSection('resultats');
            }}
          />
        )}

        {section === 'journal' && (
          <JournalView
            result={activeResult}
            allResults={allResults}
            onSelectResult={handleSelectScenario}
            onOpenAmmoniaProtocol={() => setAmmoniaModalOpen(true)}
          />
        )}

        {section === 'outils' && (
          <div className="flex flex-col gap-6">
            <div
              role="tablist"
              aria-label="Sections Outils et Terrain"
              className="flex items-center gap-6 border-b border-hairline overflow-x-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={toolsSubTab === 'rapides'}
                onClick={() => setToolsSubTab('rapides')}
                className={`relative min-h-[42px] pb-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 -mb-px ${
                  toolsSubTab === 'rapides'
                    ? 'border-biofloc text-ink font-semibold'
                    : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                Outils rapides
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={toolsSubTab === 'calculs'}
                onClick={() => setToolsSubTab('calculs')}
                className={`relative min-h-[42px] pb-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 -mb-px ${
                  toolsSubTab === 'calculs'
                    ? 'border-biofloc text-ink font-semibold'
                    : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                Laboratoire
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={toolsSubTab === 'routines'}
                onClick={() => setToolsSubTab('routines')}
                className={`relative min-h-[42px] pb-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 -mb-px ${
                  toolsSubTab === 'routines'
                    ? 'border-biofloc text-ink font-semibold'
                    : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                Routines &amp; eau
              </button>
            </div>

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

            {toolsSubTab === 'routines' && (
              <RoutinesView
                activeTank={fieldState.activeTank}
                serverBassins={serverBassins}
                activeServerBassin={activeServerBassin}
                journee={currentJournee}
                taskStates={taskStates}
                onToggleTask={handleToggleTask}
                onAddMeasurement={handleAddMeasurement}
                onActionMessage={handleActionMessage}
                mesuresSchema={mesuresSchema}
                recentMeasurements={fieldState.measurements.map((m) => ({
                  date: m.date,
                  time: m.time,
                  valeurs: {
                    temp: m.tempC,
                    ph: m.ph,
                    o2: m.doMgL,
                    tan: m.tanMgL,
                    no2: m.no2MgL,
                    imhoff: m.flocMlL,
                  },
                  remarque: m.notes,
                }))}
                ammoniaAlertResolved={fieldState.ammoniaAlertResolved}
                onOpenAmmoniaProtocol={() => setAmmoniaModalOpen(true)}
                onSelectTank={(tId) => setFieldState((prev) => ({ ...prev, activeTank: tId }))}
              />
            )}
          </div>
        )}

        {section === 'nouveau_bassin' && (
          <NouveauBassinView
            apiConfig={apiConfig}
            onBack={() => setSection('resultats')}
            onCreatedBassin={handleBassinCreated}
            onOpenJournee={(bassinId) => {
              setFieldState((prev) => ({ ...prev, activeTank: bassinId }));
              setSection('journal');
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
            onBack={() => setSection('resultats')}
          />
        )}

        {section === 'carbone' && (
          <CarboneCalculatorView onBack={() => setSection('outils')} />
        )}

        {section === 'rappels' && (
          <RappelsView
            reminders={reminders}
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
            onBack={() => setSection('resultats')}
          />
        )}

        {section === 'projets' && (
          <ResearchProjectsView
            projects={researchProjects}
            onOpenProject={(projId) => {
              setSelectedProjectId(projId);
              setSection('donnees');
            }}
            onCreateProject={handleCreateResearchProject}
          />
        )}

        {section === 'donnees' && (
          <ResearchDataView
            projects={researchProjects}
            selectedProjectId={selectedProjectId}
            onSelectProject={setSelectedProjectId}
          />
        )}

        {section === 'simulations' && (
          <ResearchSimulationsView
            simulations={researchSims}
            onLaunchSimulation={handleLaunchResearchSim}
            onOpenStrategy={() => setSection('comparaison')}
          />
        )}

        {section === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            onBack={() => setSection('profil')}
            onOpenNotification={(notif) => {
              setNotifications((prev) =>
                prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
              );
              setSection(notif.targetSection);
            }}
            onOpenRappels={() => setSection('rappels')}
            onMarkAllRead={() => {
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
              notify('success', MESSAGES.success.notificationsRead);
            }}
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
        onResolve={() => {
          setFieldState((p) => ({ ...p, ammoniaAlertResolved: true }));
          notify('success', MESSAGES.success.ammoniaResolved);
        }}
        resolved={fieldState.ammoniaAlertResolved}
        latestTan={activeResult.peakTanMgL}
        latestPh={activeResult.config.targetPh}
        latestTemp={activeResult.config.tempC}
      />

      <ConfirmDialog
        open={pendingDeleteScenarioId !== null}
        title={MESSAGES.confirm.deleteScenarioTitle(
          scenarios.find((s) => s.id === pendingDeleteScenarioId)?.name ?? 'ce scénario'
        )}
        description={MESSAGES.confirm.deleteScenarioBody}
        confirmLabel="Supprimer définitivement"
        destructive
        onCancel={() => setPendingDeleteScenarioId(null)}
        onConfirm={confirmDeleteScenario}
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
