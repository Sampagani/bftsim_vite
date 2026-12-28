import { useEffect, useState } from 'react';
import {
  getPlanBassin,
  type ApiConfig,
  type Avertissement,
  type ResumePlan,
} from '../../services/api';
import { nombreFr } from './JourneeResume';

/** Marge du plan : trois cas, ou le seul chiffre connu pour un plan plus ancien. */
export function MargesPlan({ resume }: { resume: ResumePlan }) {
  const m = resume.marges;
  const cas: [string, number | null | undefined][] =
    typeof m?.prudent === 'number'
      ? [
          ['Cas prudent', m.prudent],
          ['Cas prévu', resume.marge],
          ['Bon cas', m.bon],
        ]
      : [['Prévue', resume.marge]];
  const connus = cas.filter((c): c is [string, number] => typeof c[1] === 'number');
  if (connus.length === 0) return null;
  return (
    <section
      aria-labelledby="titre-marges"
      className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-3"
    >
      <h2 id="titre-marges" className="font-headline font-semibold text-lg text-ink">
        {resume.libelle_marge || 'Marge'}
      </h2>
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {connus.map(([nom, v]) => (
          <div key={nom} className="flex sm:flex-col items-baseline sm:items-start justify-between gap-1">
            <dt className="text-sm sm:text-xs text-ink-soft">{nom}</dt>
            <dd
              className={`font-mono text-xl font-semibold tabular-nums ${v < 0 ? 'text-danger' : 'text-ink'}`}
            >
              {nombreFr(v)}
              {resume.monnaie && <span className="text-sm font-medium"> {resume.monnaie}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {typeof m?.prudent === 'number' && resume.marges_texte && (
        <p className="text-xs text-ink-soft leading-relaxed">{resume.marges_texte}</p>
      )}
    </section>
  );
}

interface AvertissementsPlanProps {
  bassin: string;
  planId: number;
  apiConfig: ApiConfig;
  onOpenLimites: () => void;
}

/** Avertissements du plan, écrits par le serveur. */
export function AvertissementsPlan({ bassin, planId, apiConfig, onOpenLimites }: AvertissementsPlanProps) {
  const cle = `${bassin}:${planId}`;
  const [recu, setRecu] = useState<{ cle: string; liste: Avertissement[] | null } | null>(null);
  const [echec, setEchec] = useState(false);

  useEffect(() => {
    let annule = false;
    setEchec(false);
    getPlanBassin(bassin, undefined, { baseUrl: apiConfig.baseUrl, token: apiConfig.accessCode })
      .then((p) => {
        if (!annule) setRecu({ cle, liste: p?.contenu?.avertissements ?? null });
      })
      .catch(() => {
        if (!annule) setEchec(true);
      });
    return () => {
      annule = true;
    };
  }, [bassin, cle, apiConfig.baseUrl, apiConfig.accessCode]);

  const lu = recu?.cle === cle;
  const liste = (lu && recu.liste) || [];
  const importants = liste.filter((a) => a.niveau === 'important');
  const autres = liste.filter((a) => a.niveau !== 'important');

  return (
    <section aria-labelledby="titre-a-savoir" className="flex flex-col gap-3">
      <h2 id="titre-a-savoir" className="font-headline font-semibold text-lg text-ink">
        À savoir avant de suivre ce plan
      </h2>
      {echec && !lu && (
        <p role="alert" className="rounded-2xl border border-warn bg-warn-soft p-4 text-sm text-ink">
          Les avertissements du plan n’ont pas pu être lus : ils ont besoin du réseau.
        </p>
      )}
      {lu && recu.liste === null && (
        <p className="rounded-2xl border border-warn bg-warn-soft p-4 text-sm text-ink">
          Ce plan a été calculé avant l’ajout des avertissements : il ne dit rien des coupures de
          courant ni des coûts oubliés.
        </p>
      )}
      {importants.map((a) => (
        <div key={a.cle} className="rounded-2xl border border-warn bg-warn-soft p-4 text-ink">
          <h3 className="text-sm font-semibold">▲ {a.titre}</h3>
          <p className="text-sm leading-relaxed mt-1">{a.texte}</p>
        </div>
      ))}
      {autres.length > 0 && (
        <div className="galet-lg bg-surface border border-hairline p-5 flex flex-col gap-4">
          {autres.map((a) => (
            <div key={a.cle}>
              <h3 className="text-sm font-semibold text-ink">{a.titre}</h3>
              <p className="text-sm text-ink-soft leading-relaxed mt-0.5">{a.texte}</p>
            </div>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={onOpenLimites}
        className="self-start min-h-[44px] rounded-full border border-hairline-strong bg-surface px-5 text-sm font-medium text-ink hover:bg-surface-muted"
      >
        Ce que le modèle ne sait pas
      </button>
    </section>
  );
}
