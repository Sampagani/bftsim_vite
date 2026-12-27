import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Droplet,
  FlaskConical,
  MessageSquare,
  Moon,
  RefreshCw,
} from 'lucide-react';
import { ASSETS } from '../../data/assets';
import type { EntreeRecue, JournalQueueItem, ResumeBassin, TypeEntree } from '../../services/api';
import { DEFAULT_MESURES, getHistoriqueBassin, loadSyncQueue, titreTache } from '../../services/api';
import { WavePageHeader } from '../WavePageHeader';

interface HistoriqueViewProps {
  tankName: string;
  serverBassinId?: string;
  serverBassins?: ResumeBassin[];
  onSelectTank?: (bassinId: string) => void;
  onBack: () => void;
}

const TYPE_FILTERS: { key: 'tout' | TypeEntree; label: string }[] = [
  { key: 'tout', label: 'Tout' },
  { key: 'mesure', label: 'Mesures' },
  { key: 'tache', label: 'Tâches' },
  { key: 'bilan', label: 'Bilans' },
  { key: 'message', label: 'Messages' },
];

interface UnifiedJournalItem {
  id: string;
  source: 'serveur' | 'local';
  type: TypeEntree;
  bassin: string;
  jour?: number;
  timeLabel: string;
  corps: Record<string, unknown>;
  author: string;
  refus?: string;
}

