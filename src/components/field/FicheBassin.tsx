import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { getFicheSchema, type ApiConfig, type ChampFiche } from '../../services/api';
import { nombreFr } from './JourneeResume';

type Valeurs = Record<string, unknown>;

/** Valeur d'un champ de la fiche, en clair : libellé du choix, date française, unité. */
export function valeurFiche(champ: ChampFiche, v: unknown, monnaie: string): string {
  if (champ.type === 'booleen') return v ? 'Oui' : 'Non';
  if (champ.type === 'choix') {
    return champ.choix.find(([cle]) => cle === String(v ?? ''))?.[1] ?? String(v ?? '');
  }
  if (champ.type === 'date') {
    const [a, m, j] = String(v).slice(0, 10).split('-');
    return j ? `${j}/${m}/${a}` : String(v);
  }
  const texte = typeof v === 'number' ? nombreFr(v) : String(v ?? '');
  const prix = champ.unite.startsWith('par ') && monnaie !== '';
  return [texte, prix ? monnaie : '', champ.unite].filter(Boolean).join(' ');
}

/** Aliments par tranche de poids, copiés du responsable de la ferme à la création. */
function tranchesAliments(fiche: Valeurs): [string, string][] {
  const programme = (fiche.aliments as { programme?: unknown } | null | undefined)?.programme;
  if (!Array.isArray(programme)) return [];
  return programme.map((t: { aliment?: unknown; jusqu_a_g?: unknown }) => [
    typeof t.jusqu_a_g === 'number' ? `Jusqu’à ${nombreFr(t.jusqu_a_g)} g` : 'Jusqu’à la récolte',
    String(t.aliment ?? ''),
  ]);
}

interface FicheBassinProps {
  fiche: Valeurs;
  apiConfig: ApiConfig;
}

/** Caractéristiques du bassin : la fiche remplie à sa création, en lecture seule. */
export function FicheBassin({ fiche, apiConfig }: FicheBassinProps) {
  const [ouvert, setOuvert] = useState(false);
  const [schema, setSchema] = useState<ChampFiche[] | null>(null);
  const [echec, setEchec] = useState(false);

  useEffect(() => {
    if (!ouvert || schema) return;
    let annule = false;
    setEchec(false);
    getFicheSchema({ baseUrl: apiConfig.baseUrl, token: apiConfig.accessCode })
      .then((champs) => {
        if (!annule) setSchema(champs);
      })
      .catch(() => {
        if (!annule) setEchec(true);
      });
    return () => {
      annule = true;
    };
  }, [ouvert, schema, apiConfig.baseUrl, apiConfig.accessCode]);

  const monnaie = String(fiche.monnaie ?? '');
  const connus = (schema ?? []).filter((c) => fiche[c.cle] !== undefined && fiche[c.cle] !== null);
  const groupes = [...new Set(connus.map((c) => c.groupe))].map((nom): [string, [string, string][]] => [
    nom,
    connus.filter((c) => c.groupe === nom).map((c) => [c.libelle, valeurFiche(c, fiche[c.cle], monnaie)]),
  ]);
  const tranches = tranchesAliments(fiche);
  if (schema && tranches.length > 0) groupes.push(['Aliments par poids du poisson', tranches]);

  const court = (
    [
      ['n_poissons', 'poissons'],
      ['poids_initial_g', 'g au départ'],
      ['volume_m3', 'm³'],
      ['duree_j', 'jours'],
    ] as const
  )
    .filter(([cle]) => typeof fiche[cle] === 'number')
    .map(([cle, unite]) => `${nombreFr(fiche[cle] as number)} ${unite}`)
    .join(' · ');

  return (
    <section
      aria-labelledby="titre-fiche"
      className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="titre-fiche" className="font-headline font-semibold text-lg text-ink">
            Fiche du bassin
          </h2>
          <p className="text-sm text-ink-soft mt-0.5">{court}</p>
        </div>
        <button
          type="button"
          onClick={() => setOuvert((v) => !v)}
          aria-expanded={ouvert}
          className="self-start sm:self-auto shrink-0 min-h-[44px] rounded-full border border-hairline-strong bg-surface px-5 text-sm font-medium text-ink hover:bg-surface-muted inline-flex items-center gap-1.5"
        >
          <span>{ouvert ? 'Fermer la fiche' : 'Voir toute la fiche'}</span>
          {ouvert ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {ouvert && echec && (
        <p role="alert" className="rounded-2xl border border-warn bg-warn-soft p-4 text-sm text-ink">
          La fiche n’a pas pu être lue : elle a besoin du réseau.
        </p>
      )}
      {ouvert && !echec && !schema && <p className="text-sm text-ink-soft">Lecture du serveur…</p>}
      {ouvert && schema && (
        <div className="flex flex-col gap-6">
          <p className="text-sm text-ink-soft leading-relaxed">
            Valeurs choisies à la création. Le plan est calculé avec elles et ne change plus : pour
            essayer d’autres valeurs, créez un autre bassin.
          </p>
          {groupes.map(([nom, lignes]) => (
            <div key={nom} className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold text-ink">{nom}</h3>
              <dl className="flex flex-col">
                {lignes.map(([libelle, valeur]) => (
                  <div
                    key={libelle}
                    className="flex items-baseline justify-between gap-4 py-2 border-b border-hairline"
                  >
                    <dt className="flex-1 min-w-0 text-sm text-ink-soft">{libelle}</dt>
                    <dd className="flex-1 min-w-0 text-sm font-medium text-ink text-right tabular-nums">
                      {valeur}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
