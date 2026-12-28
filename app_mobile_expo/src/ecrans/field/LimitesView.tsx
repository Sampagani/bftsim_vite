import { Button, Div, H1, H2, Li, P, Ul } from '../../ui/balises';
import { ChevronLeft } from '../../ui/icones';
// Copie de `app-mobile/src/lib/limites.json` (bftsim3), écrit à partir de `bftsim3/limites.py`.
import limites from '../../data/limites.json';

/** « Ce que le modèle ne sait pas » : même texte que l'app mobile et le tableau de bord. */
export function LimitesView({ onBack }: { onBack: () => void }) {
  return (
    <Div className="max-w-2xl mx-auto flex flex-col gap-5 animate-stage-enter">
      <Div className="flex items-center gap-3">
        <Button
          type="button"
          onClick={onBack}
          aria-label="Retour"
          className="w-11 h-11 rounded-full border border-hairline-strong bg-surface text-ink hover:bg-surface-muted flex items-center justify-center shrink-0"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </Button>
        <H1 className="font-headline font-semibold text-2xl sm:text-3xl text-ink">
          Ce que le modèle ne sait pas
        </H1>
      </Div>
      <P className="text-sm text-ink-soft">À lire avant de décider avec un chiffre du plan.</P>
      <Ul className="flex flex-col gap-3">
        {limites.map((l) => (
          <Li key={l.titre} className="galet-md bg-surface border border-hairline p-4 sm:p-5">
            <H2 className="text-sm font-semibold text-ink">{l.titre}</H2>
            <P className="text-sm text-ink-soft leading-relaxed mt-1">{l.texte}</P>
          </Li>
        ))}
      </Ul>
    </Div>
  );
}
