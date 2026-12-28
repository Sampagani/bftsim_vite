import { useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Camera, Check, Minus, Plus, X } from 'lucide-react';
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

  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleBehavior = (label: string) => {
    setSelectedBehaviors((prev) =>
      prev.includes(label) ? prev.filter((b) => b !== label) : [...prev, label]
    );
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    if (file.size > 4 * 1024 * 1024) {
      setPhotoError(MESSAGES.errors.photoTooLarge);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      } else {
        setPhotoError(MESSAGES.errors.photoReadFailed);
      }
    };
    reader.onerror = () => {
      setPhotoError(MESSAGES.errors.photoReadFailed);
    };
    reader.readAsDataURL(file);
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
    <div className="max-w-2xl mx-auto flex flex-col gap-6 animate-stage-enter">
      <WavePageHeader
        title="Bilan du soir"
        subtitle={tankName || 'Bassin'}
        imageSrc={ASSETS.hdrBilanSoir}
        onBack={onBack}
      />

      {!hasServerBassin && (
        <div
          role="alert"
          className="w-full flex items-center gap-3 rounded-2xl bg-warn-soft border border-warn text-ink p-4"
        >
          <AlertTriangle className="w-5 h-5 text-warn shrink-0" aria-hidden="true" />
          <span className="text-sm font-medium">Sélectionnez un bassin du serveur pour saisir</span>
        </div>
      )}

      {submitted ? (
        <section
          role="status"
          aria-live="polite"
          className="galet-lg bg-surface surface-elevated p-8 flex flex-col items-center text-center gap-4"
        >
          <span className="w-14 h-14 rounded-full bg-biofloc-soft text-biofloc flex items-center justify-center">
            <Check className="w-7 h-7" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="font-headline font-semibold text-2xl text-ink">Bilan enregistré</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              {deadCountInput.trim() !== '' ? `${deadCountInput} mort${Number(deadCountInput) > 1 ? 's' : ''}` : 'Morts non comptés'} · {tankName}.
            </p>
            <p className="text-xs text-ink-soft leading-relaxed">
              Une erreur ? « Corriger » envoie un nouveau bilan : le nouveau nombre de morts
              remplace celui du jour, et les deux envois restent dans l’historique.
            </p>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="min-h-[44px] px-5 rounded-full border border-hairline-strong bg-canvas text-ink text-sm font-medium hover:bg-surface-muted transition-colors"
            >
              Corriger
            </button>
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-6 rounded-full bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors"
            >
              Retour
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Poissons morts (sans valeur préremplie) */}
          <section className="galet-lg bg-surface surface-elevated p-6 flex flex-col items-center gap-4">
            <span className="text-base font-semibold text-ink">Poissons morts aujourd’hui</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => handleAdjustDead(-1)}
                aria-label="Diminuer"
                className="w-12 h-12 rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted flex items-center justify-center transition-colors"
              >
                <Minus className="w-5 h-5" />
              </button>
              <input
                type="text"
                inputMode="numeric"
                value={deadCountInput}
                onChange={(e) => setDeadCountInput(e.target.value)}
                placeholder="0"
                aria-label="Nombre de poissons morts"
                className="w-24 min-h-[52px] text-center font-mono text-3xl font-semibold text-ink rounded-xl border border-hairline bg-canvas focus:border-biofloc focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAdjustDead(1)}
                aria-label="Augmenter"
                className="w-12 h-12 rounded-full border border-ink bg-surface text-ink hover:bg-surface-muted flex items-center justify-center transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-ink-faint">Laissez vide si vous n’avez pas compté de mortalité.</p>
          </section>

          {/* Observations & Comportement (aucun prérempli) */}
          <section className="flex flex-col gap-3">
            <h2 className="font-headline font-semibold text-lg text-ink">Comportement observé</h2>
            <div className="flex flex-wrap gap-2">
              {BEHAVIOR_OPTIONS.map((opt) => {
                const selected = selectedBehaviors.includes(opt);
                return (
                  <button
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
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Couleur de l'eau (optionnel) */}
          <section className="flex flex-col gap-3">
            <h2 className="font-headline font-semibold text-lg text-ink">Couleur de l’eau</h2>
            <div className="grid grid-cols-5 gap-2 text-center">
              {WATER_COLORS.map((wc) => {
                const selected = selectedWaterColor === wc.key;
                return (
                  <button
                    key={wc.key}
                    type="button"
                    onClick={() =>
                      setSelectedWaterColor((prev) => (prev === wc.key ? null : wc.key))
                    }
                    aria-pressed={selected}
                    className="flex flex-col items-center gap-2 focus-visible:outline-none group"
                  >
                    <span
                      className={`w-12 h-12 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 ${
                        wc.swatchClass
                      } ${
                        selected
                          ? 'ring-2 ring-offset-2 ring-offset-canvas ring-ink'
                          : 'border border-hairline-strong'
                      }`}
                    >
                      {selected && <Check className={`w-5 h-5 ${wc.checkClass}`} />}
                    </span>
                    <span
                      className={`text-xs ${
                        selected ? 'font-semibold text-ink' : 'text-ink-soft'
                      }`}
                    >
                      {wc.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Observations libres */}
          <section className="flex flex-col gap-2">
            <label htmlFor="bilan-obs" className="text-sm font-semibold text-ink">
              Observations libres
            </label>
            <textarea
              id="bilan-obs"
              rows={3}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Appétit, couleur de l'eau, activité en surface, apport particulier..."
              className="w-full rounded-2xl border border-hairline bg-canvas p-3.5 text-sm text-ink placeholder:text-ink-faint focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
            />
          </section>

          {/* Photo locale uniquement avec avertissement explicite */}
          <section className="flex flex-col gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
            {photoDataUrl ? (
              <div className="relative galet-md overflow-hidden border border-hairline bg-surface">
                <img
                  src={photoDataUrl}
                  alt="Aperçu du bassin"
                  className="w-full h-44 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl(undefined)}
                  aria-label="Retirer la photo"
                  className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[#0B2B2E]/80 text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[56px] galet-md border-2 border-dashed border-hairline-strong bg-surface hover:bg-surface-muted px-4 py-4 flex items-center justify-center gap-2 text-ink text-sm font-semibold transition-colors"
              >
                <Camera className="w-5 h-5 text-ink-soft" aria-hidden="true" />
                <span>Ajouter une photo locale</span>
              </button>
            )}
            <p className="text-xs text-ink-faint italic text-center">
              La photo reste sur ce téléphone et n’est pas transmise au serveur.
            </p>
            {photoError && (
              <p
                role="alert"
                className="flex items-start gap-1.5 text-xs font-medium text-danger leading-snug"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{photoError}</span>
              </p>
            )}
          </section>

          {submitError && (
            <p
              role="alert"
              className="flex items-start gap-1.5 text-xs font-medium text-danger leading-snug"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </p>
          )}

          {/* Bouton d'envoi */}
          <button
            type="button"
            disabled={!hasServerBassin}
            onClick={handleSend}
            className="min-h-[48px] w-full rounded-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-semibold transition-colors"
          >
            Envoyer le bilan
          </button>
        </>
      )}
    </div>
  );
}
