import { Button, Dd, Div, Dl, Dt, H2, H3, P, Section, Span } from '../../ui/balises';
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
    <Section
      aria-labelledby="titre-marges"
      className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-3"
    >
      <H2 id="titre-marges" className="font-headline font-semibold text-lg text-ink">
        {resume.libelle_marge || 'Marge'}
      </H2>
      <Dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {connus.map(([nom, v]) => (
          <Div key={nom} className="flex sm:flex-col items-baseline sm:items-start justify-between gap-1">
            <Dt className="text-sm sm:text-xs text-ink-soft">{nom}</Dt>
            <Dd
              className={`font-mono text-xl font-semibold tabular-nums ${v < 0 ? 'text-danger' : 'text-ink'}`}
            >
              {nombreFr(v)}
              {resume.monnaie && <Span className="text-sm font-medium"> {resume.monnaie}</Span>}
            </Dd>
          </Div>
        ))}
      </Dl>
      {typeof m?.prudent === 'number' && resume.marges_texte && (
        <P className="text-xs text-ink-soft leading-relaxed">{resume.marges_texte}</P>
      )}
    </Section>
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
    <Section aria-labelledby="titre-a-savoir" className="flex flex-col gap-3">
      <H2 id="titre-a-savoir" className="font-headline font-semibold text-lg text-ink">
        À savoir avant de suivre ce plan
      </H2>
      {echec && !lu && (
        <P role="alert" className="rounded-2xl border border-warn bg-warn-soft p-4 text-sm text-ink">
          Les avertissements du plan n’ont pas pu être lus : ils ont besoin du réseau.
        </P>
      )}
      {lu && recu.liste === null && (
        <P className="rounded-2xl border border-warn bg-warn-soft p-4 text-sm text-ink">
          Ce plan a été calculé avant l’ajout des avertissements : il ne dit rien des coupures de
          courant ni des coûts oubliés.
        </P>
      )}
      {importants.map((a) => (
        <Div key={a.cle} className="rounded-2xl border border-warn bg-warn-soft p-4 text-ink">
          <H3 className="text-sm font-semibold">▲ {a.titre}</H3>
          <P className="text-sm leading-relaxed mt-1">{a.texte}</P>
        </Div>
      ))}
      {autres.length > 0 && (
        <Div className="galet-lg bg-surface border border-hairline p-5 flex flex-col gap-4">
          {autres.map((a) => (
            <Div key={a.cle}>
              <H3 className="text-sm font-semibold text-ink">{a.titre}</H3>
              <P className="text-sm text-ink-soft leading-relaxed mt-0.5">{a.texte}</P>
            </Div>
          ))}
        </Div>
      )}
      <Button
        type="button"
        onClick={onOpenLimites}
        className="self-start min-h-[44px] rounded-full border border-hairline-strong bg-surface px-5 text-sm font-medium text-ink hover:bg-surface-muted"
      >
        Ce que le modèle ne sait pas
      </Button>
    </Section>
  );
}