export function HistoriqueView({
  tankName,
  serverBassinId,
  serverBassins = [],
  onSelectTank,
  onBack,
}: HistoriqueViewProps) {
  const [selectedType, setSelectedType] = useState<'tout' | TypeEntree>('tout');
  const [serverEntries, setServerEntries] = useState<EntreeRecue[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchJournal = async () => {
    if (!serverBassinId) {
      setServerEntries([]);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const res = await getHistoriqueBassin(serverBassinId);
      setServerEntries(Array.isArray(res) ? res : []);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Impossible de charger l’historique du serveur.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchJournal();
  }, [serverBassinId]);

  const localQueueItems = useMemo<JournalQueueItem[]>(() => {
    if (!serverBassinId) return [];
    return loadSyncQueue().filter((item) => item.bassin === serverBassinId);
  }, [serverBassinId]);

  const unifiedList = useMemo<UnifiedJournalItem[]>(() => {
    const list: UnifiedJournalItem[] = [];

    // 1. Entrées en attente dans la file locale
    for (const q of localQueueItems) {
      list.push({
        id: `local-${q.uuid}`,
        source: 'local',
        type: q.type,
        bassin: q.bassin,
        jour: q.jour ?? undefined,
        timeLabel: q.createdAt
          ? new Date(q.createdAt).toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'En attente',
        corps: q.corps,
        author: 'Ce téléphone',
        refus: q.refus,
      });
    }

    // 2. Entrées enregistrées sur le serveur
    for (const s of serverEntries) {
      const d = s.recu_le ? new Date(s.recu_le) : null;
      const dateStr = d
        ? `${d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
        : 'Serveur';
      list.push({
        id: `server-${s.uuid}`,
        source: 'serveur',
        type: s.type as TypeEntree,
        bassin: s.bassin,
        jour: s.jour,
        timeLabel: dateStr,
        corps: s.corps,
        author: s.par || 'Serveur',
      });
    }

    if (selectedType === 'tout') return list;
    return list.filter((item) => item.type === selectedType);
  }, [localQueueItems, serverEntries, selectedType]);

  const schemaMap = useMemo(() => {
    const map = new Map<string, { libelle: string; unite: string }>();
    for (const m of DEFAULT_MESURES) {
      map.set(m.cle, { libelle: m.libelle, unite: m.unite });
    }
    return map;
  }, []);

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-5 animate-stage-enter">
      <WavePageHeader
        title="Historique du journal"
        subtitle={tankName || 'Bassin'}
        imageSrc={ASSETS.hdrHistorique}
        onBack={onBack}
      />

      {/* Sélecteur de bassin si plusieurs bassins */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {serverBassins.length > 1 && onSelectTank && (
          <select
            aria-label="Choisir le bassin"
            value={serverBassinId ?? ''}
            onChange={(e) => onSelectTank(e.target.value)}
            className="min-h-[40px] rounded-full border border-hairline-strong bg-surface px-4 text-xs font-medium text-ink focus:border-biofloc focus:outline-none"
          >
            {serverBassins.map((b) => (
              <option key={b.bassin} value={b.bassin}>
                {b.nom} (J{b.jour})
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={fetchJournal}
          disabled={loading || !serverBassinId}
          className="min-h-[38px] rounded-full border border-hairline-strong bg-surface px-3.5 text-xs font-medium text-ink hover:bg-surface-muted inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Filtres Type */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par type">
        {TYPE_FILTERS.map((tf) => {
          const active = selectedType === tf.key;
          return (
            <button
              key={tf.key}
              type="button"
              onClick={() => setSelectedType(tf.key)}
              className={`min-h-[36px] rounded-full px-4 py-1 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-ink text-canvas'
                  : 'border border-hairline-strong bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              {tf.label}
            </button>
          );
        })}
      </div>

      {loadError && (
        <div className="p-3 bg-danger/10 border border-danger/30 rounded-xl text-xs text-danger font-medium">
          ■ {loadError}
        </div>
      )}

      {/* Chronologie des entrées */}
      <section className="galet-lg bg-surface surface-elevated p-5 sm:p-6 flex flex-col divide-y divide-hairline">
        {unifiedList.length === 0 ? (
          <div className="py-8 px-2 text-center flex flex-col items-center gap-3">
            <img
              src={ASSETS.mareeEmptyState}
              alt="Illustration gravure d’un bassin biofloc rond avec tilapia et vague"
              referrerPolicy="no-referrer"
              className="w-44 aspect-[3/2] object-cover rounded-2xl border border-hairline bg-fond"
            />
            <p className="text-sm text-ink-soft max-w-sm leading-relaxed">
              {serverBassinId
                ? 'Aucune entrée dans le journal pour ce filtre.'
                : 'Sélectionnez un bassin du serveur pour afficher l’historique.'}
            </p>
          </div>
        ) : (
          unifiedList.map((entry) => (
            <div key={entry.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-3.5">
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  entry.type === 'mesure'
                    ? 'bg-etang/15 text-etang'
                    : entry.type === 'tache'
                    ? 'bg-biofloc/15 text-biofloc'
                    : entry.type === 'bilan'
                    ? 'bg-accent/15 text-accent'
                    : 'bg-surface-muted text-ink'
                }`}
              >
                {entry.type === 'mesure' ? (
                  <Droplet className="w-4 h-4" />
                ) : entry.type === 'tache' ? (
                  <Check className="w-4 h-4" />
                ) : entry.type === 'bilan' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <MessageSquare className="w-4 h-4" />
                )}
              </span>

              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-ink-faint tabular-nums">
                      {entry.timeLabel}
                    </span>
                    {entry.jour !== undefined && (
                      <span className="font-mono text-xs text-ink-soft">
                        · Jour {entry.jour}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                      entry.source === 'serveur'
                        ? 'bg-biofloc/10 text-biofloc'
                        : entry.refus
                        ? 'bg-danger/15 text-danger'
                        : 'bg-warn-soft text-warn'
                    }`}
                  >
                    {entry.source === 'serveur'
                      ? 'Envoyé au serveur'
                      : entry.refus
                      ? `Refusé : ${entry.refus}`
                      : 'En attente d’envoi'}
                  </span>
                </div>

                {/* Corps de l'entrée */}
                {entry.type === 'mesure' && (
                  <div className="text-sm text-ink flex flex-col gap-1 mt-0.5">
                    <div className="flex flex-wrap gap-1.5">
                      {entry.corps.valeurs &&
                      typeof entry.corps.valeurs === 'object' &&
                      !Array.isArray(entry.corps.valeurs) ? (
                        Object.entries(entry.corps.valeurs as Record<string, unknown>).map(
                          ([k, v]) => {
                            const spec = schemaMap.get(k);
                            return (
                              <span
                                key={k}
                                className="galet-sm bg-surface-muted px-2 py-0.5 text-xs font-mono"
                              >
                                <strong>{spec?.libelle || k}</strong> : {String(v)}{' '}
                                {spec?.unite || ''}
                              </span>
                            );
                          }
                        )
                      ) : (
                        <span className="text-xs text-ink-soft italic">Mesures</span>
                      )}
                    </div>
                    {typeof entry.corps.remarque === 'string' && entry.corps.remarque && (
                      <p className="text-xs text-ink-soft italic">« {entry.corps.remarque} »</p>
                    )}
                  </div>
                )}

                {entry.type === 'tache' && (
                  <div className="text-sm font-medium text-ink flex items-center gap-2 mt-0.5">
                    <span>Tâche : <strong>{titreTache(String(entry.corps.tache || ''))}</strong></span>
                    <span className="text-xs text-ink-soft">
                      ({entry.corps.etat === 'fait' ? 'Effectuée' : 'Décochée'})
                    </span>
                  </div>
                )}

                {entry.type === 'bilan' && (
                  <div className="text-sm text-ink flex flex-col gap-0.5 mt-0.5">
                    <p className="font-semibold">
                      {entry.corps.morts !== undefined
                        ? `${entry.corps.morts} mort${Number(entry.corps.morts) > 1 ? 's' : ''}`
                        : 'Morts non comptés'}
                    </p>
                    {typeof entry.corps.observations === 'string' &&
                      entry.corps.observations && (
                        <p className="text-xs text-ink-soft leading-relaxed">
                          {entry.corps.observations}
                        </p>
                      )}
                  </div>
                )}

                {entry.type === 'message' && (
                  <div className="text-sm text-ink flex flex-col gap-0.5 mt-0.5">
                    <p>
                      Message <strong>#{String(entry.corps.message || '')}</strong> · Statut :{' '}
                      <span className="font-semibold">{String(entry.corps.statut || '')}</span>
                    </p>
                    {typeof entry.corps.reponse === 'string' && entry.corps.reponse && (
                      <p className="text-xs text-ink-soft italic">
                        Réponse : « {entry.corps.reponse} »
                      </p>
                    )}
                  </div>
                )}

                <span className="text-[11px] text-ink-faint">par {entry.author}</span>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
