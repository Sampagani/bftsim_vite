import { Button, Div, Fieldset, Form, H2, H3, Label, Legend, P, Span, Strong } from '../../ui/balises';
import { Input, Option, Select } from '../../ui/controles';
import type { EvenementFormulaire } from '../../ui/balises';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Loader2,
  RefreshCw,
} from '../../ui/icones';
import { ASSETS } from '../../data/assets';
import {
  ApiError,
  creerBassin,
  getBassin,
  getBassins,
  getFicheSchema,
  parseQueueNumber,
  relancerPlanBassin,
  toLocalDateOnly,
  type ApiConfig,
  type ChampFiche,
  type ResumeBassin,
} from '../../services/api';
import { WavePageHeader } from '../WavePageHeader';

export const PRIMARY_FICHE_KEYS = [
  'nom',
  'mise_en_eau',
  'duree_j',
  'volume_m3',
  'n_poissons',
  'poids_initial_g',
  'prix_aliment',
  'monnaie',
] as const;

export const MANUALLY_REQUIRED_EMPTY_KEYS = new Set<string>([
  'nom',
  'volume_m3',
  'n_poissons',
  'poids_initial_g',
]);

export interface FicheMismatch {
  cle: string;
  libelle: string;
  sent: unknown;
  received: unknown;
}

export function isPriceChamp(field: ChampFiche): boolean {
  if (field.cle.startsWith('prix_') || field.cle === 'charges_fixes') {
    return true;
  }
  const u = (field.unite ?? '').toLowerCase();
  const label = (field.libelle ?? '').toLowerCase();
  return (
    u.includes('monnaie') ||
    label.includes('prix ') ||
    label.includes('coût') ||
    label.includes('cout') ||
    label.includes('charges fixes')
  );
}

function getTodayIsoDate(): string {
  const local = toLocalDateOnly(new Date());
  if (!local) return '';
  return `${local.year}-${String(local.month).padStart(2, '0')}-${String(local.day).padStart(2, '0')}`;
}

export function formatDefaultAsInput(
  field: ChampFiche,
  val: string | number | boolean | null | undefined
): string | boolean {
  if (field.type === 'booleen') {
    return Boolean(val);
  }
  if (val === null || val === undefined) {
    if (field.cle === 'mise_en_eau') return getTodayIsoDate();
    if (field.type === 'choix' && field.choix.length > 0) {
      return field.choix[0][0];
    }
    return '';
  }
  if (typeof val === 'number') {
    return String(val).replace('.', ',');
  }
  return String(val);
}

export function buildInitialFormState(schema: ChampFiche[]): {
  values: Record<string, string | boolean>;
  defaultCurrency: string;
} {
  const monnaieField = schema.find((f) => f.cle === 'monnaie');
  const defaultCurrency =
    typeof monnaieField?.defaut === 'string'
      ? monnaieField.defaut
      : monnaieField?.choix?.[0]?.[0] ?? '';

  const values: Record<string, string | boolean> = {};
  for (const field of schema) {
    if (MANUALLY_REQUIRED_EMPTY_KEYS.has(field.cle)) {
      values[field.cle] = field.type === 'booleen' ? false : '';
    } else {
      values[field.cle] = formatDefaultAsInput(field, field.defaut);
    }
  }
  return { values, defaultCurrency };
}

export function isCurrencyChangedFromDefault(
  values: Record<string, string | boolean>,
  defaultCurrency: string
): boolean {
  const current = String(values.monnaie ?? '');
  return current !== defaultCurrency;
}

export function getEffectiveFieldSets(
  schema: ChampFiche[],
  currencyChanged: boolean
): {
  primaryFields: ChampFiche[];
  advancedFields: ChampFiche[];
  requiredKeys: Set<string>;
} {
  const primarySet = new Set<string>(PRIMARY_FICHE_KEYS);
  const requiredKeys = new Set<string>(
    PRIMARY_FICHE_KEYS.filter((k) => k !== 'monnaie')
  );

  if (currencyChanged) {
    for (const f of schema) {
      if (isPriceChamp(f)) {
        primarySet.add(f.cle);
        requiredKeys.add(f.cle);
      }
    }
  }

  const orderedPrimary: ChampFiche[] = [];
  for (const key of PRIMARY_FICHE_KEYS) {
    const found = schema.find((f) => f.cle === key);
    if (found) orderedPrimary.push(found);
  }
  for (const f of schema) {
    if (primarySet.has(f.cle) && !orderedPrimary.some((p) => p.cle === f.cle)) {
      orderedPrimary.push(f);
    }
  }

  const advancedFields = schema.filter((f) => !primarySet.has(f.cle));
  return {
    primaryFields: orderedPrimary,
    advancedFields,
    requiredKeys,
  };
}

