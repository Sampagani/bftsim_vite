import { virgules } from '../data/biofloc';
import { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Droplet,
  Eye,
  MessageSquare,
  Plus,
  Send,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  Journee,
  Mesure,
  Message,
  ResumeBassin,
  Tache,
} from '../services/api';
import { DEFAULT_MESURES } from '../services/api';
import { JourneeResume } from './field/JourneeResume';

export interface ReleveAffiche {
  id: string;
  quand: string;
  jour: number | null;
  valeurs: Record<string, number>;
  remarque?: string;
  /** null = reçu par le serveur ; sinon ce qui le retient sur ce téléphone */
  etat: string | null;
}

interface RoutinesViewProps {
  serverBassins: ResumeBassin[];
  activeServerBassin?: ResumeBassin | null;
  journee?: Journee | null;
  taskStates: Record<string, boolean>; // id -> isDone
  onToggleTask: (taskId: string) => void;
  /** Lève une erreur si la saisie n'a pas été enregistrée */
  onAddMeasurement: (valeurs: Record<string, number>, remarque?: string) => void;
  onActionMessage: (messageId: number, statut: 'lu' | 'fait', reponse?: string) => boolean;
  mesuresSchema?: Mesure[];
  recentMeasurements?: ReleveAffiche[];
  /** Le serveur n'a pas pu donner ses relevés : la liste peut être incomplète */
  relevesIncomplets?: boolean;
  onOpenAmmoniaProtocol?: () => void;
  onSelectTank?: (tankId: string) => void;
  onCreateBassin?: () => void;
}

