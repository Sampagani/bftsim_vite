import { Button, Div, H2, Img, Label, P, Section, Span, Textarea } from '../../ui/balises';
import { Input } from '../../ui/controles';
import { useState } from 'react';
import { choisirPhoto } from '../../photo';
import { AlertTriangle, Camera, Check, Minus, Plus, X } from '../../ui/icones';
import { ASSETS } from '../../data/assets';
import { BEHAVIOR_OPTIONS, WATER_COLORS, type WaterColorKey } from '../../data/fieldPages';
import { MESSAGES } from '../../data/messages';
import { WavePageHeader } from '../WavePageHeader';

interface BilanSoirViewProps {
  tankName: string;
  hasServerBassin: boolean;
  onBack: () => void;
  /** Lève une erreur si le bilan n'a pas été enregistré */
  onSubmitReport: (report: { morts?: number; observations?: string }) => void;
}

export function BilanSoirView({
  tankName,
  hasServerBassin,
  onBack,
  onSubmitReport,
}: BilanSoirViewProps) {
  // Aucun champ prérempli : morts démarre vide, observations démarre vide
  const [deadCountInput, setDeadCountInput] = useState<string>('');
  const [selectedBehaviors, setSelectedBehaviors] = useState<string[]>([]);
  const [selectedWaterColor, setSelectedWaterColor] = useState<WaterColorKey | null>(null);
  const [observations, setObservations] = useState<string>('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);


  const toggleBehavior = (label: string) => {
    setSelectedBehaviors((prev) =>
      prev.includes(label) ? prev.filter((b) => b !== label) : [...prev, label]
    );
  };

  const handlePhoto = async (source: 'appareil' | 'galerie') => {
    setPhotoError(null);
    const photo = await choisirPhoto(source);
    if (photo.etat === 'annule') return;
    if (photo.etat === 'refus') setPhotoError(MESSAGES.errors.photoPermission);
    else if (photo.etat === 'echec') setPhotoError(MESSAGES.errors.photoReadFailed);
    else if (photo.octets > 1024 * 1024) setPhotoError(MESSAGES.errors.photoTooLarge);
    else setPhotoDataUrl(photo.dataUrl);
  };

  const handleAdjustDead = (delta: number) => {
    const current = deadCountInput.trim() === '' ? 0 : Number(deadCountInput);
    const next = Math.max(0, (Number.isFinite(current) ? current : 0) + delta);
    setDeadCountInput(String(next));
  };

  const buildConsolidatedObservations = (): string | undefined => {
    const parts: string[] = [];
    if (selectedBehaviors.length > 0) {
      parts.push(`Comportement : ${selectedBehaviors.join(', ')}`);
    }
    if (selectedWaterColor) {
      const colorLabel = WATER_COLORS.find((w) => w.key === selectedWaterColor)?.label;
      if (colorLabel) {
        parts.push(`Eau : ${colorLabel.toLowerCase()}`);
      }
    }
    if (observations.trim()) {
      parts.push(observations.trim());
    }
    return parts.length > 0 ? parts.join('. ').slice(0, 1000) : undefined;
  };

  const handleSend = () => {
    setSubmitError(null);

    if (!hasServerBassin) {
      setSubmitError('Sélectionnez un bassin du serveur pour saisir');
      return;
    }

    let mortsNum: number | undefined = undefined;
    if (deadCountInput.trim() !== '') {
      const parsed = Number(deadCountInput.trim().replace(',', '.'));
      if (!Number.isInteger(parsed) || parsed < 0) {
        setSubmitError('Le nombre de poissons morts doit être un entier positif.');
        return;
      }
      mortsNum = parsed;
    }

    const obs = buildConsolidatedObservations();

    if (mortsNum === undefined && !obs) {
      setSubmitError('Indiquez le nombre de poissons morts ou une observation.');
      return;
    }

    try {
      onSubmitReport({
        morts: mortsNum,
        observations: obs,
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Saisie non enregistrée : mémoire du téléphone pleine.'
      );
    }
  };

  return (
    <Div className="max-w-2xl mx-auto flex flex-col gap-6 animate-stage-enter">
      <WavePageHeader
        title="Bilan du soir"
        subtitle={tankName || 'Bassin'}
        imageSrc={ASSETS.hdrBilanSoir}
        onBack={onBack}
      />

      {!hasServerBassin && (
        <Div
          role="alert"
          className="w-full flex items-center gap-3 rounded-2xl bg-warn-soft border border-warn text-ink p-4"
        >
          <AlertTriangle className="w-5 h-5 text-warn shrink-0" aria-hidden="true" />
          <Span className="text-sm font-medium">Sélectionnez un bassin du serveur pour saisir</Span>
        </Div>
      )}

      {submitted ? (
        <Section
          role="status"
          aria-live="polite"
          className="galet-lg bg-surface surface-elevated p-8 flex flex-col items-center text-center gap-4"
        >
          <Span className="w-14 h-14 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center">
            <Check className="w-7 h-7" aria-hidden="true" />
          </Span>
          <Div className="flex flex-col gap-1">
            <H2 className="font-headline font-semibold text-2xl text-ink">Bilan enregistré</H2>
            <P className="text-sm text-ink-soft leading-relaxed">
              {deadCountInput.trim() !== '' ? `${deadCountInput} mort${Number(deadCountInput) > 1 ? 's' : ''}` : 'Morts non comptés'} · {tankName}.
            </P>
            <P className="text-xs text-ink-soft leading-relaxed">
              Une erreur ? « Corriger » envoie un nouveau bilan : le nouveau nombre de morts
              remplace celui du jour, et les deux envois restent dans l’historique.
            </P>
          </Div>
          <Div className="flex items-center gap-3 pt-2">
            <Button
              type="button"
              onClick={() => setSubmitted(false)}
              className="min-h-[44px] px-5 rounded-full border border-hairline-strong bg-canvas text-ink text-sm font-medium hover:bg-surface-muted transition-colors"
            >
              Corriger
            </Button>
            <Button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-6 rounded-full bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors"
            >
              Retour
            </Button>
          </Div>
        </Section>
      ) : (
        <>
          {/* Poissons morts (sans valeur préremplie) */}
          <Section className="galet-lg bg-surface surface-elevated p-6 flex flex-col items-center gap-4">
            <Span className="text-base font-semibold text-ink">Poissons morts aujourd’hui</Span>
            <Div className="flex items-center gap-4">
              <Button
                type="button"
                onClick={() => handleAdjustDead(-1)}
                aria-label="Diminuer"
                className="w-12 h-12 rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted flex items-center justify-center transition-colors"
              >
                <Minus className="w-5 h-5" />
              </Button>
              <Input
                type="text"
                inputMode="numeric"
                value={deadCountInput}
                onChange={(e) => setDeadCountInput(e.target.value)}
                placeholder="0"
                aria-label="Nombre de poissons morts"
                className="w-24 min-h-[52px] text-center font-mono text-3xl font-semibold text-ink rounded-xl border border-hairline bg-canvas focus:border-biofloc focus:outline-none"
              />
              <Button
                type="button"
                onClick={() => handleAdjustDead(1)}
                aria-label="Augmenter"
                className="w-12 h-12 rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted flex items-center justify-center transition-colors"
              >
                <Plus className="w-5 h-5" />
              </Button>
            </Div>
            <P className="text-xs text-ink-faint">Laissez vide si vous n’avez pas compté de mortalité.</P>
          </Section>

          {/* Observations & Comportement (aucun prérempli) */}
          <Section className="flex flex-col gap-3">
            <H2 className="font-headline font-semibold text-lg text-ink">Comportement observé</H2>
            <Div className="flex flex-wrap gap-2">
              {BEHAVIOR_OPTIONS.map((opt) => {
                const selected = selectedBehaviors.includes(opt);
                return (
                  <Button
                    key={opt}
                    type="button"
                    onClick={() => toggleBehavior(opt)}
                    aria-pressed={selected}
                    className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-ink text-canvas'
                        : 'border border-hairline-strong bg-surface text-ink hover:bg-surface-muted'
                    }`}
                  >
                    {selected && <Check className="w-4 h-4 shrink-0" />}
                    <Span>{opt}</Span>
                  </Button>
                );
              })}
            </Div>
          </Section>

          {/* Couleur de l'eau (optionnel) */}
          <Section className="flex flex-col gap-3">
            <H2 className="font-headline font-semibold text-lg text-ink">Couleur de l’eau</H2>
            <Div className="grid grid-cols-5 gap-2 text-center">
              {WATER_COLORS.map((wc) => {
                const selected = selectedWaterColor === wc.key;
                return (
                  <Button
                    key={wc.key}
                    type="button"
                    onClick={() =>
                      setSelectedWaterColor((prev) => (prev === wc.key ? null : wc.key))
                    }
                    aria-pressed={selected}
                    className="flex flex-col items-center gap-2 focus-visible:outline-none group"
                  >
                    <Span
                      className={`w-12 h-12 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 ${
                        wc.swatchClass
                      } ${
                        selected
                          ? 'ring-2 ring-offset-2 ring-offset-canvas ring-ink'
                          : 'border border-hairline-strong'
                      }`}
                    >
                      {selected && <Check className={`w-5 h-5 ${wc.checkClass}`} />}
                    </Span>
                    <Span
                      className={`text-xs ${
                        selected ? 'font-semibold text-ink' : 'text-ink-soft'
                      }`}
                    >
                      {wc.label}
                    </Span>
                  </Button>
                );
              })}
            </Div>
          </Section>

          {/* Observations libres */}
          <Section className="flex flex-col gap-2">
            <Label htmlFor="bilan-obs" className="text-sm font-semibold text-ink">
              Observations libres
            </Label>
            <Textarea
              id="bilan-obs"
              rows={3}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Appétit, couleur de l'eau, activité en surface, apport particulier..."
              className="w-full rounded-2xl border border-hairline bg-canvas p-3.5 text-sm text-ink placeholder:text-ink-faint focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
            />
          </Section>

          {/* Photo locale uniquement avec avertissement explicite */}
          <Section className="flex flex-col gap-2">
            {photoDataUrl ? (
              <Div className="relative galet-md overflow-hidden border border-hairline bg-surface">
                <Img
                  src={photoDataUrl}
                  alt="Aperçu du bassin"
                  className="w-full h-44 object-cover"
                />
                <Button
                  type="button"
                  onClick={() => setPhotoDataUrl(undefined)}
                  aria-label="Retirer la photo"
                  className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[#0B2B2E]/80 text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </Button>
              </Div>
            ) : (
              <Button
                type="button"
                onClick={() => void handlePhoto('appareil')}
                className="min-h-[56px] galet-md border-2 border-dashed border-hairline-strong bg-surface hover:bg-surface-muted px-4 py-4 flex items-center justify-center gap-2 text-ink text-sm font-semibold transition-colors"
              >
                <Camera className="w-5 h-5 text-ink-soft" aria-hidden="true" />
                <Span>Ajouter une photo locale</Span>
              </Button>
            )}
            <P className="text-xs text-ink-faint italic text-center">
              La photo reste sur ce téléphone et n’est pas transmise au serveur.
            </P>
            {photoError && (
              <P
                role="alert"
                className="flex items-start gap-1.5 text-xs font-medium text-danger leading-snug"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <Span>{photoError}</Span>
              </P>
            )}
          </Section>

          {submitError && (
            <P
              role="alert"
              className="flex items-start gap-1.5 text-xs font-medium text-danger leading-snug"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <Span>{submitError}</Span>
            </P>
          )}

          {/* Bouton d'envoi */}
          <Button
            type="button"
            disabled={!hasServerBassin}
            onClick={handleSend}
            className="min-h-[48px] w-full rounded-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-semibold transition-colors"
          >
            Envoyer le bilan
          </Button>
        </>
      )}
    </Div>
  );
}
