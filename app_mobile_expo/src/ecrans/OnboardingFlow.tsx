import { Article, Button, Div, Footer, Form, H1, Header, Label, Main, P, Span, Strong } from '../ui/balises';
import { Input } from '../ui/controles';
import { Path, SvgBloc } from '../ui/svg';
import type { EvenementFormulaire } from '../ui/balises';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Calculator, KeyRound, Loader2, Server, WifiOff } from '../ui/icones';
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

  const handleFarmCodeSubmit = async (e: EvenementFormulaire) => {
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

  const progressDots = (
    <Div className="flex items-center gap-2" role="tablist" aria-label="Progression de l’accueil">
      {[0, 1, 2].map((idx) => (
        <Button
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
    </Div>
  );

  // Screen 4: Connexion BFTSim
  if (step === 3) {
    return (
      <Div className="flex-1 bg-fond text-abysse flex flex-col justify-between">
        <Div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col justify-between px-6 py-6 lg:py-10 gap-6">
          {/* Top navigation bar on auth screen */}
          <Div className="flex items-center justify-between">
            <Button
              type="button"
              onClick={() => onChangeStep(2)}
              aria-label="Revenir aux écrans d’introduction"
              className="min-w-[40px] min-h-[44px] inline-flex items-center justify-center rounded-full border border-galet-border bg-ecume text-abysse hover:bg-sable transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Button
              type="button"
              onClick={() => onChangeStep(0)}
              className="text-[13px] font-medium text-texte-doux hover:text-abysse transition-colors underline-offset-4 hover:underline whitespace-nowrap"
            >
              Revoir l’introduction
            </Button>
          </Div>

          {/* Main 2-column responsive layout (stacks identically to Stitch on mobile) */}
          <Main
            key="step-auth"
            className="animate-stage-enter my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center"
          >
            {/* Left column on desktop / Top brand + Bottom auth actions on mobile */}
            <Div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left gap-6">
              <Div className="flex flex-col items-center lg:items-start gap-2">
                <BrandMark size="lg" className="lg:items-start lg:text-left" />
                <P className="text-sm text-texte-doux max-w-xs leading-relaxed mt-1">
                  Pilotez votre biofloc avec précision, de la simulation à la ferme.
                </P>
              </Div>

              {/* Mobile photo card (shown between brand and auth buttons just like Stitch 4._Connexion_BFTSim.html) */}
              <Article className="lg:hidden w-full galet-lg bg-ecume p-2 shadow-sm">
                <Div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                  <SafeImage
                    src={ASSETS.farm}
                    alt="Ferme aquacole avec bassins circulaires de tilapia rouge en système biofloc"
                    className="w-full h-44 object-cover"
                  />
                </Div>
              </Article>

              {/* Auth Actions */}
              <Div className="w-full flex flex-col gap-3">
                <Form
                  onSubmit={handleFarmCodeSubmit}
                  className="galet-lg bg-ecume p-4 flex flex-col gap-3 text-left surface-elevated"
                >
                  <Div className="flex flex-col gap-1">
                    <Label
                      htmlFor="auth-server-url"
                      className="text-xs font-semibold text-abysse inline-flex items-center gap-1.5"
                    >
                      <Server className="w-3.5 h-3.5 text-lagon" aria-hidden="true" />
                      <Span>Adresse du serveur API (FastAPI)</Span>
                    </Label>
                    <Input
                      id="auth-server-url"
                      type="text"
                      inputMode="url"
                      autoCapitalize="none"
                      autoCorrect="off"
                      value={serverUrl}
                      onChange={(e) => setServerUrl(e.target.value)}
                      placeholder="http://192.168.1.20:8000"
                      className="min-h-[44px] w-full rounded-xl border border-galet-border bg-fond px-3 font-mono text-xs text-abysse focus:border-lagon focus:outline-none"
                    />
                  </Div>

                  <Div className="flex flex-col gap-1">
                    <Label
                      htmlFor="auth-farm-code"
                      className="text-xs font-semibold text-abysse inline-flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-lagon" aria-hidden="true" />
                      <Span>Code d’accès ferme</Span>
                    </Label>
                    <Div className="flex gap-2">
                      <Input
                        id="auth-farm-code"
                        type="password"
                        autoComplete="off"
                        value={farmCode}
                        onChange={(e) => setFarmCode(e.target.value)}
                        placeholder="Ex. FERME-B1-..."
                        className="flex-1 min-w-0 min-h-[44px] rounded-full border border-galet-border bg-fond px-4 font-mono text-sm text-abysse focus:border-lagon focus:outline-none"
                      />
                      <Button
                        type="submit"
                        disabled={connecting}
                        className="min-h-[44px] rounded-full bg-braise hover:bg-braise-hover disabled:opacity-65 text-white px-5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                      >
                        {connecting ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Span>Relier</Span>
                        )}
                      </Button>
                    </Div>
                  </Div>

                  {authError && (
                    <P role="alert" className="text-xs font-medium text-urgence leading-snug">
                      ■ {authError}
                    </P>
                  )}
                </Form>

                <Button
                  type="button"
                  onClick={() => onAuthenticate('google')}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-full border border-abysse bg-ecume text-abysse px-6 py-3 text-[15px] font-semibold transition-colors hover:bg-sable focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse"
                >
                  <SvgBloc className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <Path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"
                    />
                    <Path
                      fill="#34A853"
                      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96h-3.98v3.14C3.515 21.3 7.565 24 12.255 24z"
                    />
                    <Path
                      fill="#FBBC05"
                      d="M5.535 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62h-3.98C.745 8.24.255 10.06.255 12s.49 3.76 1.3 5.38l3.98-3.14z"
                    />
                    <Path
                      fill="#EA4335"
                      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0 7.565 0 3.515 2.7 1.555 6.62l3.98 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </SvgBloc>
                  <Span className="whitespace-nowrap">Se connecter avec Google</Span>
                </Button>

                {/* Divider */}
                <Div className="flex items-center gap-3">
                  <Div className="h-px flex-1 bg-sable" />
                  <Span className="font-mono text-[12px] text-texte-doux">ou</Span>
                  <Div className="h-px flex-1 bg-sable" />
                </Div>

                {/* Offline Mode Galet Card */}
                <Button
                  type="button"
                  onClick={() => onAuthenticate('offline')}
                  className="w-full text-left galet-lg bg-abysse text-ecume px-6 py-4 flex items-center gap-3 transition-colors hover:bg-abysse-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse focus-visible:ring-offset-2 focus-visible:ring-offset-fond"
                >
                  <Span className="w-10 h-10 rounded-full bg-abysse-soft flex items-center justify-center text-floc shrink-0">
                    <WifiOff className="w-5 h-5" aria-hidden="true" />
                  </Span>
                  <Div className="flex flex-col">
                    <Span className="text-[15px] font-semibold text-ecume">Mode hors-ligne</Span>
                    <Span className="text-[13px] text-ecume/80">Disponible dès la connexion</Span>
                  </Div>
                </Button>

                <P className="text-xs text-texte-doux text-center lg:text-left pt-1">
                  Profil et données enregistrés localement et synchronisés avec votre ferme.
                </P>
              </Div>
            </Div>

            {/* Desktop photo showcase */}
            <Div className="hidden lg:block lg:col-span-7">
              <Article className="galet-lg bg-ecume p-3 shadow-sm">
                <Div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                  <SafeImage
                    src={ASSETS.farm}
                    alt="Ferme aquacole avec bassins circulaires de tilapia rouge en système biofloc"
                    className="w-full h-[460px] object-cover"
                  />
                </Div>
                <Div className="flex items-center justify-between px-4 pt-3 pb-1 text-xs text-texte-doux">
                  <Span>Ferme pilote · Tilapia rouge en biofloc</Span>
                  <Span className="font-mono tabular-nums">Bassin circulaire · 25 m³</Span>
                </Div>
              </Article>
            </Div>
          </Main>

          {/* Footer */}
          <Footer className="flex flex-col items-center text-center gap-1 pt-2">
            <Span className="text-[13px] font-medium text-abysse">BFTSim Farm &amp; Academy</Span>
            <Span className="font-mono text-[12px] text-texte-doux">
              Aquaculture · Innovation · Réussite
            </Span>
          </Footer>
        </Div>
      </Div>
    );
  }

  // Screens 1, 2, 3 (faithful Stitch mobile column + balanced 2-column desktop frame)
  return (
    <Div className="flex-1 bg-fond text-abysse flex flex-col justify-between">
      <Div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col justify-between px-6 py-6 lg:py-10 gap-6">
        {/* Top bar */}
        <Header className="flex flex-col gap-3">
          <Div className="flex items-center justify-between min-h-[44px]">
            {step > 0 ? (
              <Button
                type="button"
                onClick={() => onChangeStep(step - 1)}
                aria-label="Étape précédente"
                className="min-w-[40px] min-h-[44px] inline-flex items-center justify-center rounded-full border border-galet-border bg-ecume text-abysse transition-colors hover:bg-sable focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
            ) : (
              <Div className="w-10" aria-hidden="true" />
            )}

            <Button
              type="button"
              onClick={() => onChangeStep(3)}
              className="min-h-[44px] inline-flex items-center rounded-full border border-galet-border bg-ecume text-abysse px-4 py-1 text-[13px] font-medium transition-colors hover:bg-sable whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse"
            >
              Passer
            </Button>
          </Div>

          {/* Mobile brand / hero top artwork matching each Stitch screen */}
          <Div className="lg:hidden flex flex-col items-center text-center">
            {step === 2 ? (
              <Div className="w-64 h-44 flex items-center justify-center">
                <SafeImage
                  src={ASSETS.shield}
                  alt="Bouclier de suivi et alertes BFTSim"
                  className="w-full h-full object-contain mix-blend-multiply"
                />
              </Div>
            ) : (
              <BrandMark size="lg" />
            )}
          </Div>
        </Header>

        {/* Main Content Area */}
        <Main
          key={`step-${step}`}
          className="animate-stage-enter my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center"
        >
          {/* Left Copy Column (Desktop) */}
          <Div className="lg:col-span-5 flex flex-col gap-5 text-center lg:text-left items-center lg:items-start">
            <Div className="hidden lg:block">
              <BrandMark size="md" className="items-start text-left" />
            </Div>

            {step === 0 && (
              <>
                <P className="text-[13px] font-medium text-texte-doux">
                  Pilotez votre biofloc avec précision, de la simulation à la ferme.
                </P>
                <H1 className="font-headline font-semibold text-[26px] leading-[32px] lg:text-[40px] lg:leading-[46px] tracking-[-0.02em] text-abysse text-balance">
                  Anticipez votre récolte avant la mise en eau
                </H1>
                <P className="text-sm lg:text-base text-texte-doux leading-relaxed max-w-prose">
                  Estimez en quelques secondes votre biomasse finale, votre FCR et votre rentabilité.
                </P>
              </>
            )}

            {step === 1 && (
              <>
                <H1 className="font-headline font-semibold text-[26px] leading-[32px] lg:text-[40px] lg:leading-[46px] tracking-[-0.02em] text-abysse text-balance">
                  Apprenez en pratiquant chaque jour
                </H1>
                <P className="text-sm lg:text-base text-texte-doux leading-relaxed max-w-prose">
                  Observez l’eau, faites vos propres calculs à partir des formules et voyez comment votre bassin réagit.
                </P>
              </>
            )}

            {step === 2 && (
              <>
                <Div className="hidden lg:flex w-40 h-28 items-center justify-start">
                  <SafeImage
                    src={ASSETS.shield}
                    alt="Bouclier de suivi et alertes BFTSim"
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </Div>
                <H1 className="font-headline font-semibold text-[26px] leading-[32px] lg:text-[40px] lg:leading-[46px] tracking-[-0.02em] text-abysse text-balance">
                  Zéro oubli, zéro mauvaise surprise
                </H1>
                <P className="text-sm lg:text-base text-texte-doux leading-relaxed max-w-prose">
                  Suivez vos routines quotidiennes et réagissez vite face aux pics d’ammoniac ou de nitrites.
                </P>
              </>
            )}

            {/* Desktop Footer Navigation inline inside left column */}
            <Div className="hidden lg:flex flex-col items-start gap-5 w-full pt-4">
              {progressDots}
              <Button
                type="button"
                onClick={() => onChangeStep(step + 1)}
                className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full px-8 py-3 text-[15px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse focus-visible:ring-offset-2 focus-visible:ring-offset-fond ${
                  step === 2
                    ? 'bg-braise hover:bg-braise-hover text-white'
                    : 'bg-abysse hover:bg-abysse-soft text-ecume'
                }`}
              >
                <Span>{step === 2 ? 'Commencer' : 'Suivant'}</Span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </Button>
            </Div>
          </Div>

          {/* Right Visual Column (Faithful Stitch Galet Cards) */}
          <Div className="lg:col-span-7 flex flex-col gap-4">
            {step === 0 && (
              <Article className="galet-lg bg-ecume p-2 lg:p-3 shadow-sm flex flex-col gap-3">
                <Div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                  <SafeImage
                    src={ASSETS.harvest}
                    alt="Tilapia sautant hors d’un bassin biofloc devant une serre aquacole"
                    className="w-full h-56 lg:h-[360px] object-cover"
                  />
                </Div>
                <Div className="grid grid-cols-2 gap-3 px-2 lg:px-3 pb-2">
                  <Div className="flex flex-col">
                    <Span className="font-mono text-[12px] text-texte-doux">
                      Exemple : biomasse
                    </Span>
                    <Span className="font-headline italic font-semibold text-[22px] lg:text-[28px] text-abysse tabular-nums">
                      680 kg
                    </Span>
                  </Div>
                  <Div className="flex flex-col">
                    <Span className="font-mono text-[12px] text-texte-doux">
                      Exemple : FCR
                    </Span>
                    <Span className="font-headline italic font-semibold text-[22px] lg:text-[28px] text-lagon tabular-nums">
                      1,32
                    </Span>
                  </Div>
                </Div>
              </Article>
            )}

            {step === 1 && (
              <>
                <Article className="galet-lg bg-ecume p-2 lg:p-3 shadow-sm">
                  <Div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                    <SafeImage
                      src={ASSETS.imhoff}
                      alt="Cône d’Imhoff gradué mesurant les matières en suspension (TSS) et le biofloc"
                      className="w-full h-56 lg:h-[320px] object-cover"
                    />
                  </Div>
                </Article>

                {/* Formula dark galet card — interactive button launches TSS Calculator! */}
                <Button
                  type="button"
                  onClick={onOpenTssCalculator}
                  className="w-full text-left galet-lg bg-abysse text-ecume p-5 lg:p-6 flex items-center justify-between gap-4 hover:bg-abysse-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-braise focus-visible:ring-offset-2 focus-visible:ring-offset-fond"
                >
                  <Div className="flex flex-col gap-1 min-w-0">
                    <Span className="font-mono text-[12px] text-floc">
                      Formule TSS
                    </Span>
                    <P className="font-headline italic font-semibold text-[20px] sm:text-[22px] lg:text-[26px] text-ecume whitespace-nowrap">
                      TSS = (P₂ − P₁) / V
                    </P>
                  </Div>
                  <Span className="inline-flex items-center justify-center gap-1.5 rounded-full bg-braise hover:bg-braise-hover text-white px-4 py-2 text-[13px] font-semibold shrink-0 whitespace-nowrap transition-colors">
                    <Calculator className="w-4 h-4" aria-hidden="true" />
                    <Span>Calculer</Span>
                  </Span>
                </Button>
              </>
            )}

            {step === 2 && (
              <>
                <Article className="galet-lg bg-ecume p-2 lg:p-3 shadow-sm">
                  <Div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                    <SafeImage
                      src={ASSETS.controlSystem}
                      alt="Station de contrôle et sondes de qualité d’eau en bassin biofloc"
                      className="w-full h-48 lg:h-[320px] object-cover"
                    />
                  </Div>
                </Article>

                {/* Alert Banner — interactive! Opens Ammonia purge protocol */}
                <Button
                  type="button"
                  role="alert"
                  onClick={onOpenAmmoniaProtocol}
                  className="w-full text-left flex items-center justify-between gap-3 rounded-2xl bg-urgence hover:opacity-95 text-white px-4 py-3.5 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-urgence focus-visible:ring-offset-2 focus-visible:ring-offset-fond"
                >
                  <Span className="flex items-center gap-2.5 text-sm">
                    <Span className="text-xs leading-none shrink-0" aria-hidden="true">■</Span>
                    <Span>
                      <Strong className="font-semibold">Exemple d’alerte.</Strong> Pic d’ammoniac : voir les étapes.
                    </Span>
                  </Span>
                  <ArrowRight className="w-4 h-4 shrink-0 opacity-85" aria-hidden="true" />
                </Button>
              </>
            )}
          </Div>
        </Main>

        {/* Mobile Footer Navigation */}
        <Footer className="lg:hidden flex flex-col items-center gap-5 pt-2">
          {progressDots}
          <Button
            type="button"
            onClick={() => onChangeStep(step + 1)}
            className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abysse focus-visible:ring-offset-2 focus-visible:ring-offset-fond ${
              step === 2
                ? 'bg-braise hover:bg-braise-hover text-white'
                : 'bg-abysse hover:bg-abysse-soft text-ecume'
            }`}
          >
            <Span>{step === 2 ? 'Commencer' : 'Suivant'}</Span>
            <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
          </Button>
        </Footer>
      </Div>
    </Div>
  );
}