export function validateFicheForm(
  schema: ChampFiche[],
  values: Record<string, string | boolean>,
  requiredKeys: Set<string>
): { errors: Record<string, string>; payload: Record<string, unknown> } {
  const errors: Record<string, string> = {};
  const payload: Record<string, unknown> = {};

  for (const field of schema) {
    const raw = values[field.cle];
    const isRequired = requiredKeys.has(field.cle);

    if (field.type === 'booleen') {
      payload[field.cle] = Boolean(raw);
      continue;
    }

    const strVal = typeof raw === 'string' ? raw.trim() : String(raw ?? '').trim();

    if (strVal === '') {
      if (isRequired && field.cle !== 'monnaie') {
        errors[field.cle] = 'Champ obligatoire.';
      } else if (field.cle === 'monnaie') {
        payload[field.cle] = '';
      } else if (field.defaut !== undefined && field.defaut !== null && field.defaut !== '') {
        errors[field.cle] = 'Champ obligatoire.';
      }
      continue;
    }

    if (field.type === 'entier' || field.type === 'nombre') {
      const parsed = parseQueueNumber(strVal);
      if (parsed === null) {
        errors[field.cle] = 'Saisissez un nombre valide.';
        continue;
      }
      if (field.type === 'entier' && !Number.isInteger(parsed)) {
        errors[field.cle] = 'Un nombre entier est attendu.';
        continue;
      }
      if (field.mini !== null && field.mini !== undefined && parsed < field.mini) {
        errors[field.cle] = `Minimum autorisé : ${field.mini}${field.unite ? ` ${field.unite}` : ''}.`;
        continue;
      }
      if (field.maxi !== null && field.maxi !== undefined && parsed > field.maxi) {
        errors[field.cle] = `Maximum autorisé : ${field.maxi}${field.unite ? ` ${field.unite}` : ''}.`;
        continue;
      }
      payload[field.cle] = parsed;
      continue;
    }

    if (field.type === 'date') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(strVal)) {
        errors[field.cle] = 'Format attendu : AAAA-MM-JJ.';
        continue;
      }
      payload[field.cle] = strVal;
      continue;
    }

    if (field.type === 'choix') {
      if (
        field.choix.length > 0 &&
        !field.choix.some(([val]) => val === strVal)
      ) {
        errors[field.cle] = 'Choisissez une option proposée.';
        continue;
      }
      payload[field.cle] = strVal;
      continue;
    }

    // texte
    if (field.maxi !== null && field.maxi !== undefined && strVal.length > field.maxi) {
      errors[field.cle] = `Maximum ${field.maxi} caractères.`;
      continue;
    }
    if (field.cle === 'nom' && strVal.length > 60) {
      errors[field.cle] = 'Maximum 60 caractères.';
      continue;
    }
    payload[field.cle] = strVal;
  }

  return { errors, payload };
}

export function compareSentAndReceivedFiche(
  sentPayload: Record<string, unknown>,
  receivedFiche: Record<string, unknown>,
  schema: ChampFiche[]
): FicheMismatch[] {
  const byKey = new Map(schema.map((f) => [f.cle, f]));
  const mismatches: FicheMismatch[] = [];

  for (const [cle, sentVal] of Object.entries(sentPayload)) {
    const field = byKey.get(cle);
    const libelle = field?.libelle ?? cle;
    const recVal = receivedFiche[cle];

    if (typeof sentVal === 'number') {
      const recNum =
        typeof recVal === 'number'
          ? recVal
          : typeof recVal === 'string'
          ? parseQueueNumber(recVal)
          : null;
      if (recNum === null || Math.abs(sentVal - recNum) > 1e-6) {
        mismatches.push({ cle, libelle, sent: sentVal, received: recVal });
      }
      continue;
    }

    if (typeof sentVal === 'boolean') {
      if (typeof recVal !== 'boolean' || recVal !== sentVal) {
        mismatches.push({ cle, libelle, sent: sentVal, received: recVal });
      }
      continue;
    }

    const sentStr = String(sentVal ?? '').trim();
    const recStr =
      recVal === undefined || recVal === null ? '' : String(recVal).trim();
    if (sentStr !== recStr) {
      mismatches.push({ cle, libelle, sent: sentVal, received: recVal });
    }
  }

  return mismatches;
}

function isFieldAtDefault(
  field: ChampFiche,
  value: string | boolean | undefined
): boolean {
  if (MANUALLY_REQUIRED_EMPTY_KEYS.has(field.cle)) return false;
  if (field.type === 'booleen') {
    return Boolean(value) === Boolean(field.defaut);
  }
  if (field.defaut === undefined || field.defaut === null) {
    return value === '' || value === undefined;
  }
  if (typeof field.defaut === 'number' && typeof value === 'string') {
    const num = parseQueueNumber(value);
    return num !== null && Math.abs(num - field.defaut) <= 1e-9;
  }
  return String(value ?? '').trim() === String(field.defaut).trim();
}

