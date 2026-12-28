import { Button, Dd, Div, Dl, Dt, H1, P, Span } from '../../ui/balises';
import { Option, Select } from '../../ui/controles';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from '../../ui/icones';
import {
  getComparaisonBassin,
  type ApiConfig,
  type Comparaison,
  type ResumeBassin,
} from '../../services/api';
import { Courbe, type CourbeSeries } from '../ui/courbe';
import { FicheBassin } from './FicheBassin';
import { nombreFr } from './JourneeResume';
import { AvertissementsPlan, MargesPlan } from './PlanASavoir';

interface PrevuReelViewProps {
  bassin: ResumeBassin | null;
  serverBassins: ResumeBassin[];
  apiConfig: ApiConfig;
  onSelectTank: (bassinId: string) => void;
  onOpenLimites: () => void;
}

const RESUME: { cle: string; libelle: string; unite: string }[] = [
  { cle: 'poids_final_g', libelle: 'Poids final prévu', unite: 'g' },
  { cle: 'biomasse_finale_kg', libelle: 'Récolte prévue', unite: 'kg' },
  { cle: 'aliment_total_kg', libelle: 'Aliment à distribuer', unite: 'kg' },
  { cle: 'fcr', libelle: 'FCR prévu', unite: '' },
  { cle: 'survie_pct', libelle: 'Survie prévue', unite: '%' },
];

interface Grandeur {
  cle: string;
  libelle: string;
  unite: string;
  prevu: (number | null)[];
  reel: Map<number, number>;
}

