import { AlertTriangle, Loader2 } from 'lucide-react';
import type { Consigne, Journee, Mesure, ResumeBassin } from '../../services/api';

/** Nombre reçu du serveur, sans zéros inutiles (2 décimales au plus, 3 sous 0,1). */
export function nombreFr(v: number): string {
  const decimales = Math.abs(v) > 0 && Math.abs(v) < 0.1 ? 3 : Math.abs(v) >= 100 ? 0 : 2;
  return v.toLocaleString('fr-FR', { maximumFractionDigits: decimales });
}

/** Quantités facultatives du plan : affichées seulement si le serveur les demande ce jour-là. */
const APPORTS: { cle: keyof Consigne; libelle: string; unite: string }[] = [
  { cle: 'carbone_kg', libelle: 'Carbone', unite: 'kg' },
  { cle: 'bicarbonate_kg', libelle: 'Bicarbonate', unite: 'kg' },
  { cle: 'purge_m3', libelle: 'Purge', unite: 'm³' },
  { cle: 'echange_m3', libelle: 'Eau neuve', unite: 'm³' },
  { cle: 'curage_boues_kg', libelle: 'Boues à curer', unite: 'kg' },
  { cle: 'sel_kg', libelle: 'Sel', unite: 'kg' },
  { cle: 'phosphore_g', libelle: 'Phosphore', unite: 'g' },
];

const LIBELLES_PREVU: Record<string, [string, string]> = {
  poids_moyen: ['Poids moyen', 'g'],
  biomasse: ['Biomasse', 'kg'],
  survie: ['Survie', '%'],
  nh3_libre: ['NH₃ libre', 'mg N/L'],
  morts: ['Morts', ''],
};

interface JourneeResumeProps {
  bassin: ResumeBassin;
  journee: Journee | null;
  schemaMap: Map<string, Mesure>;
}

export function JourneeResume({ bassin, journee, schemaMap }: JourneeResumeProps) {
  const statut = journee?.plan?.statut ?? bassin.plan?.statut ?? null;
  const progression = bassin.plan?.progression;
  const pct =
    typeof progression === 'number' && Number.isFinite(progression)
      ? Math.min(100, Math.max(0, Math.round(progression * 100)))
      : null;

  if (!journee) {
    return (
      <p
        role="status"
        className="rounded-2xl border border-hairline bg-surface p-4 text-sm text-ink-soft leading-relaxed"
      >
        La journée de ce bassin n’est pas encore sur ce téléphone. Elle s’affichera dès que le
        serveur répondra.
      </p>
    );
  }

  const c = journee.consignes ?? null;
  const apports = c
    ? APPORTS.filter((a) => typeof c[a.cle] === 'number' && (c[a.cle] as number) > 0)
    : [];
  const cles = [...new Set([...Object.keys(journee.prevu ?? {}), ...Object.keys(journee.saisi ?? {})])]
    .filter(
      (k) => typeof journee.prevu?.[k] === 'number' || typeof journee.saisi?.[k] === 'number'
    );
  const libelle = (k: string): [string, string] => {
    const spec = schemaMap.get(k);
    if (spec) return [spec.libelle, spec.unite === 'pH' ? '' : spec.unite];
    return LIBELLES_PREVU[k] ?? [k, ''];
  };
  const valeur = (v: number | null | undefined) =>
    typeof v === 'number' && Number.isFinite(v) ? nombreFr(v) : '—';

  return (
    <div className="flex flex-col gap-4">
      {statut === 'calcul' && (
        <div
          role="status"
          className="rounded-2xl border border-hairline bg-surface p-4 flex items-start gap-3 text-sm text-ink"
        >
          <Loader2 className="w-5 h-5 text-biofloc animate-spin shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold">Plan en calcul{pct !== null ? ` : ${pct} %` : ''}.</strong>{' '}
            Les quantités du jour s’afficheront à la fin du calcul. Vous pouvez déjà saisir vos
            relevés.
          </span>
        </div>
      )}

      {statut === 'echec' && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger/10 p-4 flex items-start gap-3 text-sm text-ink"
        >
          <AlertTriangle className="w-5 h-5 text-danger shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-danger">Le calcul du plan a échoué.</strong>{' '}
            {journee.plan?.message || bassin.plan?.message || 'Le serveur n’a pas donné de raison.'}{' '}
            Aucune quantité n’est proposée aujourd’hui.
          </span>
        </div>
      )}

      {statut === null && (
        <p role="status" className="rounded-2xl border border-hairline bg-surface p-4 text-sm text-ink-soft">
          Ce bassin n’a pas de plan sur le serveur : aucune quantité n’est proposée.
        </p>
      )}

      {journee.hors_cycle && (
        <p role="status" className="rounded-2xl border border-warn bg-warn-soft p-4 text-sm text-ink">
          Jour {journee.j} : en dehors du cycle prévu ({journee.duree_d} jours). Pas de consigne.
        </p>
      )}

      {c && (
        <section className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="font-headline font-semibold text-lg text-ink">À donner aujourd’hui</h2>
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <div className="flex flex-col">
              <span className="text-xs text-ink-soft">Aliment</span>
              <span className="font-mono text-3xl font-semibold text-ink tabular-nums">
                {nombreFr(c.aliment_kg)} <span className="text-base font-medium">kg</span>
              </span>
              <span className="text-xs text-ink-soft">
                {c.repas} repas de {nombreFr(c.aliment_par_repas_kg)} kg
                {c.heures_repas.length > 0 ? ` : ${c.heures_repas.join(', ')}` : ''}
              </span>
            </div>
            {apports.map((a) => (
              <div key={a.cle} className="flex flex-col">
                <span className="text-xs text-ink-soft">
                  {a.libelle}
                  {a.cle === 'carbone_kg' && c.carbone_source ? ` (${c.carbone_source})` : ''}
                </span>
                <span className="font-mono text-xl font-semibold text-ink tabular-nums">
                  {nombreFr(c[a.cle] as number)}{' '}
                  <span className="text-sm font-medium">{a.unite}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {journee.rappels.length > 0 && (
        <ul className="rounded-2xl bg-biofloc-soft p-4 flex flex-col gap-1 text-sm text-ink">
          {journee.rappels.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}

      {cles.length > 0 && (
        <details className="galet-lg bg-surface border border-hairline p-5 sm:p-6">
          <summary className="cursor-pointer font-headline font-semibold text-lg text-ink">
            Prévu et mesuré aujourd’hui
          </summary>
          <table className="mt-3 w-full text-sm text-ink">
            <thead>
              <tr className="text-xs text-ink-soft text-right">
                <th scope="col" className="py-2 text-left font-medium">Grandeur</th>
                <th scope="col" className="py-2 font-medium">Prévu</th>
                <th scope="col" className="py-2 font-medium">Mesuré</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {cles.map((k) => {
                const [nom, unite] = libelle(k);
                return (
                  <tr key={k} className="text-right">
                    <th scope="row" className="py-2 text-left font-medium">
                      {nom} {unite && <span className="text-xs text-ink-faint">{unite}</span>}
                    </th>
                    <td className="py-2 font-mono tabular-nums">{valeur(journee.prevu?.[k])}</td>
                    <td className="py-2 font-mono tabular-nums">{valeur(journee.saisi?.[k])}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}

