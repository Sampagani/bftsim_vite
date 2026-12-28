import { useState } from 'react';
import {
  Bell,
  ChevronRight,
  Download,
  Info,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Server,
  Share2,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { ASSETS } from '../../data/assets';
import type { AppPreferences } from '../../data/fieldPages';
import { MESSAGES } from '../../data/messages';
import {
  clearUnreadableQueueInfo,
  getJourneeStaleLabel,
  getSante,
  getUnreadableQueueInfo,
  isAllowedTaskId,
  isItemMatchingConnection,
  normalizeBaseUrl,
  parseQueueNumber,
  type ApiConfig,
  type JournalQueueItem,
} from '../../services/api';
import { ConfirmDialog } from '../ui/FeedbackBanner';
import { WavePageHeader } from '../WavePageHeader';

interface ReglagesViewProps {
  prefs: AppPreferences;
  onUpdatePrefs: (next: AppPreferences) => void;
  apiConfig: ApiConfig;
  pendingSyncCount: number;
  syncQueue: JournalQueueItem[];
  isSyncing: boolean;
  offlineDataDate?: string | null;
  journeeDate?: string | null;
  isAuthBlocked?: boolean;
  queueStorageWarning?: string | null;
  onConnectServer: (url: string, code: string) => Promise<void>;
  onDisconnectServer: () => void;
  onSyncNow: () => Promise<void>;
  onConfirmQueueFarm: (uuid: string) => void;
  onVerifyQueueItem: (uuid: string, nextCorps: Record<string, unknown>) => void;
  onDiscardQueueItem: (uuid: string) => void;
  onBack: () => void;
  onOpenRappels: () => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onExportJson: () => void;
}

function Toggle({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative before:absolute before:-inset-2 before:content-[''] w-12 h-7 rounded-full p-1 flex items-center transition-colors shrink-0 ${
        checked ? 'bg-biofloc justify-end' : 'bg-surface-high justify-start'
      }`}
    >
      <span className="w-5 h-5 rounded-full bg-surface shadow-sm block" />
    </button>
  );
}

function formatQueueCorpsSummary(item: JournalQueueItem): string {
  const c = item.corps ?? {};
  if (item.type === 'mesure') {
    const rawVals =
      c.valeurs && typeof c.valeurs === 'object' && !Array.isArray(c.valeurs)
        ? (c.valeurs as Record<string, unknown>)
        : c;
    const parts = Object.entries(rawVals)
      .filter(([k]) => k !== 'remarque')
      .map(([k, v]) => `${k === 'temp_c' ? 'temp' : k}\u00A0: ${String(v)}`);
    if (typeof c.remarque === 'string' && c.remarque.trim()) {
      parts.push(`remarque\u00A0: «\u00A0${c.remarque.trim()}\u00A0»`);
    }
    return parts.join(', ') || 'aucune valeur';
  }
  if (item.type === 'tache') {
    const t =
      typeof c.tache === 'string'
        ? c.tache
        : typeof c.tache_id === 'string'
        ? c.tache_id
        : '?';
    const e =
      typeof c.etat === 'string'
        ? c.etat
        : typeof c.fait === 'boolean'
        ? c.fait
          ? 'fait'
          : 'defait'
        : 'état absent';
    return `${t} (${e})`;
  }
  if (item.type === 'bilan') {
    const parts: string[] = [];
    if (c.morts !== undefined && c.morts !== null) {
      parts.push(`morts\u00A0: ${String(c.morts)}`);
    }
    if (typeof c.observations === 'string' && c.observations.trim()) {
      parts.push(c.observations.trim());
    }
    if (Array.isArray(c.comportements) && c.comportements.length > 0) {
      parts.push(`comportements\u00A0: ${c.comportements.join(', ')}`);
    }
    if (typeof c.couleur_eau === 'string' && c.couleur_eau.trim()) {
      parts.push(`eau\u00A0: ${c.couleur_eau}`);
    }
    return parts.join(' · ') || 'aucune valeur';
  }
  if (item.type === 'message') {
    const idPart = c.message !== undefined ? `#${String(c.message)}` : 'sans id';
    const statPart = typeof c.statut === 'string' ? c.statut : '';
    const repPart =
      typeof c.reponse === 'string' && c.reponse.trim()
        ? `«\u00A0${c.reponse.trim()}\u00A0»`
        : '';
    return [idPart, statPart, repPart].filter(Boolean).join(' · ') || 'message';
  }
  return '—';
}

function QueueItemReviewEditor({
  item,
  disabled = false,
  submitLabel = 'Valider',
  onSave,
}: {
  item: JournalQueueItem;
  disabled?: boolean;
  submitLabel?: string;
  onSave: (nextCorps: Record<string, unknown>) => void;
}) {
  const initialMesureEntries = (): Array<[string, string]> => {
    const rawVals =
      item.corps.valeurs &&
      typeof item.corps.valeurs === 'object' &&
      !Array.isArray(item.corps.valeurs)
        ? (item.corps.valeurs as Record<string, unknown>)
        : item.corps;
    return Object.entries(rawVals)
      .filter(([k]) => k !== 'remarque')
      .map(([k, v]) => [
        k === 'temp_c' ? 'temp' : k,
        typeof v === 'number'
          ? String(v).replace('.', ',')
          : v === null || v === undefined
          ? ''
          : String(v),
      ]);
  };

  const [mesureFields, setMesureFields] = useState<Array<[string, string]>>(
    () => (item.type === 'mesure' ? initialMesureEntries() : [])
  );
  const [remarque, setRemarque] = useState<string>(() =>
    typeof item.corps.remarque === 'string' ? item.corps.remarque : ''
  );
  const [mortsInput, setMortsInput] = useState<string>(() =>
    item.corps.morts !== undefined && item.corps.morts !== null
      ? String(item.corps.morts)
      : ''
  );
  const [observations, setObservations] = useState<string>(() =>
    typeof item.corps.observations === 'string' ? item.corps.observations : ''
  );
  const rawOrigTacheId =
    typeof item.corps.tache === 'string'
      ? item.corps.tache
      : typeof item.corps.tache_id === 'string'
      ? item.corps.tache_id
      : '';
  const [tacheId, setTacheId] = useState<string>(() =>
    rawOrigTacheId && isAllowedTaskId(rawOrigTacheId) ? rawOrigTacheId : ''
  );
  const [tacheEtat, setTacheEtat] = useState<string>(() =>
    typeof item.corps.etat === 'string'
      ? item.corps.etat
      : typeof item.corps.fait === 'boolean'
      ? item.corps.fait
        ? 'fait'
        : 'defait'
      : ''
  );
  const [editError, setEditError] = useState<string | null>(null);

  const handleSave = () => {
    if (disabled) return;
    setEditError(null);
    try {
      if (item.type === 'mesure') {
        const valeurs: Record<string, number> = {};
        for (const [key, raw] of mesureFields) {
          if (!raw.trim()) continue;
          const parsed = parseQueueNumber(raw);
          if (parsed === null) {
            setEditError(`La valeur «\u00A0${key}\u00A0» n’est pas un nombre valide.`);
            return;
          }
          valeurs[key] = parsed;
        }
        const cleanRem = remarque.trim();
        if (Object.keys(valeurs).length === 0 && !cleanRem) {
          setEditError('Ajoutez au moins une mesure ou une remarque, ou abandonnez la saisie.');
          return;
        }
        onSave({
          valeurs,
          ...(cleanRem ? { remarque: cleanRem } : {}),
        });
        return;
      }
      if (item.type === 'bilan') {
        let morts: number | undefined;
        if (mortsInput.trim() !== '') {
          const parsed = parseQueueNumber(mortsInput);
          if (parsed === null || !Number.isInteger(parsed) || parsed < 0) {
            setEditError('Le nombre de morts doit être un entier positif ou nul.');
            return;
          }
          morts = parsed;
        }
        const cleanObs = observations.trim().slice(0, 1000);
        if (morts === undefined && !cleanObs) {
          setEditError('Renseignez les morts ou une observation, ou abandonnez la saisie.');
          return;
        }
        onSave({
          ...(morts !== undefined ? { morts } : {}),
          ...(cleanObs ? { observations: cleanObs } : {}),
        });
        return;
      }
      if (item.type === 'tache') {
        if (!tacheId || !isAllowedTaskId(tacheId) || !tacheEtat) {
          setEditError('Choisissez une tâche du jour et son état, ou abandonnez cette saisie.');
          return;
        }
        onSave({ tache: tacheId, etat: tacheEtat });
      }
    } catch (err) {
      setEditError(
        err instanceof Error
          ? err.message
          : 'Saisie non enregistrée : mémoire du téléphone pleine.'
      );
    }
  };

  if (item.type === 'message') return null;

  return (
    <div className="rounded-lg bg-canvas border border-hairline p-2.5 flex flex-col gap-2">
      {item.type === 'mesure' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {mesureFields.map(([key, val], idx) => (
              <div key={key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[12px] text-ink-soft">
                  <span className="font-mono font-semibold">{key}</span>
                  {val !== '' && (
                    <button
                      type="button"
                      onClick={() =>
                        setMesureFields((prev) =>
                          prev.map((row, i) => (i === idx ? [row[0], ''] : row))
                        )
                      }
                      className="text-ink-faint hover:text-danger underline"
                    >
                      Vider
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  inputMode="decimal"
                  value={val}
                  placeholder="Vide"
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setMesureFields((prev) =>
                      prev.map((row, i) => (i === idx ? [row[0], nextVal] : row))
                    );
                  }}
                  className="min-h-[44px] rounded-lg border border-hairline bg-surface px-2.5 font-mono text-xs text-ink"
                />
              </div>
            ))}
          </div>
          <input
            type="text"
            value={remarque}
            onChange={(e) => setRemarque(e.target.value)}
            placeholder="Remarque (facultative)"
            className="min-h-[44px] rounded-lg border border-hairline bg-surface px-2.5 text-xs text-ink"
          />
        </>
      )}

      {item.type === 'bilan' && (
        <>
          <div className="flex items-center gap-2">
            <label className="text-[12px] font-medium text-ink-soft shrink-0">
              Morts :
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={mortsInput}
              placeholder="Vide"
              onChange={(e) => setMortsInput(e.target.value)}
              className="min-h-[44px] w-24 rounded-lg border border-hairline bg-surface px-2.5 font-mono text-xs text-ink"
            />
            {mortsInput !== '' && (
              <button
                type="button"
                onClick={() => setMortsInput('')}
                className="text-[12px] text-ink-faint hover:text-danger underline"
              >
                Vider
              </button>
            )}
          </div>
          <textarea
            rows={2}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            placeholder="Observations (facultatives)"
            className="rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink"
          />
        </>
      )}

      {item.type === 'tache' && (
        <div className="flex flex-col gap-2">
          {rawOrigTacheId && !isAllowedTaskId(rawOrigTacheId) && (
            <p className="text-[12px] text-warn leading-snug">
              Ancienne tâche «{'\u00A0'}
              <span className="font-mono">{rawOrigTacheId}</span>
              {'\u00A0'}» non reconnue : choisissez une vraie tâche du jour ci-dessous ou cliquez sur «{'\u00A0'}Abandonner{'\u00A0'}».
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={tacheId}
              onChange={(e) => setTacheId(e.target.value)}
              className="min-h-[44px] flex-1 min-w-[160px] rounded-lg border border-hairline bg-surface px-2 text-xs text-ink"
            >
              <option value="">Choisir une tâche du jour…</option>
              {rawOrigTacheId &&
                isAllowedTaskId(rawOrigTacheId) &&
                ![
                  'mesures-matin',
                  'pesee',
                  'releve-soir',
                  'repas-08:00',
                  'repas-12:30',
                  'repas-17:00',
                  'apport-carbone_kg',
                  'apport-bicarbonate_kg',
                  'apport-sel_kg',
                  'apport-phosphore_g',
                  'apport-probiotique',
                ].includes(rawOrigTacheId) && (
                  <option value={rawOrigTacheId}>{rawOrigTacheId}</option>
                )}
              <option value="mesures-matin">Mesures du matin (mesures-matin)</option>
              <option value="pesee">Pesée (pesee)</option>
              <option value="releve-soir">Relevé du soir (releve-soir)</option>
              <option value="repas-08:00">Repas 08:00 (repas-08:00)</option>
              <option value="repas-12:30">Repas 12:30 (repas-12:30)</option>
              <option value="repas-17:00">Repas 17:00 (repas-17:00)</option>
              <option value="apport-carbone_kg">Apport carbone (apport-carbone_kg)</option>
              <option value="apport-bicarbonate_kg">Apport bicarbonate (apport-bicarbonate_kg)</option>
              <option value="apport-sel_kg">Apport sel (apport-sel_kg)</option>
              <option value="apport-phosphore_g">Apport phosphore (apport-phosphore_g)</option>
              <option value="apport-probiotique">Apport probiotique (apport-probiotique)</option>
            </select>
            <select
              value={tacheEtat}
              onChange={(e) => setTacheEtat(e.target.value)}
              className="min-h-[44px] rounded-lg border border-hairline bg-surface px-2 text-xs text-ink"
            >
              <option value="">État à choisir…</option>
              <option value="fait">fait</option>
              <option value="defait">défait</option>
              <option value="plus_tard">plus tard</option>
              <option value="annule">annulé</option>
            </select>
          </div>
        </div>
      )}

      {editError && <p className="text-[12px] text-danger">{editError}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={handleSave}
          className="min-h-[44px] rounded-full bg-biofloc disabled:opacity-45 disabled:cursor-not-allowed text-white px-3.5 py-1 text-xs font-semibold"
        >
          {submitLabel}
        </button>
        {disabled && (
          <span className="text-[12px] text-ink-soft">
            Rattachez d’abord à cette ferme pour activer «{'\u00A0'}{submitLabel}{'\u00A0'}».
          </span>
        )}
      </div>
    </div>
  );
}

export function ReglagesView({
  prefs,
  onUpdatePrefs,
  apiConfig,
  pendingSyncCount,
  syncQueue,
  isSyncing,
  offlineDataDate = null,
  journeeDate = null,
  isAuthBlocked = false,
  queueStorageWarning = null,
  onConnectServer,
  onDisconnectServer,
  onSyncNow,
  onConfirmQueueFarm,
  onVerifyQueueItem,
  onDiscardQueueItem,
  onBack,
  onOpenRappels,
  onLogout,
  onDeleteAccount,
  onExportJson,
}: ReglagesViewProps) {
  const [modal, setModal] = useState<'share' | 'about' | 'server' | 'delete' | null>(null);
  const [pendingDiscardUuid, setPendingDiscardUuid] = useState<string | null>(null);
  const [pendingAttachUuid, setPendingAttachUuid] = useState<string | null>(null);
  const [pendingServerSwitch, setPendingServerSwitch] = useState<
    | { kind: 'disconnect' }
    | { kind: 'connect'; url: string; code: string }
    | null
  >(null);
  const [serverUrl, setServerUrl] = useState(apiConfig.baseUrl);
  const [accessCode, setAccessCode] = useState(apiConfig.accessCode);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverOkMsg, setServerOkMsg] = useState<string | null>(null);
  const [testingServer, setTestingServer] = useState(false);
  const [connectingServer, setConnectingServer] = useState(false);

  const [, setUnreadableRefreshTick] = useState(0);
  const unreadableInfo = getUnreadableQueueInfo();
  const hasUnreadableQueueData =
    unreadableInfo.rawStrings.length > 0 || unreadableInfo.entries.length > 0;
  const isConnected = Boolean(apiConfig.accessCode);
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const currentNormalizedUrl = normalizeBaseUrl(apiConfig.baseUrl);
  const attentionItems = syncQueue.filter(
    (item) =>
      Boolean(item.refus) ||
      Boolean(item.aVerifier) ||
      Boolean(item.erreurMigration) ||
      item.farmId === undefined ||
      item.farmId === null ||
      typeof item.baseUrl !== 'string' ||
      Boolean(item.attenteConfirmationFerme) ||
      (isConnected && !isItemMatchingConnection(item, apiConfig))
  );

  const openServerModal = () => {
    setServerUrl(apiConfig.baseUrl);
    setAccessCode(apiConfig.accessCode);
    setServerError(null);
    setServerOkMsg(null);
    setModal('server');
  };

  const handleTestHealth = async () => {
    setServerError(null);
    setServerOkMsg(null);
    setTestingServer(true);
    try {
      const normalized = normalizeBaseUrl(serverUrl);
      const sante = await getSante(normalized);
      setServerUrl(normalized);
      setServerOkMsg(
        `Serveur joignable (${normalized || 'même origine'}) · API v${sante.api}, état «\u00A0${sante.etat}\u00A0».`
      );
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Serveur injoignable. Vérifiez l’adresse et BFTSIM_CORS.'
      );
    } finally {
      setTestingServer(false);
    }
  };

  const executeConnectServer = async (targetUrl: string, targetCode: string) => {
    setServerError(null);
    setServerOkMsg(null);
    setConnectingServer(true);
    try {
      await onConnectServer(targetUrl, targetCode);
      setModal(null);
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Connexion impossible. Vérifiez l’adresse et le code.'
      );
    } finally {
      setConnectingServer(false);
    }
  };

  const handleSubmitServer = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = accessCode.trim();
    if (!cleanedCode) {
      setServerError('Saisissez votre code d’accès ferme pour établir la liaison.');
      return;
    }
    const targetNormalized = normalizeBaseUrl(serverUrl);
    const isSwitchingFarmOrUrl =
      isConnected &&
      (targetNormalized !== currentNormalizedUrl || cleanedCode !== apiConfig.accessCode);
    if (isSwitchingFarmOrUrl && syncQueue.length > 0) {
      setPendingServerSwitch({ kind: 'connect', url: serverUrl, code: cleanedCode });
      return;
    }
    await executeConnectServer(serverUrl, cleanedCode);
  };

  const formattedJourneeSaved = offlineDataDate
    ? new Date(offlineDataDate).toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;
  const staleJourneeLabel = getJourneeStaleLabel(journeeDate);

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-5 animate-stage-enter">
      <WavePageHeader
        title="Réglages"
        imageSrc={ASSETS.controlSystem}
        onBack={onBack}
      />

      {/* Serveur & synchronisation */}
      <section className="flex flex-col gap-1.5">
        <span className="px-1 text-xs font-medium text-ink-soft">
          Serveur &amp; synchronisation
        </span>
        <div className="galet-md bg-surface surface-elevated divide-y divide-hairline overflow-hidden">
          <button
            type="button"
            onClick={openServerModal}
            className="min-h-[60px] w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-muted transition-colors text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  isConnected ? 'bg-biofloc-soft text-biofloc' : 'bg-surface-muted text-ink-soft'
                }`}
              >
                <Server className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-[15px] text-ink truncate">
                    {isConnected
                      ? apiConfig.farmName || 'Ferme connectée'
                      : 'Serveur FastAPI non configuré'}
                  </span>
                  <span
                    className={`text-[12px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                      isConnected
                        ? 'bg-biofloc-soft text-biofloc'
                        : 'bg-surface-muted text-ink-soft'
                    }`}
                  >
                    {isConnected ? 'Relié' : 'Hors-ligne'}
                  </span>
                </div>
                <p className="text-xs text-ink-soft truncate mt-0.5">
                  {isConnected
                    ? `${apiConfig.baseUrl || 'Même origine (/api)'}${
                        formattedJourneeSaved ? ` · données du ${formattedJourneeSaved}` : ''
                      }`
                    : 'Saisir un code ferme pour synchroniser vos bassins et relevés'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-ink-faint shrink-0" />
          </button>

          {isConnected && (
            <div className="min-h-[54px] px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-ink">
                  {pendingSyncCount > 0
                    ? `${pendingSyncCount}\u00A0${
                        pendingSyncCount > 1 ? 'entrées en attente' : 'entrée en attente'
                      }`
                    : 'Journal synchronisé'}
                </span>
                <span className="text-xs text-ink-soft">
                  {formattedJourneeSaved
                    ? `Données du ${formattedJourneeSaved}`
                    : 'Aucune journée lue pour le moment'}
                </span>
                {staleJourneeLabel && (
                  <span className="text-xs font-medium text-warn">
                    {staleJourneeLabel}
                  </span>
                )}
                {isAuthBlocked && (
                  <span className="text-xs font-medium text-danger">
                    Code refusé : envoi automatique arrêté jusqu’à nouvelle connexion ou «{'\u00A0'}Envoyer maintenant{'\u00A0'}».
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void onSyncNow()}
                className="min-h-[44px] rounded-full bg-biofloc-soft text-biofloc hover:bg-biofloc hover:text-white disabled:opacity-60 px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSyncing ? 'Envoi…' : 'Envoyer maintenant'}</span>
              </button>
            </div>
          )}

          {queueStorageWarning && (
            <div className="px-4 py-3 flex flex-col gap-1 bg-danger-soft/40">
              <span className="text-xs font-semibold text-danger">
                Mémoire du téléphone pleine
              </span>
              <p className="text-xs text-ink-soft leading-snug">
                {queueStorageWarning}
              </p>
            </div>
          )}

          {hasUnreadableQueueData && (
            <div className="px-4 py-3 flex flex-col gap-2 bg-danger-soft/40">
              <span className="text-xs font-semibold text-danger">
                Données illisibles conservées hors ligne
              </span>
              <p className="text-xs text-ink-soft leading-snug">
                {unreadableInfo.entries.length > 0 &&
                  `${unreadableInfo.entries.length} entrée(s) abîmée(s)`}
                {unreadableInfo.entries.length > 0 &&
                  unreadableInfo.rawStrings.length > 0 &&
                  ' et '}
                {unreadableInfo.rawStrings.length > 0 &&
                  `${unreadableInfo.rawStrings.length} contenu(x) JSON brut(s)`}
                {' '}n’ont pas pu être lus et ont été sauvegardés dans{' '}
                <span className="font-mono text-ink">bftsim_sync_queue_v1_illisible</span>.
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    clearUnreadableQueueInfo();
                    setUnreadableRefreshTick((n) => n + 1);
                  }}
                  className="min-h-[44px] rounded-full bg-surface text-ink border border-hairline px-3 py-1 text-xs font-semibold hover:bg-surface-muted transition-colors"
                >
                  Effacer cet avertissement
                </button>
              </div>
            </div>
          )}

          {attentionItems.length > 0 && (
            <div className="px-4 py-3 flex flex-col gap-2.5 bg-urgence-soft/30">
              <span className="text-xs font-semibold text-urgence">
                Saisies en attente d’action ({attentionItems.length})
              </span>
              {attentionItems.map((item) => {
                const hasFarmId =
                  typeof item.farmId === 'number' && Number.isInteger(item.farmId);
                const hasBaseUrl = typeof item.baseUrl === 'string';
                const matchesServerAndFarm =
                  hasFarmId &&
                  apiConfig.farmId !== null &&
                  item.farmId === apiConfig.farmId &&
                  hasBaseUrl &&
                  normalizeBaseUrl(item.baseUrl as string) === currentNormalizedUrl;
                const needsFarmConfirm =
                  !matchesServerAndFarm || Boolean(item.attenteConfirmationFerme);
                const originAddrLabel =
                  typeof item.baseUrl === 'string' && item.baseUrl.trim()
                    ? item.baseUrl
                    : typeof item.baseUrl === 'string'
                    ? 'même origine (/api)'
                    : 'aucune adresse enregistrée';

                return (
                  <div
                    key={item.uuid}
                    className="rounded-xl bg-surface border border-hairline p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-ink">
                        {item.type} · {item.bassin}
                        {typeof item.jour === 'number' ? ` · J${item.jour}` : ''}
                      </span>
                      <span className="font-mono text-[12px] text-ink-faint">
                        {new Date(item.createdAt).toLocaleString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    {(!hasBaseUrl || !matchesServerAndFarm) && (
                      <p className="text-[12px] text-ink-soft leading-snug">
                        Serveur d’origine :{' '}
                        <span className="font-mono text-ink">{originAddrLabel}</span>
                        {hasFarmId ? ` (ferme #${item.farmId})` : ''}
                      </p>
                    )}

                    <p className="text-xs text-ink leading-snug">
                      Valeurs :{' '}
                      <span className="font-mono">{formatQueueCorpsSummary(item)}</span>
                    </p>

                    {item.refus && (
                      <p className="text-xs text-danger leading-snug">
                        Refus serveur : {item.refus}
                      </p>
                    )}

                    {item.erreurMigration && !item.refus && (
                      <p className="text-xs text-warn leading-snug">
                        {item.erreurMigration}
                      </p>
                    )}

                    {/* 1. Demander d'abord le rattachement à la ferme et au serveur actuels */}
                    {needsFarmConfirm && (
                      <div className="rounded-lg bg-surface-muted/60 border border-hairline p-2.5 flex flex-col gap-2">
                        <p className="text-xs text-ink leading-snug">
                          {hasBaseUrl &&
                          normalizeBaseUrl(item.baseUrl as string) !== currentNormalizedUrl
                            ? `Cette saisie vient d’un autre serveur (${originAddrLabel}). Confirmez son rattachement à «\u00A0${
                                apiConfig.farmName || 'la ferme connectée'
                              }\u00A0» (${currentNormalizedUrl || 'même origine'}) ou abandonnez-la.`
                            : `Confirmez le rattachement de cette saisie à «\u00A0${
                                apiConfig.farmName || 'la ferme connectée'
                              }\u00A0» avant toute validation ou envoi.`}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {isConnected && apiConfig.farmId !== null && (
                            <button
                              type="button"
                              onClick={() => setPendingAttachUuid(item.uuid)}
                              className="min-h-[44px] rounded-full bg-biofloc text-white px-3.5 py-1 text-xs font-semibold"
                            >
                              Rattacher à cette ferme
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPendingDiscardUuid(item.uuid)}
                            className="min-h-[44px] rounded-full bg-surface border border-hairline hover:bg-danger-soft hover:text-danger text-ink px-3.5 py-1 text-xs font-semibold transition-colors"
                          >
                            Abandonner
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 2. Ensuite seulement, vérification / correction des valeurs (Valider désactivé tant que non rattachée) */}
                    {(item.aVerifier || item.refus) && (
                      <QueueItemReviewEditor
                        item={item}
                        disabled={needsFarmConfirm}
                        submitLabel={item.refus ? 'Corriger' : 'Valider'}
                        onSave={(nextCorps) => onVerifyQueueItem(item.uuid, nextCorps)}
                      />
                    )}

                    {!needsFarmConfirm && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setPendingDiscardUuid(item.uuid)}
                          className="min-h-[44px] rounded-full bg-surface-muted hover:bg-danger-soft hover:text-danger text-ink px-3.5 py-1 text-xs font-semibold transition-colors"
                        >
                          Abandonner
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Rappels */}
      <section className="flex flex-col gap-1.5">
        <span className="px-1 text-xs font-medium text-ink-soft">Rappels</span>
        <button
          type="button"
          onClick={onOpenRappels}
          className="min-h-[56px] w-full galet-md bg-surface surface-elevated hover:bg-surface-muted px-4 py-3 flex items-center justify-between transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </span>
            <span className="font-semibold text-[15px] text-ink">
              Rappels et notifications
            </span>
          </div>
          <ChevronRight className="w-5 h-5 text-ink-faint shrink-0" />
        </button>
      </section>

      {/* Recherche */}
      <section className="flex flex-col gap-1.5">
        <span className="px-1 text-xs font-medium text-ink-soft">Recherche</span>
        <button
          type="button"
          onClick={() => setModal('share')}
          className="min-h-[56px] w-full galet-md bg-surface surface-elevated hover:bg-surface-muted px-4 py-3 flex items-center justify-between transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </span>
            <span className="font-semibold text-[15px] text-ink">
              Partage avec la recherche
            </span>
          </div>
          <ChevronRight className="w-5 h-5 text-ink-faint shrink-0" />
        </button>
      </section>

      {/* Affichage */}
      <section className="flex flex-col gap-1.5">
        <span className="px-1 text-xs font-medium text-ink-soft">Affichage</span>
        <div className="galet-md bg-surface surface-elevated divide-y divide-hairline overflow-hidden">
          <button
            type="button"
            role="switch"
            aria-checked={prefs.sunlightMode}
            onClick={() =>
              onUpdatePrefs({ ...prefs, sunlightMode: !prefs.sunlightMode })
            }
            className="min-h-[56px] w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-muted transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center shrink-0">
                <Sun className="w-4 h-4" />
              </span>
              <span className="font-semibold text-[15px] text-ink">
                Mode plein soleil
              </span>
            </div>
            <span
              aria-hidden="true"
              className={`relative before:absolute before:-inset-2 before:content-[''] w-12 h-7 rounded-full p-1 flex items-center transition-colors shrink-0 ${
                prefs.sunlightMode ? 'bg-biofloc justify-end' : 'bg-surface-high justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-surface shadow-sm block" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setModal('about')}
            className="min-h-[56px] w-full px-4 py-3 flex items-center justify-between hover:bg-surface-muted transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center shrink-0">
                <Info className="w-4 h-4" />
              </span>
              <span className="font-semibold text-[15px] text-ink">
                À propos, mes données
              </span>
            </div>
            <ChevronRight className="w-5 h-5 text-ink-faint shrink-0" />
          </button>
        </div>
      </section>

      {/* Compte */}
      <section className="flex flex-col gap-1.5">
        <span className="px-1 text-xs font-medium text-ink-soft">Compte</span>
        <div className="galet-md bg-surface surface-elevated divide-y divide-hairline overflow-hidden">
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[56px] w-full px-4 py-3 flex items-center justify-between hover:bg-surface-muted transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center shrink-0">
                <LogOut className="w-4 h-4" />
              </span>
              <span className="font-semibold text-[15px] text-ink">Se déconnecter</span>
            </div>
            <ChevronRight className="w-5 h-5 text-ink-faint shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setModal('delete')}
            className="min-h-[56px] w-full px-4 py-3 flex items-center gap-3 hover:bg-danger-soft/50 transition-colors text-left"
          >
            <span className="w-9 h-9 rounded-full bg-danger text-white flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </span>
            <span className="font-semibold text-[15px] text-danger">
              Supprimer mon compte
            </span>
          </button>
        </div>
      </section>

      {/* Modals */}
      {modal && modal !== 'delete' && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2B2E]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md galet-lg bg-surface text-ink border border-hairline p-6 flex flex-col gap-5 animate-stage-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-headline font-semibold text-xl text-ink">
                {modal === 'share' && 'Partage avec la recherche'}
                {modal === 'about' && 'À propos, mes données'}
                {modal === 'server' && 'Connexion au serveur API'}
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Fermer"
                className="w-11 h-11 rounded-full bg-canvas flex items-center justify-center hover:bg-surface-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modal === 'share' && (
              <div className="flex flex-col divide-y divide-hairline">
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Partage anonymisé actif</p>
                    <p className="text-xs text-ink-soft">Contribuer aux projets validés</p>
                  </div>
                  <Toggle
                    checked={prefs.shareWithResearch}
                    label="Partage anonymisé actif"
                    onToggle={() =>
                      onUpdatePrefs({
                        ...prefs,
                        shareWithResearch: !prefs.shareWithResearch,
                      })
                    }
                  />
                </div>
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">Paramètres d’eau (O₂, pH, TAN)</p>
                  </div>
                  <Toggle
                    checked={prefs.shareWaterData}
                    label="Partager paramètres d'eau"
                    onToggle={() =>
                      onUpdatePrefs({ ...prefs, shareWaterData: !prefs.shareWaterData })
                    }
                  />
                </div>
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">Croissance et rations</p>
                  </div>
                  <Toggle
                    checked={prefs.shareGrowthData}
                    label="Partager croissance et rations"
                    onToggle={() =>
                      onUpdatePrefs({ ...prefs, shareGrowthData: !prefs.shareGrowthData })
                    }
                  />
                </div>
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">Photos des bassins</p>
                  </div>
                  <Toggle
                    checked={prefs.sharePhotos}
                    label="Partager photos"
                    onToggle={() =>
                      onUpdatePrefs({ ...prefs, sharePhotos: !prefs.sharePhotos })
                    }
                  />
                </div>
              </div>
            )}

            {modal === 'about' && (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-ink-soft leading-relaxed">
                  Toutes vos données de bassins, mesures, bilans du soir, rappels et scénarios
                  sont conservées localement dans votre navigateur pour fonctionner sans réseau.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onExportJson();
                    setModal(null);
                  }}
                  className="min-h-[46px] w-full rounded-full bg-ink text-canvas hover:opacity-90 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity"
                >
                  <Download className="w-4 h-4" />
                  <span>Exporter mes données (JSON)</span>
                </button>
              </div>
            )}

            {modal === 'server' && (
              <form onSubmit={handleSubmitServer} className="flex flex-col gap-4">
                <p className="text-xs text-ink-soft leading-relaxed">
                  Reliez l’application à votre serveur FastAPI (<span className="font-mono">bftsim3.api</span>).
                  Si le serveur tourne à part, renseignez son adresse et autorisez{' '}
                  <span className="font-mono break-all text-ink">{currentOrigin || 'cette origine'}</span>{' '}
                  dans <span className="font-mono">BFTSIM_CORS</span>.
                </p>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="settings-server-url" className="text-xs font-semibold text-ink">
                    Adresse du serveur (ex. http://localhost:8000)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="settings-server-url"
                      type="text"
                      inputMode="url"
                      autoCapitalize="none"
                      autoCorrect="off"
                      value={serverUrl}
                      onChange={(e) => setServerUrl(e.target.value)}
                      placeholder="http://localhost:8000"
                      className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-hairline bg-canvas px-3.5 font-mono text-xs text-ink focus:border-biofloc focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={testingServer || connectingServer}
                      onClick={() => void handleTestHealth()}
                      className="min-h-[44px] rounded-xl bg-surface-muted hover:bg-surface-high text-ink px-3.5 text-xs font-semibold shrink-0 transition-colors"
                    >
                      {testingServer ? 'Test…' : 'Tester'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="settings-farm-code" className="text-xs font-semibold text-ink inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-biofloc" aria-hidden="true" />
                    <span>Code d’accès ferme</span>
                  </label>
                  <input
                    id="settings-farm-code"
                    type="password"
                    autoComplete="off"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Ex. FERME-B1-..."
                    className="min-h-[44px] w-full rounded-xl border border-hairline bg-canvas px-3.5 font-mono text-sm text-ink focus:border-biofloc focus:outline-none"
                  />
                </div>

                {serverOkMsg && (
                  <p role="status" className="text-xs font-medium text-biofloc leading-snug">
                    ● {serverOkMsg}
                  </p>
                )}

                {serverError && (
                  <p role="alert" className="text-xs font-medium text-danger leading-snug">
                    ■ {serverError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={connectingServer}
                    className="flex-1 min-h-[44px] rounded-full bg-biofloc hover:opacity-95 disabled:opacity-60 text-white px-5 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity"
                  >
                    {connectingServer ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Server className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>Relier &amp; enregistrer</span>
                  </button>

                  {isConnected && (
                    <button
                      type="button"
                      onClick={() => {
                        if (syncQueue.length > 0) {
                          setPendingServerSwitch({ kind: 'disconnect' });
                          return;
                        }
                        onDisconnectServer();
                        setModal(null);
                      }}
                      className="min-h-[44px] rounded-full bg-surface-muted hover:bg-danger-soft hover:text-danger text-ink px-4 text-sm font-semibold transition-colors"
                    >
                      Déconnecter
                    </button>
                  )}
                </div>
              </form>
            )}

          </div>
        </div>
      )}

      <ConfirmDialog
        open={modal === 'delete'}
        title={MESSAGES.confirm.deleteAccountTitle}
        description={
          syncQueue.length > 0
            ? MESSAGES.confirm.deleteAccountWithQueueBody(syncQueue.length)
            : MESSAGES.confirm.deleteAccountBody
        }
        confirmLabel={
          syncQueue.length > 0
            ? `Tout effacer (${syncQueue.length} en attente)`
            : 'Effacer du téléphone'
        }
        destructive
        secondaryActionLabel="Exporter mes données (JSON) d’abord"
        onSecondaryAction={onExportJson}
        onCancel={() => setModal(null)}
        onConfirm={() => {
          setModal(null);
          onDeleteAccount();
        }}
      />

      <ConfirmDialog
        open={pendingAttachUuid !== null}
        title={`Rattacher cette saisie à «\u00A0${apiConfig.farmName || 'cette ferme'}\u00A0»\u00A0?`}
        description="Confirmez uniquement si cette saisie a bien été faite sur la ferme et l’adresse actuellement connectées. Elle ne partira pas tant que ses valeurs n’auront pas été validées si nécessaire."
        confirmLabel="Confirmer et rattacher"
        onCancel={() => setPendingAttachUuid(null)}
        onConfirm={() => {
          if (pendingAttachUuid) {
            onConfirmQueueFarm(pendingAttachUuid);
          }
          setPendingAttachUuid(null);
        }}
      />

      <ConfirmDialog
        open={pendingDiscardUuid !== null}
        title={'Abandonner cette saisie en attente\u00A0?'}
        description="La saisie sera définitivement retirée de la file locale et ne sera pas envoyée au serveur."
        confirmLabel="Abandonner la saisie"
        destructive
        onCancel={() => setPendingDiscardUuid(null)}
        onConfirm={() => {
          if (pendingDiscardUuid) {
            onDiscardQueueItem(pendingDiscardUuid);
          }
          setPendingDiscardUuid(null);
        }}
      />

      <ConfirmDialog
        open={pendingServerSwitch !== null}
        title={
          pendingServerSwitch?.kind === 'disconnect'
            ? 'Déconnecter alors que la file n’est pas vide\u00A0?'
            : 'Changer de ferme ou de serveur\u00A0?'
        }
        description={`La file contient ${syncQueue.length} saisie(s) en attente. Elles restent enregistrées localement et ne partiront jamais vers une autre ferme.`}
        confirmLabel={
          pendingServerSwitch?.kind === 'disconnect'
            ? 'Déconnecter quand même'
            : 'Changer de serveur'
        }
        onCancel={() => setPendingServerSwitch(null)}
        onConfirm={() => {
          const action = pendingServerSwitch;
          setPendingServerSwitch(null);
          if (!action) return;
          if (action.kind === 'disconnect') {
            onDisconnectServer();
            setModal(null);
          } else {
            void executeConnectServer(action.url, action.code);
          }
        }}
      />
    </div>
  );
}
