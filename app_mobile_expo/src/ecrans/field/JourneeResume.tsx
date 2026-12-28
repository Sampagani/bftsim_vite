import { Div, H2, Li, P, Section, Span, Strong, Table, Tbody, Td, Th, Thead, Tr, Ul } from '../../ui/balises';
import { Details } from '../../ui/controles';
import { AlertTriangle, Loader2 } from '../../ui/icones';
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
      <P
        role="status"
        className="rounded-2xl border border-hairline bg-surface p-4 text-sm text-ink-soft leading-relaxed"
      >
        La journée de ce bassin n’est pas encore sur ce téléphone. Elle s’affichera dès que le
        serveur répondra.
      </P>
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
    <Div className="flex flex-col gap-4">
      {statut === 'calcul' && (
        <Div
          role="status"
          className="rounded-2xl border border-hairline bg-surface p-4 flex items-start gap-3 text-sm text-ink"
        >
          <Loader2 className="w-5 h-5 text-biofloc animate-spin shrink-0" aria-hidden="true" />
          <Span>
            <Strong className="font-semibold">Plan en calcul{pct !== null ? ` : ${pct} %` : ''}.</Strong>{' '}
            Les quantités du jour s’afficheront à la fin du calcul. Vous pouvez déjà saisir vos
            relevés.
          </Span>
        </Div>
      )}

      {statut === 'echec' && (
        <Div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger/10 p-4 flex items-start gap-3 text-sm text-ink"
        >
          <AlertTriangle className="w-5 h-5 text-danger shrink-0" aria-hidden="true" />
          <Span>
            <Strong className="font-semibold text-danger">Le calcul du plan a échoué.</Strong>{' '}
            {journee.plan?.message || bassin.plan?.message || 'Le serveur n’a pas donné de raison.'}{' '}
            Aucune quantité n’est proposée aujourd’hui.
          </Span>
        </Div>
      )}

      {statut === null && (
        <P role="status" className="rounded-2xl border border-hairline bg-surface p-4 text-sm text-ink-soft">
          Ce bassin n’a pas de plan sur le serveur : aucune quantité n’est proposée.
        </P>
      )}

      {journee.hors_cycle && (
        <P role="status" className="rounded-2xl border border-warn bg-warn-soft p-4 text-sm text-ink">
          Jour {journee.j} : en dehors du cycle prévu ({journee.duree_d} jours). Pas de consigne.
        </P>
      )}

      {c && (
        <Section className="galet-lg bg-surface border border-hairline p-5 sm:p-6 flex flex-col gap-4">
          <H2 className="font-headline font-semibold text-lg text-ink">À donner aujourd’hui</H2>
          <Div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <Div className="flex flex-col">
              <Span className="text-xs text-ink-soft">Aliment</Span>
              <Span className="font-mono text-3xl font-semibold text-ink tabular-nums">
                {nombreFr(c.aliment_kg)} <Span className="text-base font-medium">kg</Span>
              </Span>
              <Span className="text-xs text-ink-soft">
                {c.repas} repas de {nombreFr(c.aliment_par_repas_kg)} kg
                {c.heures_repas.length > 0 ? ` : ${c.heures_repas.join(', ')}` : ''}
              </Span>
            </Div>
            {apports.map((a) => (
              <Div key={a.cle} className="flex flex-col">
                <Span className="text-xs text-ink-soft">
                  {a.libelle}
                  {a.cle === 'carbone_kg' && c.carbone_source ? ` (${c.carbone_source})` : ''}
                </Span>
                <Span className="font-mono text-xl font-semibold text-ink tabular-nums">
                  {nombreFr(c[a.cle] as number)}{' '}
                  <Span className="text-sm font-medium">{a.unite}</Span>
                </Span>
              </Div>
            ))}
          </Div>
        </Section>
      )}

      {journee.rappels.length > 0 && (
        <Ul className="rounded-2xl bg-biofloc-soft p-4 flex flex-col gap-1 text-sm text-ink">
          {journee.rappels.map((r) => (
            <Li key={r}>{r}</Li>
          ))}
        </Ul>
      )}

      {cles.length > 0 && (
        <Details resume="Prévu et mesuré aujourd’hui" className="galet-lg bg-surface border border-hairline p-5 sm:p-6">
          <Table className="mt-3 w-full text-sm text-ink">
            <Thead>
              <Tr className="text-xs text-ink-soft text-right">
                <Th className="py-2 text-left font-medium">Grandeur</Th>
                <Th className="py-2 font-medium">Prévu</Th>
                <Th className="py-2 font-medium">Mesuré</Th>
              </Tr>
            </Thead>
            <Tbody className="divide-y divide-hairline">
              {cles.map((k) => {
                const [nom, unite] = libelle(k);
                return (
                  <Tr key={k} className="text-right">
                    <Th className="py-2 text-left font-medium">
                      {nom} {unite && <Span className="text-xs text-ink-faint">{unite}</Span>}
                    </Th>
                    <Td className="py-2 font-mono tabular-nums">{valeur(journee.prevu?.[k])}</Td>
                    <Td className="py-2 font-mono tabular-nums">{valeur(journee.saisi?.[k])}</Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </Details>
      )}
    </Div>
  );
}

