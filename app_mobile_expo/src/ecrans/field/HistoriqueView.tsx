import { Button, Div, Img, P, Section, Span, Strong } from '../../ui/balises';
import { Option, Select } from '../../ui/controles';
import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Droplet,
  MessageSquare,
  Moon,
  RefreshCw,
} from '../../ui/icones';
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
    <Div className="max-w-2xl mx-auto flex flex-col gap-5 animate-stage-enter">
      <WavePageHeader
        title="Historique du journal"
        subtitle={tankName || 'Bassin'}
        imageSrc={ASSETS.hdrHistorique}
        onBack={onBack}
      />

      {/* Sélecteur de bassin si plusieurs bassins */}
      <Div className="flex items-center justify-between gap-3 flex-wrap">
        {serverBassins.length > 1 && onSelectTank && (
          <Select
            aria-label="Choisir le bassin"
            value={serverBassinId ?? ''}
            onChange={(e) => onSelectTank(e.target.value)}
            className="min-h-[44px] rounded-full border border-hairline-strong bg-surface px-4 text-xs font-medium text-ink focus:border-biofloc focus:outline-none"
          >
            {serverBassins.map((b) => (
              <Option key={b.bassin} value={b.bassin}>
                {b.nom} (J{b.jour})
              </Option>
            ))}
          </Select>
        )}

        <Button
          type="button"
          onClick={fetchJournal}
          disabled={loading || !serverBassinId}
          className="min-h-[44px] rounded-full border border-hairline-strong bg-surface px-3.5 text-xs font-medium text-ink hover:bg-surface-muted inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <Span>Actualiser</Span>
        </Button>
      </Div>

      {/* Filtres Type */}
      <Div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par type">
        {TYPE_FILTERS.map((tf) => {
          const active = selectedType === tf.key;
          return (
            <Button
              key={tf.key}
              type="button"
              onClick={() => setSelectedType(tf.key)}
              className={`min-h-[44px] rounded-full px-4 py-1 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-ink text-canvas'
                  : 'border border-hairline-strong bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              {tf.label}
            </Button>
          );
        })}
      </Div>

      {loadError && (
        <Div className="p-3 bg-danger/10 border border-danger/30 rounded-xl text-xs text-danger font-medium">
          ■ {loadError}
        </Div>
      )}

      {/* Chronologie des entrées */}
      <Section className="galet-lg bg-surface surface-elevated p-5 sm:p-6 flex flex-col divide-y divide-hairline">
        {unifiedList.length === 0 ? (
          <Div className="py-8 px-2 text-center flex flex-col items-center gap-3">
            <Img
              src={ASSETS.mareeEmptyState}
              alt="Illustration gravure d’un bassin biofloc rond avec tilapia et vague"
              className="w-44 aspect-[3/2] object-cover rounded-2xl border border-hairline bg-fond"
            />
            <P className="text-sm text-ink-soft max-w-sm leading-relaxed">
              {serverBassinId
                ? 'Aucune entrée dans le journal pour ce filtre.'
                : 'Sélectionnez un bassin du serveur pour afficher l’historique.'}
            </P>
          </Div>
        ) : (
          unifiedList.map((entry) => (
            <Div key={entry.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-3.5">
              <Span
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
              </Span>

              <Div className="flex-1 min-w-0 flex flex-col gap-1">
                <Div className="flex items-center justify-between gap-2 flex-wrap">
                  <Div className="flex items-center gap-2">
                    <Span className="font-mono text-xs text-ink-faint tabular-nums">
                      {entry.timeLabel}
                    </Span>
                    {entry.jour !== undefined && (
                      <Span className="font-mono text-xs text-ink-soft">
                        · Jour {entry.jour}
                      </Span>
                    )}
                  </Div>
                  <Span
                    className={`text-[12px] px-2 py-0.5 rounded-full font-medium ${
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
                  </Span>
                </Div>

                {/* Corps de l'entrée */}
                {entry.type === 'mesure' && (
                  <Div className="text-sm text-ink flex flex-col gap-1 mt-0.5">
                    <Div className="flex flex-wrap gap-1.5">
                      {entry.corps.valeurs &&
                      typeof entry.corps.valeurs === 'object' &&
                      !Array.isArray(entry.corps.valeurs) ? (
                        Object.entries(entry.corps.valeurs as Record<string, unknown>).map(
                          ([k, v]) => {
                            const spec = schemaMap.get(k);
                            return (
                              <Span
                                key={k}
                                className="galet-sm bg-surface-muted px-2 py-0.5 text-xs font-mono"
                              >
                                <Strong>{spec?.libelle || k}</Strong> : {String(v)}{' '}
                                {spec?.unite || ''}
                              </Span>
                            );
                          }
                        )
                      ) : (
                        <Span className="text-xs text-ink-soft italic">Mesures</Span>
                      )}
                    </Div>
                    {typeof entry.corps.remarque === 'string' && entry.corps.remarque && (
                      <P className="text-xs text-ink-soft italic">« {entry.corps.remarque} »</P>
                    )}
                  </Div>
                )}

                {entry.type === 'tache' && (
                  <Div className="text-sm font-medium text-ink flex items-center gap-2 mt-0.5">
                    <Span>Tâche : <Strong>{titreTache(String(entry.corps.tache || ''))}</Strong></Span>
                    <Span className="text-xs text-ink-soft">
                      ({entry.corps.etat === 'fait' ? 'Effectuée' : 'Décochée'})
                    </Span>
                  </Div>
                )}

                {entry.type === 'bilan' && (
                  <Div className="text-sm text-ink flex flex-col gap-0.5 mt-0.5">
                    <P className="font-semibold">
                      {entry.corps.morts !== undefined
                        ? `${entry.corps.morts} mort${Number(entry.corps.morts) > 1 ? 's' : ''}`
                        : 'Morts non comptés'}
                    </P>
                    {typeof entry.corps.observations === 'string' &&
                      entry.corps.observations && (
                        <P className="text-xs text-ink-soft leading-relaxed">
                          {entry.corps.observations}
                        </P>
                      )}
                  </Div>
                )}

                {entry.type === 'message' && (
                  <Div className="text-sm text-ink flex flex-col gap-0.5 mt-0.5">
                    <P>
                      Message <Strong>#{String(entry.corps.message || '')}</Strong> · Statut :{' '}
                      <Span className="font-semibold">{String(entry.corps.statut || '')}</Span>
                    </P>
                    {typeof entry.corps.reponse === 'string' && entry.corps.reponse && (
                      <P className="text-xs text-ink-soft italic">
                        Réponse : « {entry.corps.reponse} »
                      </P>
                    )}
                  </Div>
                )}

                <Span className="text-[12px] text-ink-faint">par {entry.author}</Span>
              </Div>
            </Div>
          ))
        )}
      </Section>
    </Div>
  );
}