function formatSummaryValue(
  field: ChampFiche,
  value: string | boolean | undefined
): string {
  if (field.type === 'booleen') {
    return value ? 'Oui' : 'Non';
  }
  const str = typeof value === 'string' ? value.trim() : String(value ?? '');
  if (!str) return '—';
  if (field.type === 'choix') {
    const match = field.choix.find(([v]) => v === str);
    return match ? match[1] : str;
  }
  return field.unite ? `${str} ${field.unite}` : str;
}

function groupFieldsByGroupe(fields: ChampFiche[]): Array<{
  groupe: string;
  fields: ChampFiche[];
}> {
  const order: string[] = [];
  const map = new Map<string, ChampFiche[]>();
  for (const f of fields) {
    const g = f.groupe?.trim() || 'Autres';
    if (!map.has(g)) {
      map.set(g, []);
      order.push(g);
    }
    map.get(g)!.push(f);
  }
  return order.map((groupe) => ({ groupe, fields: map.get(groupe)! }));
}

interface NouveauBassinViewProps {
  apiConfig: ApiConfig;
  onBack: () => void;
  onCreatedBassin: (bassin: ResumeBassin) => void;
  onOpenJournee?: (bassinId: string) => void;
}

export function NouveauBassinView({
  apiConfig,
  onBack,
  onCreatedBassin,
  onOpenJournee,
}: NouveauBassinViewProps) {
  const [schema, setSchema] = useState<ChampFiche[]>([]);
  const [loadingSchema, setLoadingSchema] = useState(true);
  const [schemaError, setSchemaError] = useState<string | null>(null);

  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [defaultCurrency, setDefaultCurrency] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [timeoutNotice, setTimeoutNotice] = useState<string | null>(null);
  const [mismatches, setMismatches] = useState<FicheMismatch[]>([]);

  const [createdBassin, setCreatedBassin] = useState<ResumeBassin | null>(null);
  const [planStagnant, setPlanStagnant] = useState(false);
  const [retryingPlan, setRetryingPlan] = useState(false);
  const [planActionError, setPlanActionError] = useState<string | null>(null);

  const stagnationCountRef = useRef(0);
  const lastProgressionRef = useRef<number | null | undefined>(undefined);

  const isConnected = Boolean(apiConfig.accessCode);

  const loadSchema = useCallback(async () => {
    if (!apiConfig.accessCode) {
      setLoadingSchema(false);
      setSchemaError('Connectez-vous à votre ferme pour créer un bassin (réseau requis).');
      return;
    }
    setLoadingSchema(true);
    setSchemaError(null);
    try {
      const fields = await getFicheSchema({
        baseUrl: apiConfig.baseUrl,
        token: apiConfig.accessCode,
      });
      setSchema(fields);
      const init = buildInitialFormState(fields);
      setDefaultCurrency(init.defaultCurrency);
      setValues((prev) => {
        if (Object.keys(prev).length > 0) {
          // Conserver les saisies déjà tapées si on réessaie
          return { ...init.values, ...prev };
        }
        return init.values;
      });
    } catch (err) {
      setSchemaError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les champs du bassin (/api/fiche).'
      );
    } finally {
      setLoadingSchema(false);
    }
  }, [apiConfig.accessCode, apiConfig.baseUrl]);

  useEffect(() => {
    void loadSchema();
  }, [loadSchema]);

  // Suivre le calcul du plan toutes les 5 s tant que statut === 'calcul'
  useEffect(() => {
    if (!createdBassin || createdBassin.plan?.statut !== 'calcul') {
      return;
    }
    const targetBassinId = createdBassin.bassin;
    let cancelled = false;

    const timer = setInterval(() => {
      void getBassin(targetBassinId, {
        baseUrl: apiConfig.baseUrl,
        token: apiConfig.accessCode,
      })
        .then((fresh) => {
          if (cancelled) return;
          setCreatedBassin(fresh);
          onCreatedBassin(fresh);

          const nextProg = fresh.plan?.progression ?? null;
          if (fresh.plan?.statut === 'calcul') {
            if (nextProg === lastProgressionRef.current) {
              stagnationCountRef.current += 1;
              if (stagnationCountRef.current >= 6) {
                setPlanStagnant(true);
              }
            } else {
              lastProgressionRef.current = nextProg;
              stagnationCountRef.current = 0;
              setPlanStagnant(false);
            }
          } else {
            setPlanStagnant(false);
          }
        })
        .catch(() => {
          // Garder le dernier état et continuer au tour suivant
        });
    }, 5_000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [
    createdBassin?.bassin,
    createdBassin?.plan?.statut,
    apiConfig.baseUrl,
    apiConfig.accessCode,
    onCreatedBassin,
  ]);

  const currencyChanged = useMemo(
    () => isCurrencyChangedFromDefault(values, defaultCurrency),
    [values, defaultCurrency]
  );

  const { primaryFields, advancedFields, requiredKeys } = useMemo(
    () => getEffectiveFieldSets(schema, currencyChanged),
    [schema, currencyChanged]
  );

  const primaryGroups = useMemo(
    () => groupFieldsByGroupe(primaryFields),
    [primaryFields]
  );
  const advancedGroups = useMemo(
    () => groupFieldsByGroupe(advancedFields),
    [advancedFields]
  );

  const handleFieldChange = (field: ChampFiche, nextVal: string | boolean) => {
    setFieldErrors((prev) => {
      if (!(field.cle in prev)) return prev;
      const copy = { ...prev };
      delete copy[field.cle];
      return copy;
    });
    setSubmitError(null);

    if (field.cle === 'monnaie') {
      const nextCurr = String(nextVal);
      const isBackToDefault = nextCurr === defaultCurrency;
      setFieldErrors((prevErrs) => {
        let changed = false;
        const nextErrs = { ...prevErrs };
        for (const f of schema) {
          if (isPriceChamp(f) && f.cle in nextErrs) {
            delete nextErrs[f.cle];
            changed = true;
          }
        }
        return changed ? nextErrs : prevErrs;
      });
      setValues((prev) => {
        const next: Record<string, string | boolean> = { ...prev, monnaie: nextCurr };
        for (const f of schema) {
          if (!isPriceChamp(f)) continue;
          next[f.cle] = isBackToDefault ? formatDefaultAsInput(f, f.defaut) : '';
        }
        return next;
      });
      return;
    }

    setValues((prev) => ({ ...prev, [field.cle]: nextVal }));
  };

  const handleReviewSummary = (e: EvenementFormulaire) => {
    e.preventDefault();
    setSubmitError(null);
    setTimeoutNotice(null);
    setMismatches([]);

    const { errors } = validateFicheForm(schema, values, requiredKeys);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setSubmitError('Corrigez les champs en erreur avant de continuer.');
      const hasAdvErr = advancedFields.some((f) => Boolean(errors[f.cle]));
      if (hasAdvErr) setShowAdvanced(true);
      return;
    }
    setShowSummary(true);
  };

  const processCreatedBassin = (
    created: ResumeBassin,
    sentPayload: Record<string, unknown>
  ) => {
    const diffs = compareSentAndReceivedFiche(
      sentPayload,
      (created.fiche ?? {}) as Record<string, unknown>,
      schema
    );
    setMismatches(diffs);
    onCreatedBassin(created);
    if (diffs.length > 0) {
      setSubmitError(
        'Le bassin a été enregistré sur le serveur mais certaines valeurs reçues diffèrent de votre saisie.'
      );
      return;
    }
    lastProgressionRef.current = created.plan?.progression ?? null;
    stagnationCountRef.current = 0;
    setPlanStagnant(false);
    setCreatedBassin(created);
  };

  const handleConfirmCreate = async () => {
    if (submitting) return;
    if (!apiConfig.accessCode) {
      setSubmitError('La création de bassin demande du réseau et une connexion active. Votre saisie reste conservée.');
      return;
    }

    const { errors, payload } = validateFicheForm(schema, values, requiredKeys);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setShowSummary(false);
      setSubmitError('Corrigez les champs en erreur avant d’envoyer.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setTimeoutNotice(null);
    setMismatches([]);

    try {
      const created = await creerBassin(payload, {
        baseUrl: apiConfig.baseUrl,
        token: apiConfig.accessCode,
      });
      processCreatedBassin(created, payload);
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        // En cas de dépassement du délai de 15 s / coupure : relire GET /api/bassins avant de proposer un nouvel envoi
        try {
          const allBassins = await getBassins(true, {
            baseUrl: apiConfig.baseUrl,
            token: apiConfig.accessCode,
          });
          const expectedNom = String(payload.nom ?? '').trim();
          const existingOnServer = allBassins.find(
            (b) => !b.archive_le && b.nom.trim() === expectedNom
          );
          if (existingOnServer) {
            setTimeoutNotice(
              `Le délai d’attente a été dépassé, mais le bassin «\u00A0${existingOnServer.nom}\u00A0» existe déjà sur le serveur.`
            );
            processCreatedBassin(existingOnServer, payload);
            return;
          }
          setSubmitError(
            'Serveur injoignable ou délai dépassé (15 s). Vérification effectuée : ce bassin n’a pas encore été créé, vos valeurs sont conservées et vous pouvez réessayer.'
          );
        } catch {
          setSubmitError(
            'Serveur injoignable (création impossible hors ligne). Votre brouillon est conservé sur cet écran : vérifiez la liste des bassins au retour du réseau avant de renvoyer.'
          );
        }
        return;
      }

      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Impossible de créer le bassin sur le serveur.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryPlan = async () => {
    if (!createdBassin || retryingPlan) return;
    setRetryingPlan(true);
    setPlanActionError(null);
    try {
      const updated = await relancerPlanBassin(createdBassin.bassin, {
        baseUrl: apiConfig.baseUrl,
        token: apiConfig.accessCode,
      });
      lastProgressionRef.current = updated.plan?.progression ?? null;
      stagnationCountRef.current = 0;
      setPlanStagnant(false);
      setCreatedBassin(updated);
      onCreatedBassin(updated);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setPlanActionError(err.message);
        try {
          const fresh = await getBassin(createdBassin.bassin, {
            baseUrl: apiConfig.baseUrl,
            token: apiConfig.accessCode,
          });
          setCreatedBassin(fresh);
          onCreatedBassin(fresh);
        } catch {
          // ignore
        }
      } else {
        setPlanActionError(
          err instanceof Error ? err.message : 'Impossible de relancer le calcul.'
        );
      }
    } finally {
      setRetryingPlan(false);
    }
  };

  const enteredFieldsForSummary = useMemo(
    () =>
      schema.filter(
        (f) =>
          PRIMARY_FICHE_KEYS.includes(f.cle as (typeof PRIMARY_FICHE_KEYS)[number]) ||
          requiredKeys.has(f.cle) ||
          !isFieldAtDefault(f, values[f.cle])
      ),
    [schema, requiredKeys, values]
  );

  const defaultFieldsForSummary = useMemo(
    () =>
      schema.filter(
        (f) =>
          !PRIMARY_FICHE_KEYS.includes(f.cle as (typeof PRIMARY_FICHE_KEYS)[number]) &&
          !requiredKeys.has(f.cle) &&
          isFieldAtDefault(f, values[f.cle])
      ),
    [schema, requiredKeys, values]
  );

  const renderFieldInput = (field: ChampFiche) => {
    const val = values[field.cle];
    const err = fieldErrors[field.cle];
    const isRequired = requiredKeys.has(field.cle);
    const inputId = `fiche-${field.cle}`;

    if (field.type === 'booleen') {
      return (
        <Div key={field.cle} className="flex flex-col gap-1 py-1">
          <Label
            htmlFor={inputId}
            className="min-h-[44px] flex items-center justify-between gap-3 rounded-2xl border border-hairline-strong bg-canvas px-4 py-2 cursor-pointer"
          >
            <Span className="text-sm font-medium text-ink">
              {field.libelle}
              {field.unite ? ` (${field.unite})` : ''}
            </Span>
            <Input
              id={inputId}
              type="checkbox"
              checked={Boolean(val)}
              onChange={(e) => handleFieldChange(field, e.target.checked)}
              className="w-5 h-5 accent-biofloc shrink-0"
            />
          </Label>
          {field.aide && <P className="text-xs text-ink-soft px-1">{field.aide}</P>}
          {err && (
            <P role="alert" className="text-xs font-medium text-danger px-1">
              {err}
            </P>
          )}
        </Div>
      );
    }

    if (field.type === 'choix') {
      return (
        <Div key={field.cle} className="flex flex-col gap-1.5">
          <Label htmlFor={inputId} className="text-sm font-medium text-ink">
            {field.libelle}
            {isRequired && field.cle !== 'monnaie' ? ' *' : ''}
          </Label>
          <Select
            id={inputId}
            value={String(val ?? '')}
            onChange={(e) => handleFieldChange(field, e.target.value)}
            className={`min-h-[46px] rounded-2xl border bg-canvas px-4 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-biofloc ${
              err ? 'border-danger' : 'border-hairline-strong'
            }`}
          >
            {field.choix.map(([optVal, optLabel]) => (
              <Option key={optVal} value={optVal}>
                {optLabel || (optVal === '' ? 'Aucune' : optVal)}
              </Option>
            ))}
          </Select>
          {field.aide && <P className="text-xs text-ink-soft">{field.aide}</P>}
          {err && (
            <P role="alert" className="text-xs font-medium text-danger">
              {err}
            </P>
          )}
        </Div>
      );
    }

    const isNumeric = field.type === 'nombre' || field.type === 'entier';
    const hasRange =
      field.mini !== null &&
      field.mini !== undefined &&
      field.maxi !== null &&
      field.maxi !== undefined;

    return (
      <Div key={field.cle} className="flex flex-col gap-1.5">
        <Label htmlFor={inputId} className="text-sm font-medium text-ink">
          {field.libelle}
          {isRequired ? ' *' : ''}
        </Label>
        <Div
          className={`min-h-[46px] flex items-center rounded-2xl border bg-canvas px-4 gap-2 focus-within:ring-2 focus-within:ring-biofloc ${
            err ? 'border-2 border-danger' : 'border-hairline-strong'
          }`}
        >
          <Input
            id={inputId}
            type={field.type === 'date' ? 'date' : 'text'}
            inputMode={
              field.type === 'entier'
                ? 'numeric'
                : field.type === 'nombre'
                ? 'decimal'
                : undefined
            }
            maxLength={field.cle === 'nom' ? 60 : undefined}
            value={typeof val === 'string' ? val : String(val ?? '')}
            onChange={(e) => handleFieldChange(field, e.target.value)}
            aria-invalid={Boolean(err)}
            className="w-full border-0 bg-transparent p-0 font-mono text-sm text-ink tabular-nums focus:outline-none"
          />
          {field.unite && (
            <Span className="text-xs text-ink-soft shrink-0">{field.unite}</Span>
          )}
        </Div>
        {(field.aide || (isNumeric && hasRange)) && (
          <P className="text-xs text-ink-soft leading-snug">
            {field.aide}
            {field.aide && isNumeric && hasRange ? ' · ' : ''}
            {isNumeric && hasRange ? `Plage : ${field.mini} à ${field.maxi}` : ''}
          </P>
        )}
        {err && (
          <P role="alert" className="text-xs font-medium text-danger leading-snug">
            {err}
          </P>
        )}
      </Div>
    );
  };

  const planStatut = createdBassin?.plan?.statut ?? null;
  const planProgress = createdBassin?.plan?.progression;
  const planProgressPct =
    typeof planProgress === 'number' && Number.isFinite(planProgress)
      ? Math.min(100, Math.max(0, Math.round(planProgress * 100)))
      : null;

  return (
    <Div className="max-w-2xl mx-auto flex flex-col gap-6 animate-stage-enter">
      <WavePageHeader
        title="Nouveau bassin"
        imageSrc={ASSETS.hdrNouveauBassin}
        onBack={onBack}
      />

      {loadingSchema ? (
        <Div className="galet-lg bg-surface surface-elevated p-8 flex items-center justify-center gap-3 text-sm text-ink-soft">
          <Loader2 className="w-5 h-5 animate-spin text-biofloc" aria-hidden="true" />
          <Span>Chargement du formulaire depuis le serveur…</Span>
        </Div>
      ) : schemaError && schema.length === 0 ? (
        <Div className="galet-lg bg-surface surface-elevated p-6 flex flex-col gap-4">
          <P role="alert" className="text-sm font-medium text-danger leading-relaxed">
            ■ {schemaError}
          </P>
          <P className="text-xs text-ink-soft">
            La création d’un bassin nécessite du réseau pour contacter le serveur et lancer le calcul du plan.
          </P>
          <Div className="flex flex-wrap gap-3">
            {isConnected && (
              <Button
                type="button"
                onClick={() => void loadSchema()}
                className="min-h-[44px] rounded-full bg-biofloc text-white px-5 text-sm font-semibold inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <Span>Réessayer</Span>
              </Button>
            )}
            <Button
              type="button"
              onClick={onBack}
              className="min-h-[44px] rounded-full border border-hairline-strong bg-canvas text-ink px-5 text-sm font-semibold"
            >
              Retour
            </Button>
          </Div>
        </Div>
      ) : mismatches.length > 0 ? (
        <Div className="galet-lg bg-surface surface-elevated border-2 border-danger p-6 flex flex-col gap-4">
          <Div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-danger shrink-0 mt-0.5" aria-hidden="true" />
            <Div className="flex flex-col gap-1">
              <H2 className="font-headline font-semibold text-lg text-danger">
                Écart détecté avec la fiche enregistrée sur le serveur
              </H2>
              <P className="text-sm text-ink-soft">
                Certaines valeurs reçues dans la fiche du serveur ne correspondent pas à votre saisie :
              </P>
            </Div>
          </Div>

          <Div className="divide-y divide-hairline rounded-xl border border-hairline bg-canvas px-4">
            {mismatches.map((m) => (
              <Div key={m.cle} className="py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <Span className="font-semibold text-ink">
                  {m.libelle} (<Span className="font-mono">{m.cle}</Span>)
                </Span>
                <Span className="font-mono text-ink-soft">
                  Envoyé : <Strong className="text-ink">{String(m.sent)}</Strong> · Reçu :{' '}
                  <Strong className="text-danger">{String(m.received ?? 'absent')}</Strong>
                </Span>
              </Div>
            ))}
          </Div>

          <Button
            type="button"
            onClick={onBack}
            className="self-start min-h-[44px] rounded-full border border-ink bg-surface text-ink px-5 text-sm font-semibold"
          >
            Revenir aux bassins
          </Button>
        </Div>
      ) : createdBassin ? (
        <Div className="galet-lg bg-surface surface-elevated p-6 flex flex-col gap-5">
          {timeoutNotice && (
            <P role="status" className="text-xs font-medium text-warn bg-warn-soft/50 rounded-xl px-4 py-2.5">
              ▲ {timeoutNotice}
            </P>
          )}

          <Div className="flex items-start gap-3">
            <Span
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                planStatut === 'echec'
                  ? 'bg-danger-soft text-danger'
                  : 'bg-biofloc-soft text-biofloc'
              }`}
            >
              {planStatut === 'calcul' ? (
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              ) : planStatut === 'echec' ? (
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Check className="w-5 h-5" aria-hidden="true" />
              )}
            </Span>
            <Div className="flex flex-col gap-1 min-w-0">
              <H2 className="font-headline font-semibold text-xl text-ink">
                {createdBassin.nom} enregistré
              </H2>
              <P className="text-xs font-mono text-ink-soft">
                Identifiant serveur : {createdBassin.bassin}
              </P>
            </Div>
          </Div>

          {planStatut === 'calcul' && (
            <Div className="rounded-2xl bg-canvas border border-hairline p-4 flex flex-col gap-2.5">
              <Div className="flex items-center justify-between gap-2 text-sm">
                <Span className="font-semibold text-ink">Calcul du plan en cours…</Span>
                <Span className="font-mono text-xs text-biofloc tabular-nums">
                  {planProgressPct !== null ? `${planProgressPct} %` : 'En attente'}
                </Span>
              </Div>
              {planProgressPct !== null && (
                <Div className="w-full h-2 rounded-full bg-surface-high overflow-hidden">
                  <Div
                    className="h-full bg-biofloc transition-all duration-300"
                    style={{ width: `${planProgressPct}%` }}
                  />
                </Div>
              )}
              {planStagnant && (
                <P role="status" className="text-xs text-warn leading-snug">
                  Le statut reste en «{'\u00A0'}calcul{'\u00A0'}» sans avancer : le programme de calcul du serveur est peut-être arrêté.
                </P>
              )}
            </Div>
          )}

          {planStatut === 'pret' && (
            <Div className="rounded-2xl bg-biofloc-soft/50 border border-biofloc/30 p-4 text-sm text-ink">
              Le plan de référence est prêt. Vous pouvez consulter la journée de{' '}
              <Strong>{createdBassin.nom}</Strong>.
            </Div>
          )}

          {planStatut === 'echec' && (
            <Div className="rounded-2xl bg-danger-soft/50 border border-danger/30 p-4 flex flex-col gap-3">
              <P className="text-sm font-semibold text-danger">
                Échec du calcul du plan
              </P>
              <P className="text-xs text-ink leading-relaxed">
                {createdBassin.plan?.message || 'Erreur signalée par le serveur.'}
              </P>
              {planActionError && (
                <P role="alert" className="text-xs font-medium text-danger">
                  ■ {planActionError}
                </P>
              )}
              <Div>
                <Button
                  type="button"
                  disabled={retryingPlan}
                  onClick={() => void handleRetryPlan()}
                  className="min-h-[44px] rounded-full bg-accent hover:bg-accent-hover disabled:opacity-60 text-white px-5 text-xs font-semibold inline-flex items-center gap-2"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${retryingPlan ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <Span>Relancer</Span>
                </Button>
              </Div>
            </Div>
          )}

          <Div className="flex flex-wrap gap-3">
            {onOpenJournee && (
              <Button
                type="button"
                onClick={() => onOpenJournee(createdBassin.bassin)}
                className="min-h-[46px] rounded-full bg-biofloc text-white px-6 text-sm font-semibold"
              >
                Voir la journée
              </Button>
            )}
            <Button
              type="button"
              onClick={onBack}
              className="min-h-[46px] rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted px-6 text-sm font-semibold"
            >
              Retour au tableau de bord
            </Button>
          </Div>
        </Div>
      ) : showSummary ? (
        <Div className="galet-lg bg-surface surface-elevated p-5 sm:p-6 flex flex-col gap-5">
          <Div className="flex items-center gap-3">
            <Span className="w-10 h-10 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            </Span>
            <Div>
              <H2 className="font-headline font-semibold text-xl text-ink">
                Résumé avant création
              </H2>
              <P className="text-xs text-ink-soft">
                Vérifiez vos saisies et les réglages laissés par défaut.
              </P>
            </Div>
          </Div>

          <Div className="flex flex-col gap-2">
            <H3 className="text-xs font-semibold text-ink-soft">
              Valeurs saisies
            </H3>
            <Div className="rounded-2xl border border-hairline bg-canvas divide-y divide-hairline px-4">
              {enteredFieldsForSummary.map((field) => (
                <Div
                  key={field.cle}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <Span className="text-ink-soft">{field.libelle}</Span>
                  <Span className="font-mono font-semibold text-ink tabular-nums text-right">
                    {formatSummaryValue(field, values[field.cle])}
                  </Span>
                </Div>
              ))}
            </Div>
          </Div>

          {defaultFieldsForSummary.length > 0 && (
            <Div className="flex flex-col gap-2">
              <H3 className="text-xs font-semibold text-ink-soft">
                Valeurs laissées par défaut ({defaultFieldsForSummary.length})
              </H3>
              <Div className="rounded-2xl border border-hairline bg-canvas divide-y divide-hairline px-4">
                {defaultFieldsForSummary.map((field) => (
                  <Div
                    key={field.cle}
                    className="py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <Span className="text-ink-soft">{field.libelle}</Span>
                    <Span className="font-mono text-ink tabular-nums text-right">
                      {formatSummaryValue(field, values[field.cle])}
                    </Span>
                  </Div>
                ))}
              </Div>
            </Div>
          )}

          {submitError && (
            <P role="alert" className="text-xs font-medium text-danger leading-relaxed">
              ■ {submitError}
            </P>
          )}

          <Div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              disabled={submitting}
              onClick={() => {
                setSubmitError(null);
                setShowSummary(false);
              }}
              className="min-h-[48px] rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted disabled:opacity-50 text-sm font-semibold"
            >
              Modifier
            </Button>
            <Button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmCreate()}
              className="min-h-[48px] rounded-full bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <Span>{submitting ? 'Création…' : 'Créer le bassin'}</Span>
            </Button>
          </Div>
        </Div>
      ) : (
        <Form onSubmit={handleReviewSummary} className="flex flex-col gap-5">
          {currencyChanged && (
            <Div className="rounded-2xl border border-warn/50 bg-warn-soft/50 px-4 py-3 text-xs text-ink leading-relaxed">
              ▲ Monnaie modifiée ({String(values.monnaie || 'Aucune')}) : aucune conversion n’est faite. Saisissez chaque prix dans cette monnaie (0 accepté).
            </Div>
          )}

          <Div className="galet-lg bg-surface surface-elevated p-5 sm:p-6 flex flex-col gap-5">
            {primaryGroups.map((grp) => (
              <Fieldset key={grp.groupe} className="flex flex-col gap-3">
                <Legend className="text-xs font-semibold text-biofloc -mb-2">
                  {grp.groupe}
                </Legend>
                <Div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {grp.fields.map(renderFieldInput)}
                </Div>
              </Fieldset>
            ))}
          </Div>

          {advancedFields.length > 0 && (
            <Div className="galet-lg bg-surface surface-elevated overflow-hidden">
              <Button
                type="button"
                aria-expanded={showAdvanced}
                onClick={() => setShowAdvanced((v) => !v)}
                className="w-full min-h-[54px] px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-surface-muted transition-colors"
              >
                <Div>
                  <Span className="font-headline font-semibold text-base text-ink">
                    Réglages avancés ({advancedFields.length})
                  </Span>
                  <P className="text-xs text-ink-soft">
                    Préremplis par défaut depuis le serveur
                  </P>
                </Div>
                {showAdvanced ? (
                  <ChevronUp className="w-5 h-5 text-ink-soft shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-ink-soft shrink-0" />
                )}
              </Button>

              {showAdvanced && (
                <Div className="p-5 sm:p-6 pt-2 border-t border-hairline flex flex-col gap-5">
                  {advancedGroups.map((grp) => (
                    <Fieldset key={grp.groupe} className="flex flex-col gap-3">
                      <Legend className="text-xs font-semibold text-ink-soft -mb-2">
                        {grp.groupe}
                      </Legend>
                      <Div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {grp.fields.map(renderFieldInput)}
                      </Div>
                    </Fieldset>
                  ))}
                </Div>
              )}
            </Div>
          )}

          {submitError && (
            <P role="alert" className="text-xs font-medium text-danger px-1 leading-relaxed">
              ■ {submitError}
            </P>
          )}

          <Div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              onClick={onBack}
              className="min-h-[48px] rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted text-sm font-semibold"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              className="min-h-[48px] rounded-full bg-accent hover:bg-accent-hover text-white text-sm font-semibold"
            >
              Vérifier le résumé
            </Button>
          </Div>
        </Form>
      )}
    </Div>
  );
}
