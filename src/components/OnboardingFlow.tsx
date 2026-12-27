import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Calculator, KeyRound, Loader2, Server, WifiOff } from 'lucide-react';
import { ASSETS } from '../data/assets';
import type { AuthMode } from '../data/biofloc';
import {
  loadApiConfig,
  saveApiConfig,
  verifyAndConnectFarmCode,
  type ApiMoiResponse,
} from '../services/api';
import { BrandMark } from './BrandMark';
import { SafeImage } from './SafeImage';

interface OnboardingFlowProps {
  step: number;
  onChangeStep: (step: number) => void;
  onOpenTssCalculator: () => void;
  onOpenAmmoniaProtocol: () => void;
  onAuthenticate: (
    mode: AuthMode,
    serverSession?: { baseUrl: string; accessCode: string; moi: ApiMoiResponse }
  ) => void;
}

export function OnboardingFlow({
  step,
  onChangeStep,
  onOpenTssCalculator,
  onOpenAmmoniaProtocol,
  onAuthenticate,
}: OnboardingFlowProps) {
  const initialCfg = loadApiConfig();
  const [farmCode, setFarmCode] = useState(initialCfg.accessCode);
  const [serverUrl, setServerUrl] = useState(initialCfg.baseUrl);
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleFarmCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = farmCode.trim();
    if (!trimmedCode) {
      setAuthError('Saisissez votre code d’accès éleveur pour vous connecter.');
      return;
    }
    setAuthError(null);
    setConnecting(true);
    try {
      const { moi, normalizedUrl } = await verifyAndConnectFarmCode(trimmedCode, serverUrl);
      const nextCfg = {
        ...loadApiConfig(),
        baseUrl: normalizedUrl,
        accessCode: trimmedCode,
        farmId: moi.ferme_id,
        farmName: moi.ferme,
        userName: moi.nom ?? '',
      };
      setServerUrl(normalizedUrl);
      saveApiConfig(nextCfg);
      onAuthenticate('farm_code', {
        baseUrl: normalizedUrl,
        accessCode: trimmedCode,
        moi,
      });
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Connexion impossible. Vérifiez le code et l’adresse du serveur.'
      );
    } finally {
      setConnecting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' && step < 3) {
        onChangeStep(step + 1);
      } else if (e.key === 'ArrowLeft' && step > 0) {
        onChangeStep(step - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, onChangeStep]);

  const progressDots = (
    <div className="flex items-center gap-2" role="tablist" aria-label="Progression de l’accueil">
      {[0, 1, 2].map((idx) => (
        <button
          key={idx}
          type="button"
          role="tab"
          aria-selected={step === idx}
          aria-label={`Étape ${idx + 1} sur 3`}
          onClick={() => onChangeStep(idx)}
          className={`h-2 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse focus-visible:ring-offset-2 focus-visible:ring-offset-fond ${
            step === idx ? 'w-6 bg-abysse' : 'w-2 bg-galet-border hover:bg-texte-doux'
          }`}
        />
      ))}
    </div>
  );

  // Screen 4: Connexion BFTSim
  if (step === 3) {
    return (
      <div className="min-h-screen bg-fond text-abysse flex flex-col justify-between">
        <div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col justify-between px-6 py-6 lg:py-10 gap-6">
          {/* Top navigation bar on auth screen */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onChangeStep(2)}
              aria-label="Revenir aux écrans d’introduction"
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full border border-galet-border bg-ecume text-abysse hover:bg-sable transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeStep(0)}
              className="text-[13px] font-medium text-texte-doux hover:text-abysse transition-colors underline-offset-4 hover:underline whitespace-nowrap"
            >
              Revoir l’introduction
            </button>
          </div>

          {/* Main 2-column responsive layout (stacks identically to Stitch on mobile) */}
          <main
            key="step-auth"
            className="animate-stage-enter my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center"
          >
            {/* Left column on desktop / Top brand + Bottom auth actions on mobile */}
            <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left gap-6">
              <div className="flex flex-col items-center lg:items-start gap-2">
                <BrandMark size="lg" className="lg:items-start lg:text-left" />
                <p className="text-sm text-texte-doux max-w-xs leading-relaxed mt-1">
                  Pilotez votre biofloc avec précision, de la simulation à la ferme.
                </p>
              </div>

              {/* Mobile photo card (shown between brand and auth buttons just like Stitch 4._Connexion_BFTSim.html) */}
              <article className="lg:hidden w-full galet-lg bg-ecume p-2 shadow-sm">
                <div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                  <SafeImage
                    src={ASSETS.farm}
                    alt="Ferme aquacole avec bassins circulaires de tilapia rouge en système biofloc"
                    className="w-full h-44 object-cover"
                  />
                </div>
              </article>

              {/* Auth Actions */}
              <div className="w-full flex flex-col gap-3">
                <form
                  onSubmit={handleFarmCodeSubmit}
                  className="galet-lg bg-ecume p-4 flex flex-col gap-3 text-left surface-elevated"
                >
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="auth-server-url"
                      className="text-xs font-semibold text-abysse inline-flex items-center gap-1.5"
                    >
                      <Server className="w-3.5 h-3.5 text-lagon" aria-hidden="true" />
                      <span>Adresse du serveur API (FastAPI)</span>
                    </label>
                    <input
                      id="auth-server-url"
                      type="text"
                      inputMode="url"
                      autoCapitalize="none"
                      autoCorrect="off"
                      value={serverUrl}
                      onChange={(e) => setServerUrl(e.target.value)}
                      placeholder="http://localhost:8000 (ou https://votre-api)"
                      className="min-h-[40px] w-full rounded-xl border border-galet-border bg-fond px-3 font-mono text-xs text-abysse focus:border-lagon focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="auth-farm-code"
                      className="text-xs font-semibold text-abysse inline-flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-lagon" aria-hidden="true" />
                      <span>Code d’accès ferme</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="auth-farm-code"
                        type="password"
                        autoComplete="off"
                        value={farmCode}
                        onChange={(e) => setFarmCode(e.target.value)}
                        placeholder="Ex. FERME-B1-..."
                        className="flex-1 min-w-0 min-h-[44px] rounded-full border border-galet-border bg-fond px-4 font-mono text-sm text-abysse focus:border-lagon focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={connecting}
                        className="min-h-[44px] rounded-full bg-braise hover:bg-braise-hover disabled:opacity-65 text-white px-5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                      >
                        {connecting ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <span>Relier</span>
                        )}
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <p role="alert" className="text-xs font-medium text-urgence leading-snug">
                      ■ {authError}
                    </p>
                  )}
                </form>

                <button
                  type="button"
                  onClick={() => onAuthenticate('google')}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-full border border-abysse bg-ecume text-abysse px-6 py-3 text-[15px] font-semibold transition-colors hover:bg-sable focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"
                    />
                    <path
                      fill="#34A853"
                      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96h-3.98v3.14C3.515 21.3 7.565 24 12.255 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.535 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62h-3.98C.745 8.24.255 10.06.255 12s.49 3.76 1.3 5.38l3.98-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0 7.565 0 3.515 2.7 1.555 6.62l3.98 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  <span className="whitespace-nowrap">Se connecter avec Google</span>
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-sable" />
                  <span className="font-mono text-[11px] uppercase text-texte-doux">OU</span>
                  <div className="h-px flex-1 bg-sable" />
                </div>

                {/* Offline Mode Galet Card */}
                <button
                  type="button"
                  onClick={() => onAuthenticate('offline')}
                  className="w-full text-left galet-lg bg-abysse text-ecume px-6 py-4 flex items-center gap-3 transition-colors hover:bg-abysse-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse focus-visible:ring-offset-2 focus-visible:ring-offset-fond"
                >
                  <span className="w-10 h-10 rounded-full bg-abysse-soft flex items-center justify-center text-floc shrink-0">
                    <WifiOff className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col">
                    <span className="text-[15px] font-semibold text-ecume">Mode hors-ligne</span>
                    <span className="text-[13px] text-ecume/80">Disponible dès la connexion</span>
                  </div>
                </button>

                <p className="text-xs text-texte-doux text-center lg:text-left pt-1">
                  Profil et données enregistrés localement et synchronisés avec votre ferme.
                </p>
              </div>
            </div>

            {/* Desktop photo showcase */}
            <div className="hidden lg:block lg:col-span-7">
              <article className="galet-lg bg-ecume p-3 shadow-sm">
                <div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                  <SafeImage
                    src={ASSETS.farm}
                    alt="Ferme aquacole avec bassins circulaires de tilapia rouge en système biofloc"
                    className="w-full h-[460px] object-cover"
                  />
                </div>
                <div className="flex items-center justify-between px-4 pt-3 pb-1 text-xs text-texte-doux">
                  <span>Ferme pilote · Tilapia rouge en biofloc</span>
                  <span className="font-mono tabular-nums">Bassin circulaire · 25 m³</span>
                </div>
              </article>
            </div>
          </main>

          {/* Footer */}
          <footer className="flex flex-col items-center text-center gap-1 pt-2">
            <span className="text-[13px] font-medium text-abysse">BFTSim Farm &amp; Academy</span>
            <span className="font-mono text-[11px] text-texte-doux">
              Aquaculture · Innovation · Réussite
            </span>
          </footer>
        </div>
      </div>
    );
  }

  // Screens 1, 2, 3 (faithful Stitch mobile column + balanced 2-column desktop frame)
  return (
    <div className="min-h-screen bg-fond text-abysse flex flex-col justify-between">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col justify-between px-6 py-6 lg:py-10 gap-6">
        {/* Top bar */}
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between min-h-[40px]">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => onChangeStep(step - 1)}
                aria-label="Étape précédente"
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full border border-galet-border bg-ecume text-abysse transition-colors hover:bg-sable focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-10" aria-hidden="true" />
            )}

            <button
              type="button"
              onClick={() => onChangeStep(3)}
              className="min-h-[36px] inline-flex items-center rounded-full border border-galet-border bg-ecume text-abysse px-4 py-1 text-[13px] font-medium transition-colors hover:bg-sable whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse"
            >
              Passer
            </button>
          </div>

          {/* Mobile brand / hero top artwork matching each Stitch screen */}
          <div className="lg:hidden flex flex-col items-center text-center">
            {step === 2 ? (
              <div className="w-64 h-44 flex items-center justify-center">
                <SafeImage
                  src={ASSETS.shield}
                  alt="Bouclier de suivi et alertes BFTSim"
                  className="w-full h-full object-contain mix-blend-multiply"
                />
              </div>
            ) : (
              <BrandMark size="lg" />
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <main
          key={`step-${step}`}
          className="animate-stage-enter my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center"
        >
          {/* Left Copy Column (Desktop) */}
          <div className="lg:col-span-5 flex flex-col gap-5 text-center lg:text-left items-center lg:items-start">
            <div className="hidden lg:block">
              <BrandMark size="md" className="items-start text-left" />
            </div>

            {step === 0 && (
              <>
                <p className="text-[13px] font-medium text-texte-doux">
                  Pilotez votre biofloc avec précision, de la simulation à la ferme.
                </p>
                <h1 className="font-headline font-semibold text-[26px] leading-[32px] lg:text-[40px] lg:leading-[46px] tracking-[-0.02em] text-abysse text-balance">
                  Anticipez votre récolte avant la mise en eau
                </h1>
                <p className="text-sm lg:text-base text-texte-doux leading-relaxed max-w-prose">
                  Estimez en quelques secondes votre biomasse finale, votre FCR et votre rentabilité.
                </p>
              </>
            )}

            {step === 1 && (
              <>
                <h1 className="font-headline font-semibold text-[26px] leading-[32px] lg:text-[40px] lg:leading-[46px] tracking-[-0.02em] text-abysse text-balance">
                  Apprenez en pratiquant chaque jour
                </h1>
                <p className="text-sm lg:text-base text-texte-doux leading-relaxed max-w-prose">
                  Observez l’eau, faites vos propres calculs à partir des formules et voyez comment votre bassin réagit.
                </p>
              </>
            )}

            {step === 2 && (
              <>
                <div className="hidden lg:flex w-40 h-28 items-center justify-start">
                  <SafeImage
                    src={ASSETS.shield}
                    alt="Bouclier de suivi et alertes BFTSim"
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </div>
                <h1 className="font-headline font-semibold text-[26px] leading-[32px] lg:text-[40px] lg:leading-[46px] tracking-[-0.02em] text-abysse text-balance">
                  Zéro oubli, zéro mauvaise surprise
                </h1>
                <p className="text-sm lg:text-base text-texte-doux leading-relaxed max-w-prose">
                  Suivez vos routines quotidiennes et réagissez vite face aux pics d’ammoniac ou de nitrites.
                </p>
              </>
            )}

            {/* Desktop Footer Navigation inline inside left column */}
            <div className="hidden lg:flex flex-col items-start gap-5 w-full pt-4">
              {progressDots}
              <button
                type="button"
                onClick={() => onChangeStep(step + 1)}
                className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full px-8 py-3 text-[15px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse focus-visible:ring-offset-2 focus-visible:ring-offset-fond ${
                  step === 2
                    ? 'bg-braise hover:bg-braise-hover text-white'
                    : 'bg-abysse hover:bg-abysse-soft text-ecume'
                }`}
              >
                <span>{step === 2 ? 'Commencer' : 'Suivant'}</span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right Visual Column (Faithful Stitch Galet Cards) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {step === 0 && (
              <article className="galet-lg bg-ecume p-2 lg:p-3 shadow-sm flex flex-col gap-3">
                <div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                  <SafeImage
                    src={ASSETS.harvest}
                    alt="Tilapia sautant hors d’un bassin biofloc devant une serre aquacole"
                    className="w-full h-56 lg:h-[360px] object-cover"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 px-2 lg:px-3 pb-2">
                  <div className="flex flex-col">
                    <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-texte-doux">
                      Exemple : biomasse
                    </span>
                    <span className="font-headline italic font-semibold text-[22px] lg:text-[28px] text-abysse tabular-nums">
                      680 kg
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-texte-doux">
                      Exemple : FCR
                    </span>
                    <span className="font-headline italic font-semibold text-[22px] lg:text-[28px] text-lagon tabular-nums">
                      1,32
                    </span>
                  </div>
                </div>
              </article>
            )}

            {step === 1 && (
              <>
                <article className="galet-lg bg-ecume p-2 lg:p-3 shadow-sm">
                  <div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                    <SafeImage
                      src={ASSETS.imhoff}
                      alt="Cône d’Imhoff gradué mesurant les matières en suspension (TSS) et le biofloc"
                      className="w-full h-56 lg:h-[320px] object-cover"
                    />
                  </div>
                </article>

                {/* Formula dark galet card — interactive button launches TSS Calculator! */}
                <button
                  type="button"
                  onClick={onOpenTssCalculator}
                  className="w-full text-left galet-lg bg-abysse text-ecume p-5 lg:p-6 flex items-center justify-between gap-4 hover:bg-abysse-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-braise focus-visible:ring-offset-2 focus-visible:ring-offset-fond"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-floc">
                      Formule TSS
                    </span>
                    <p className="font-headline italic font-semibold text-[20px] sm:text-[22px] lg:text-[26px] text-ecume whitespace-nowrap">
                      TSS = (P₂ − P₁) / V
                    </p>
                  </div>
                  <span className="inline-flex items-center justify-center gap-1.5 rounded-full bg-braise hover:bg-braise-hover text-white px-4 py-2 text-[13px] font-semibold shrink-0 whitespace-nowrap transition-colors">
                    <Calculator className="w-4 h-4" aria-hidden="true" />
                    <span>Calculer</span>
                  </span>
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <article className="galet-lg bg-ecume p-2 lg:p-3 shadow-sm">
                  <div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                    <SafeImage
                      src={ASSETS.controlSystem}
                      alt="Station de contrôle et sondes de qualité d’eau en bassin biofloc"
                      className="w-full h-48 lg:h-[320px] object-cover"
                    />
                  </div>
                </article>

                {/* Alert Banner — interactive! Opens Ammonia purge protocol */}
                <button
                  type="button"
                  role="alert"
                  onClick={onOpenAmmoniaProtocol}
                  className="w-full text-left flex items-center justify-between gap-3 rounded-2xl bg-urgence hover:opacity-95 text-white px-4 py-3.5 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-urgence focus-visible:ring-offset-2 focus-visible:ring-offset-fond"
                >
                  <span className="flex items-center gap-2.5 text-sm">
                    <span className="text-xs leading-none shrink-0" aria-hidden="true">■</span>
                    <span>
                      <strong className="font-semibold">Exemple d’alerte.</strong> Pic d’ammoniac : voir les étapes.
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0 opacity-85" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </main>

        {/* Mobile Footer Navigation */}
        <footer className="lg:hidden flex flex-col items-center gap-5 pt-2">
          {progressDots}
          <button
            type="button"
            onClick={() => onChangeStep(step + 1)}
            className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse focus-visible:ring-offset-2 focus-visible:ring-offset-fond ${
              step === 2
                ? 'bg-braise hover:bg-braise-hover text-white'
                : 'bg-abysse hover:bg-abysse-soft text-ecume'
            }`}
          >
            <span>{step === 2 ? 'Commencer' : 'Suivant'}</span>
            <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </footer>
      </div>
    </div>
  );
}