export function PrevuReelView({
  bassin,
  serverBassins,
  apiConfig,
  onSelectTank,
  onOpenLimites,
}: PrevuReelViewProps) {
  // Le résultat garde l'identifiant du bassin : jamais les courbes d'un bassin sous le nom d'un autre.
  const [recu, setRecu] = useState<{ bassin: string; data: Comparaison; le: string } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);
  const [toutVoir, setToutVoir] = useState(false);
  const [essai, setEssai] = useState(0);
  const bassinId = bassin?.bassin ?? null;

  useEffect(() => {
    if (!bassinId || !apiConfig.accessCode) return;
    let annule = false;
    setChargement(true);
    setErreur(null);
    getComparaisonBassin(bassinId, {
      baseUrl: apiConfig.baseUrl,
      token: apiConfig.accessCode,
    })
      .then((data) => {
        if (annule) return;
        const le = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        setRecu({ bassin: bassinId, data, le });
      })
      .catch((e: unknown) => {
        if (!annule) {
          setErreur(e instanceof Error ? e.message : 'Comparaison impossible à lire.');
        }
      })
      .finally(() => {
        if (!annule) setChargement(false);
      });
    return () => {
      annule = true;
    };
  }, [bassinId, apiConfig.accessCode, apiConfig.baseUrl, essai]);

  const actualiser = useCallback(() => setEssai((n) => n + 1), []);
  const comp = recu && recu.bassin === bassinId ? recu.data : null;

  const grandeurs = useMemo<Grandeur[]>(() => {
    if (!comp) return [];
    const cles = new Set([...Object.keys(comp.prevu ?? {}), ...Object.keys(comp.reel ?? {})]);
    cles.delete('j');
    return [...cles].map((cle) => ({
      cle,
      libelle:
        comp.unites?.[cle]?.[0] ??
        ({ aliment_kg: 'Aliment donné', imhoff: 'Floc (cône Imhoff)' }[cle] || cle),
      unite: comp.unites?.[cle]?.[1] ?? ({ aliment_kg: 'kg', imhoff: 'mL/L' }[cle] || ''),
      prevu: Array.isArray(comp.prevu?.[cle]) ? (comp.prevu?.[cle] as (number | null)[]) : [],
      reel: new Map(
        (comp.reel?.[cle] ?? [])
          .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))
          .map((p) => [p[0], p[1]])
      ),
    }));
  }, [comp]);

  const avecMesures = grandeurs.filter((g) => g.reel.size > 0);
  const sansMesures = grandeurs.filter((g) => g.reel.size === 0);
  const statut = comp?.plan?.statut ?? null;
  const visibles = toutVoir ? [...avecMesures, ...sansMesures] : avecMesures;

  const series = (g: Grandeur): CourbeSeries[] => {
    const jours = [...g.reel.keys()];
    const fin = Math.max(g.prevu.length - 1, ...jours, 0);
    const debut = Math.min(0, ...jours);
    const xs = Array.from({ length: fin - debut + 1 }, (_, i) => debut + i);
    const dec =
      g.cle === 'nh3_libre' ? 3 : ['ph', 'tan', 'no2', 'aliment_kg'].includes(g.cle) ? 2 : 1;
    const out: CourbeSeries[] = [];
    if (g.prevu.length > 0) {
      out.push({
        id: `${g.cle}-prevu`,
        code: 'P',
        label: 'Prévu',
        unit: g.unite,
        color: 'var(--bft-lagon)',
        dashed: true,
        decimals: dec,
        points: xs.map((x) => ({ x, y: g.prevu[x] ?? null })),
      });
    }
    if (g.reel.size > 0) {
      out.push({
        id: `${g.cle}-reel`,
        code: 'M',
        label: 'Mesuré',
        unit: g.unite,
        color: 'var(--bft-braise)',
        shape: 'circle',
        decimals: dec,
        // Jour sans mesure = trou dans la courbe, jamais 0.
        points: xs.map((x) => ({ x, y: g.reel.get(x) ?? null })),
      });
    }
    return out;
  };

  const phrase = (g: Grandeur): string => {
    if (g.reel.size === 0) return 'Aucune mesure pour le moment.';
    const jour = Math.max(...g.reel.keys());
    const mesure = g.reel.get(jour) as number;
    const attendu = g.prevu[jour];
    const u = g.unite ? ` ${g.unite}` : '';
    return typeof attendu === 'number'
      ? `Dernière mesure, jour ${jour} : ${nombreFr(mesure)}${u}, pour ${nombreFr(attendu)}${u} prévu.`
      : `Dernière mesure, jour ${jour} : ${nombreFr(mesure)}${u}.`;
  };

  if (!bassin) {
    return (
      <P className="galet-lg bg-surface border border-hairline p-6 text-sm text-ink-soft">
        Aucun bassin sur cette ferme : rien à comparer.
      </P>
    );
  }

  return (
    <Div className="flex flex-col gap-6 animate-stage-enter">
      <Div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <Div>
          <Span className="font-mono text-xs text-ink-faint">Prévu et mesuré</Span>
          <H1 className="font-headline font-semibold text-2xl sm:text-3xl text-ink mt-0.5">
            {bassin.nom}
          </H1>
        </Div>
        <Div className="flex items-center gap-2 flex-wrap">
          {serverBassins.length > 1 && (
            <Select
              aria-label="Choisir le bassin à comparer"
              value={bassin.bassin}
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
            onClick={actualiser}
            disabled={chargement}
            className="min-h-[44px] rounded-full border border-hairline-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-surface-muted inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${chargement ? 'animate-spin' : ''}`} aria-hidden="true" />
            <Span>Actualiser</Span>
          </Button>
        </Div>
      </Div>

      {erreur && (
        <P role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          ■ {erreur}
          {comp ? ` Affichage de ${recu?.le}.` : ' La comparaison a besoin du réseau.'}
        </P>
      )}
      {!comp && chargement && <P className="text-sm text-ink-soft">Lecture du serveur…</P>}

      {comp && statut !== 'pret' && (
        <P role="status" className="rounded-2xl border border-warn bg-warn-soft p-4 text-sm text-ink">
          {statut === 'calcul'
            ? 'Plan en calcul : seules vos mesures s’affichent pour le moment.'
            : statut === 'echec'
            ? 'Le calcul du plan a échoué : seules vos mesures s’affichent.'
            : 'Ce bassin n’a pas de plan : seules vos mesures s’affichent.'}
        </P>
      )}

      {comp?.resume && (
        <Dl className="galet-lg bg-surface border border-hairline p-5 sm:p-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {RESUME.filter((r) => typeof comp.resume?.[r.cle] === 'number').map((r) => (
            <Div key={r.cle} className="flex flex-col">
              <Dt className="text-xs text-ink-soft">
                {/* Un plan sans les trois marges est ancien : son total est l'aliment mangé. */}
                {r.cle === 'aliment_total_kg' && !comp.resume?.marges ? 'Aliment mangé prévu' : r.libelle}
              </Dt>
              <Dd className="font-mono text-xl font-semibold text-ink tabular-nums">
                {nombreFr(comp.resume?.[r.cle] as number)}
                {r.unite && <Span className="text-sm font-medium"> {r.unite}</Span>}
              </Dd>
            </Div>
          ))}
        </Dl>
      )}

      {comp?.resume && <MargesPlan resume={comp.resume} />}
      <FicheBassin
        key={`fiche-${bassin.bassin}`}
        fiche={bassin.fiche as unknown as Record<string, unknown>}
        apiConfig={apiConfig}
      />
      {bassinId && comp?.plan && statut === 'pret' && (
        <AvertissementsPlan
          bassin={bassinId}
          planId={comp.plan.id}
          apiConfig={apiConfig}
          onOpenLimites={onOpenLimites}
        />
      )}

      {comp && avecMesures.length === 0 && (
        <P className="galet-lg bg-surface border border-hairline p-6 text-sm text-ink-soft leading-relaxed">
          Aucune mesure reçue par le serveur pour ce bassin. Saisissez un relevé dans « Ma journée » :
          il apparaîtra ici à côté du plan.
        </P>
      )}

      {visibles.length > 0 && (
        <Div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibles.map((g) => (
            <Courbe
              key={`${bassinId}-${g.cle}`}
              title={g.unite ? `${g.libelle} (${g.unite})` : g.libelle}
              summary={phrase(g)}
              series={series(g)}
              yUnit={g.unite}
              yDecimals={g.cle === 'ph' ? 1 : undefined}
              source="Serveur BFTSim"
              updatedAt={`Reçu à ${recu?.le}`}
            />
          ))}
        </Div>
      )}

      {sansMesures.length > 0 && (
        <Button
          type="button"
          onClick={() => setToutVoir((v) => !v)}
          className="self-start min-h-[44px] rounded-full border border-hairline-strong bg-surface px-5 text-sm font-medium text-ink hover:bg-surface-muted"
        >
          {toutVoir
            ? 'Montrer seulement ce que j’ai mesuré'
            : `Voir aussi les ${sansMesures.length} prévisions sans mesure`}
        </Button>
      )}
    </Div>
  );
}