export function RoutinesView({
  serverBassins,
  activeServerBassin,
  journee,
  taskStates,
  onToggleTask,
  onAddMeasurement,
  onActionMessage,
  mesuresSchema = DEFAULT_MESURES,
  recentMeasurements = [],
  relevesIncomplets = false,
  onOpenAmmoniaProtocol,
  onSelectTank,
  onCreateBassin,
}: RoutinesViewProps) {
  const [periodFilter, setPeriodFilter] = useState<'all' | 'matin' | 'midi' | 'soir'>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAllFields, setShowAllFields] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Tous les champs démarrent STRICTEMENT VIDES (aucun champ prérempli)
  const [mesureInputs, setMesureInputs] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');

  // État de réponse aux messages du conseiller
  const [replyOpenId, setReplyOpenId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState<Record<number, string>>({});

  const schemaMap = useMemo(() => {
    const map = new Map<string, Mesure>();
    for (const m of mesuresSchema) {
      map.set(m.cle, m);
    }
    return map;
  }, [mesuresSchema]);

  const tasks: Tache[] = useMemo(() => {
    return journee?.taches ?? [];
  }, [journee]);

  const visibleTasks = useMemo(() => {
    if (periodFilter === 'all') return tasks;
    return tasks.filter((t) => t.moment === periodFilter);
  }, [tasks, periodFilter]);

  const alerteAzote = (journee?.alertes ?? []).some((a) => /^(NH₃|Nitrite|TAN|Ammoniac)/i.test(a));

  const completedCount = useMemo(() => {
    return tasks.filter((t) => Boolean(taskStates[t.id])).length;
  }, [tasks, taskStates]);

  const messages: Message[] = useMemo(() => {
    return journee?.messages ?? [];
  }, [journee]);

  const handleInputChange = (cle: string, rawVal: string) => {
    setMesureInputs((prev) => ({
      ...prev,
      [cle]: rawVal,
    }));
  };

  const parseNumberInput = (raw: string): number | null => {
    const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!activeServerBassin) {
      setFormError('Sélectionnez un bassin du serveur pour saisir');
      return;
    }

    const valeurs: Record<string, number> = {};
    const validationErrors: string[] = [];

    for (const [cle, rawVal] of Object.entries(mesureInputs)) {
      if (rawVal === undefined || rawVal === null || rawVal.trim() === '') {
        continue; // Un champ vide n'est pas envoyé et ne devient jamais 0
      }
      const num = parseNumberInput(rawVal);
      if (num === null) {
        const spec = schemaMap.get(cle);
        validationErrors.push(`${spec?.libelle || cle}\u00A0: valeur numérique invalide`);
        continue;
      }

      const spec = schemaMap.get(cle);
      if (spec) {
        if (typeof spec.mini === 'number' && num < spec.mini) {
          validationErrors.push(
            `${spec.libelle}\u00A0: ${num} est inférieur au minimum autorisé (${spec.mini} ${spec.unite})`
          );
          continue;
        }
        if (typeof spec.maxi === 'number' && num > spec.maxi) {
          validationErrors.push(
            `${spec.libelle}\u00A0: ${num} est supérieur au maximum autorisé (${spec.maxi} ${spec.unite})`
          );
          continue;
        }
      }
      valeurs[cle] = num;
    }

    if (validationErrors.length > 0) {
      setFormError(validationErrors.join(' ; '));
      return;
    }

    const remarqueClean = notes.trim();
    if (Object.keys(valeurs).length === 0 && !remarqueClean) {
      setFormError('Saisissez au moins une mesure ou une observation.');
      return;
    }

    try {
      onAddMeasurement(valeurs, remarqueClean || undefined);
      setMesureInputs({});
      setNotes('');
      setShowAddForm(false);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Saisie non enregistrée : mémoire du téléphone pleine.'
      );
    }
  };

  const handleTaskClick = (taskId: string) => {
    if (!activeServerBassin) {
      setFormError('Sélectionnez un bassin du serveur pour saisir');
      return;
    }
    onToggleTask(taskId);
  };

  const handleSendReply = (messageId: number) => {
    const text = replyText[messageId]?.trim() || '';
    if (!text) return;
    if (!onActionMessage(messageId, 'fait', text)) return;
    setReplyOpenId(null);
    setReplyText((prev) => ({ ...prev, [messageId]: '' }));
  };

  const primaryFieldKeys = ['temp', 'ph', 'o2', 'tan', 'no2', 'imhoff'];
  const otherFieldKeys = mesuresSchema
    .map((m) => m.cle)
    .filter((k) => !primaryFieldKeys.includes(k));

  return (
    <div className="flex flex-col gap-6 animate-stage-enter">
      {/* Sélecteur de bassin et En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs text-ink-faint">
              Ma journée · Jour {journee?.j ?? activeServerBassin?.jour ?? '—'}
            </span>
            {tasks.length > 0 && (
              <span className="font-mono text-xs text-ink-soft">
                · {completedCount}/{tasks.length} tâches faites
              </span>
            )}
          </div>
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-ink mt-0.5 text-balance">
            {activeServerBassin ? activeServerBassin.nom : 'Suivi du bassin'}
          </h1>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto sm:self-auto">
          {serverBassins.length > 1 && onSelectTank && (
            <select
              aria-label="Choisir le bassin du serveur"
              value={activeServerBassin?.bassin ?? ''}
              onChange={(e) => onSelectTank(e.target.value)}
              className="flex-1 sm:flex-none min-w-0 min-h-[44px] rounded-full border border-hairline-strong bg-surface px-3 sm:px-4 text-xs font-medium text-ink focus:border-biofloc focus:outline-none"
            >
              <option value="" disabled>
                Sélectionnez un bassin
              </option>
              {serverBassins.map((b) => (
                <option key={b.bassin} value={b.bassin}>
                  {b.nom} (J{b.jour})
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setShowAddForm((v) => !v);
            }}
            disabled={!activeServerBassin}
            className="disabled:opacity-50 min-h-[44px] inline-flex items-center gap-2 rounded-full bg-accent hover:bg-accent-hover text-white px-4 sm:px-5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau relevé</span>
          </button>
        </div>
      </div>

      {/* Avertissement si aucun bassin du serveur n'est choisi */}
      {!activeServerBassin && (
        <div className="w-full flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warn-soft border border-warn text-ink p-4">
          <div className="flex items-center gap-3 text-sm font-medium">
            <AlertTriangle className="w-5 h-5 text-warn shrink-0" aria-hidden="true" />
            <span>Aucun bassin sur cette ferme. Créez-en un pour saisir.</span>
          </div>
          {onCreateBassin && (
            <button
              type="button"
              onClick={onCreateBassin}
              className="min-h-[44px] rounded-full bg-ink text-canvas px-5 text-sm font-semibold whitespace-nowrap"
            >
              Nouveau bassin
            </button>
          )}
        </div>
      )}

      {/* Le serveur regroupe ses conseils : ils ne correspondent pas un par un aux alertes. */}
      {journee && (journee.alertes.length > 0 || journee.actions_alerte.length > 0) && (
        <section
          role="alert"
          className="w-full rounded-2xl bg-danger/10 border border-danger/30 text-ink p-4 sm:p-5 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-danger shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-3 min-w-0">
            {journee.alertes.length > 0 && (
              <ul className="flex flex-col gap-1 text-sm font-semibold text-danger">
                {journee.alertes.map((alerte) => (
                  <li key={alerte}>{virgules(alerte)}</li>
                ))}
              </ul>
            )}
            {journee.actions_alerte.length > 0 && (
              <div className="text-sm text-ink leading-relaxed">
                <strong className="font-semibold">À faire</strong>
                <ul className="mt-1 list-disc pl-5 flex flex-col gap-1">
                  {journee.actions_alerte.map((action) => (
                    <li key={action}>{virgules(action)}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {alerteAzote && onOpenAmmoniaProtocol && (
        <button
          type="button"
          onClick={onOpenAmmoniaProtocol}
          className="self-start min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-danger px-5 text-sm font-semibold text-danger hover:bg-danger/10"
        >
          <span>Voir le protocole ammoniac</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      {/* Formulaire de relevé (Section 4.5 & 5) */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="galet-lg bg-surface p-5 sm:p-6 flex flex-col gap-4 border border-biofloc/40 animate-stage-enter"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline font-semibold text-lg text-ink">
              Enregistrer un relevé — {activeServerBassin?.nom}
            </h2>
            <span className="font-mono text-xs text-ink-faint">
              Jour {journee?.j ?? activeServerBassin?.jour ?? 0}
            </span>
          </div>

          <p className="text-xs text-ink-soft">
            Remplissez uniquement les paramètres mesurés. Les champs vides ne sont pas envoyés et ne deviennent jamais 0.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {primaryFieldKeys.map((cle) => {
              const spec = schemaMap.get(cle);
              if (!spec) return null;
              return (
                <MesureInputField
                  key={cle}
                  spec={spec}
                  value={mesureInputs[cle] ?? ''}
                  onChange={(val) => handleInputChange(cle, val)}
                />
              );
            })}
          </div>

          {/* Autres mesures optionnelles parmi les 26 grandeurs */}
          <div>
            <button
              type="button"
              onClick={() => setShowAllFields((v) => !v)}
              className="min-h-[44px] text-left text-xs font-semibold text-biofloc hover:underline inline-flex items-center gap-1"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{showAllFields ? 'Masquer les mesures additionnelles' : '+ Autres mesures (NO₃⁻, alcalinité, MES, sel...)'}</span>
            </button>

            {showAllFields && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-3 pt-3 border-t border-hairline">
                {otherFieldKeys.map((cle) => {
                  const spec = schemaMap.get(cle);
                  if (!spec) return null;
                  return (
                    <MesureInputField
                      key={cle}
                      spec={spec}
                      value={mesureInputs[cle] ?? ''}
                      onChange={(val) => handleInputChange(cle, val)}
                    />
                  );
                })}
              </div>
            )}
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Remarque ou observation facultative (couleur, comportement, RAS...)"
            className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas text-ink px-4 py-2 text-sm placeholder:text-ink-faint focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
          />

          {formError && (
            <p role="alert" className="text-xs font-medium text-danger leading-snug">
              ■ {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setShowAddForm(false);
              }}
              className="min-h-[44px] rounded-full border border-hairline-strong px-4 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!activeServerBassin}
              className="min-h-[44px] rounded-full bg-ink hover:opacity-90 disabled:opacity-50 px-5 py-1.5 text-sm font-semibold text-canvas"
            >
              Enregistrer
            </button>
          </div>
        </form>
      )}

      {activeServerBassin && (
        <JourneeResume
          bassin={activeServerBassin}
          journee={journee ?? null}
          schemaMap={schemaMap}
        />
      )}

      {/* Messages du conseiller (Section 4.6) */}
      {messages.length > 0 && (
        <section className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-biofloc" />
              <h2 className="font-headline font-semibold text-lg text-ink">
                Messages du conseiller
              </h2>
            </div>
            <span className="font-mono text-xs text-ink-faint">
              {messages.length} message{messages.length > 1 ? 's' : ''}
            </span>
          </div>

          <div className="divide-y divide-hairline">
            {messages.map((msg) => {
              const isLu = msg.statut === 'lu' || msg.statut === 'fait';
              const isFait = msg.statut === 'fait';
              const isReplying = replyOpenId === msg.id;

              return (
                <div key={msg.id} className="py-4 first:pt-0 last:pb-0 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-ink-faint">
                        {msg.auteur || 'Conseiller'} · #{msg.id}
                      </span>
                      <p className="text-sm sm:text-[15px] font-medium text-ink mt-0.5 leading-relaxed">
                        {msg.texte}
                      </p>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium shrink-0 ${
                        isFait
                          ? 'bg-biofloc/15 text-biofloc'
                          : isLu
                          ? 'bg-surface-muted text-ink-soft'
                          : 'bg-accent/15 text-accent'
                      }`}
                    >
                      {isFait ? 'Fait' : isLu ? 'Lu' : 'Nouveau'}
                    </span>
                  </div>

                  {msg.reponse && (
                    <div className="galet-sm bg-surface-muted p-3 text-xs text-ink-soft flex flex-col gap-0.5">
                      <span className="font-semibold text-ink">Votre réponse :</span>
                      <p>{msg.reponse}</p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {!isLu && (
                      <button
                        type="button"
                        onClick={() => onActionMessage(msg.id, 'lu')}
                        className="min-h-[44px] rounded-full border border-hairline-strong bg-canvas px-3.5 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 inline mr-1" />
                        Marquer comme lu
                      </button>
                    )}

                    {!isFait && (
                      <button
                        type="button"
                        onClick={() => onActionMessage(msg.id, 'fait')}
                        className="min-h-[44px] rounded-full border border-biofloc/40 bg-biofloc-soft text-ink px-3.5 text-xs font-semibold hover:opacity-95 transition-opacity"
                      >
                        <Check className="w-3.5 h-3.5 inline mr-1 text-biofloc" />
                        Marquer comme fait
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setReplyOpenId(isReplying ? null : msg.id)}
                      className="min-h-[44px] rounded-full border border-hairline-strong bg-canvas px-3.5 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 inline mr-1" />
                      {isReplying ? 'Fermer' : 'Répondre'}
                    </button>
                  </div>

                  {isReplying && (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        value={replyText[msg.id] ?? ''}
                        onChange={(e) =>
                          setReplyText((prev) => ({ ...prev, [msg.id]: e.target.value }))
                        }
                        placeholder="Votre réponse au conseiller..."
                        className="flex-1 min-h-[44px] rounded-xl border border-hairline bg-canvas text-ink px-3 text-sm focus:border-biofloc focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSendReply(msg.id)}
                        className="min-h-[44px] rounded-xl bg-ink text-canvas px-4 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Envoyer</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2 Colonnes : Tâches du jour du serveur + Relevés récents */}
      {activeServerBassin && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tâches du jour (Section 4.4 & 5) */}
        <section className="lg:col-span-6 galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-headline font-semibold text-lg text-ink">
                Tâches du jour
              </h2>
              <span className="font-mono text-xs text-ink-faint">
                {tasks.length} tâche{tasks.length > 1 ? 's' : ''} programmée{tasks.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-muted">
              {(['all', 'matin', 'midi', 'soir'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriodFilter(p)}
                  aria-pressed={periodFilter === p}
                  className={`shadow-none! min-h-[44px] px-2.5 sm:px-3.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                    periodFilter === p
                      ? 'bg-ink text-canvas'
                      : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {p === 'all' ? 'Tout' : p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {visibleTasks.length === 0 ? (
            <div className="py-6 text-center text-sm text-ink-soft flex flex-col items-center gap-2">
              <CheckCircle2 className="w-8 h-8 text-biofloc" />
              <p>Aucune tâche pour ce moment de la journée.</p>
            </div>
          ) : (
            <div className="divide-y divide-hairline">
              {visibleTasks.map((task) => {
                const isDone = Boolean(taskStates[task.id]);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => handleTaskClick(task.id)}
                    className="shadow-none! w-[calc(100%+1rem)] text-left flex items-start gap-3.5 py-3.5 min-h-[56px] hover:bg-surface-muted/50 -mx-2 px-2 transition-colors"
                  >
                    <span
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isDone
                          ? 'bg-biofloc border-biofloc text-white'
                          : 'bg-canvas border-hairline-strong'
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            isDone ? 'line-through text-ink-faint' : 'text-ink'
                          }`}
                        >
                          {task.titre}
                        </span>
                        {task.heure && (
                          <span className="font-mono text-xs text-ink-faint tabular-nums shrink-0">
                            {task.heure}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        {task.quantite !== null && task.quantite !== undefined && (
                          <span className="font-mono text-xs font-semibold text-biofloc">
                            {task.quantite.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} {task.unite}
                          </span>
                        )}
                        {task.pourquoi && (
                          <p className="text-sm text-ink-soft leading-relaxed">
                            {task.pourquoi}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Derniers relevés enregistrés */}
        <section className="lg:col-span-6 galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline font-semibold text-lg text-ink">
              Qualité de l’eau enregistrée
            </h2>
            <span className="font-mono text-xs text-ink-faint shrink-0">
              {activeServerBassin?.nom}
            </span>
          </div>

          {relevesIncomplets && (
            <p role="status" className="text-xs text-ink-soft">
              Serveur injoignable : les relevés déjà envoyés peuvent manquer ici.
            </p>
          )}

          {recentMeasurements.length === 0 ? (
            <div className="py-8 text-center text-sm text-ink-soft flex flex-col items-center gap-2">
              <Droplet className="w-8 h-8 text-etang" />
              <p>Aucun relevé enregistré récemment pour ce bassin.</p>
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="mt-2 min-h-[44px] rounded-full bg-ink text-canvas px-4 text-xs font-semibold"
              >
                Saisir une première mesure
              </button>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-hairline">
              {recentMeasurements.map((m) => (
                <div key={m.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs text-ink-faint font-mono">
                    <span>
                      {m.quand}
                      {m.jour !== null ? ` · Jour ${m.jour}` : ''}
                    </span>
                    {m.etat && (
                      <span className="rounded-full bg-warn-soft px-2 py-0.5 font-body font-medium text-ink">
                        {m.etat}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(m.valeurs).map(([k, v]) => {
                      const spec = schemaMap.get(k);
                      return (
                        <span
                          key={k}
                          className="galet-sm bg-surface-muted px-2.5 py-1 text-xs text-ink font-mono tabular-nums"
                        >
                          <strong>{spec?.libelle || k}</strong> : {v.toLocaleString('fr-FR', { maximumFractionDigits: 3 })}{' '}
                          {spec && spec.unite !== 'pH' ? spec.unite : ''}
                        </span>
                      );
                    })}
                  </div>
                  {m.remarque && (
                    <p className="text-xs text-ink-soft italic">« {m.remarque} »</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      )}
    </div>
  );
}

function MesureInputField({
  spec,
  value,
  onChange,
}: {
  spec: Mesure;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <label className="flex flex-col justify-end gap-1">
      <span className="text-xs font-medium text-ink-soft leading-snug break-words" title={spec.aide || spec.libelle}>
        {spec.libelle} {spec.unite ? `(${spec.unite})` : ''}
      </span>
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={typeof spec.mini === 'number' && typeof spec.maxi === 'number' ? `${spec.mini} - ${spec.maxi}` : ''}
        className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas text-ink px-3 py-1.5 font-mono text-sm tabular-nums focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
      />
    </label>
  );
}
