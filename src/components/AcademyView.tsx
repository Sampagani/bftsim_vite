import { useState } from 'react';
import { Calculator, Check, FlaskConical, Droplets } from 'lucide-react';
import { ASSETS } from '../data/assets';
import {
  calculateTSS,
  calculateToxicNH3,
  formatFrNumber,
  type TssCalculationRecord,
} from '../data/biofloc';
import { CARBON_DO_MESSAGES, calculateCarbonAddition } from '../data/fieldPages';
import { SafeImage } from './SafeImage';
import { StatusLabel } from './StatusLabel';

type LabId = 'tss' | 'cn' | 'nh3';

interface AcademyViewProps {
  tssHistory: TssCalculationRecord[];
  onSaveTssRecord: (record: TssCalculationRecord) => void;
}

export function AcademyView({ tssHistory, onSaveTssRecord }: AcademyViewProps) {
  const [activeLab, setActiveLab] = useState<LabId>('tss');

  // TSS state
  const [p1Mg, setP1Mg] = useState(142.0);
  const [p2Mg, setP2Mg] = useState(178.5);
  const [volumeL, setVolumeL] = useState(0.1);
  const [tssSaved, setTssSaved] = useState(false);

  // Carbone
  const [feedKg, setFeedKg] = useState(4.5);
  const [proteinPct, setProteinPct] = useState(32);
  const [doMgL, setDoMgL] = useState(5);

  // NH3 state
  const [tanMgL, setTanMgL] = useState(2.1);
  const [ph, setPh] = useState(7.4);
  const [tempC, setTempC] = useState(28.4);

  const tss = calculateTSS(p1Mg, p2Mg, volumeL);
  const cn = calculateCarbonAddition(feedKg, proteinPct, 'melasse', doMgL);
  const nh3 = calculateToxicNH3(tanMgL, ph, tempC);

  const flocHeightPct = Math.min(88, Math.max(8, (tss.tssMgL / 800) * 100));

  const saveTss = () => {
    const now = new Date();
    const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    onSaveTssRecord({
      id: `tss-${Date.now()}`,
      createdAt: `Aujourd’hui · ${time}`,
      p1Mg,
      p2Mg,
      volumeL,
      tssMgL: tss.tssMgL,
      status: tss.status,
      label: tss.label,
    });
    setTssSaved(true);
    setTimeout(() => setTssSaved(false), 1800);
  };

  return (
    <div className="flex flex-col gap-6 animate-stage-enter">
      <p role="note" className="text-sm text-ink-soft">
        <strong className="font-semibold text-ink">Estimation simple, hors BFTSim.</strong> Les valeurs
        affichées au départ sont des exemples : remplacez-les par les vôtres.
      </p>

      {/* Header + Segmented Lab Control */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-ink-faint">Académie pratique</p>
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-ink mt-0.5 text-balance">
            Apprenez en pratiquant chaque jour
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-muted self-start">
          {[
            { id: 'tss' as const, label: 'Formule TSS' },
            { id: 'cn' as const, label: 'Carbone' },
            { id: 'nh3' as const, label: 'NH₃ toxique' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveLab(tab.id)}
              className={`min-h-[44px] px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeLab === tab.id
                  ? 'bg-ink text-canvas shadow-xs'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lab 1: TSS */}
      {activeLab === 'tss' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="galet-lg bg-[#0B2B2E] dark:bg-surface text-[#FBF8F0] border border-hairline p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="font-mono text-[12px] text-sand-gold">
                  Formule TSS
                </span>
                <p className="font-headline italic text-2xl sm:text-3xl text-[#FBF8F0] mt-1">
                  TSS = (P₂ − P₁) / V
                </p>
              </div>
              <div className="sm:text-right">
                <span className="font-mono text-[12px] text-[#FBF8F0]/75 block">Résultat calculé</span>
                <span className="font-headline italic text-3xl text-sand-gold tabular-nums">
                  {formatFrNumber(tss.tssMgL)} <span className="font-mono text-sm not-italic">mg/L</span>
                </span>
              </div>
            </div>

            <div className="galet-lg bg-surface border border-hairline p-6 grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-6 items-center">
              <div className="flex flex-col gap-4">
                <div>
                  <div className="flex justify-between text-sm mb-1.5">
                    <label htmlFor="acad-p1" className="font-medium text-ink">
                      P₁ — Filtre sec initial (mg)
                    </label>
                    <span className="font-mono text-ink-soft tabular-nums">{formatFrNumber(p1Mg, 1)} mg</span>
                  </div>
                  <input
                    id="acad-p1"
                    type="number"
                    step="0.5"
                    value={p1Mg}
                    onChange={(e) => setP1Mg(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas text-ink px-3.5 py-2 font-mono text-sm tabular-nums focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1.5">
                    <label htmlFor="acad-p2" className="font-medium text-ink">
                      P₂ — Filtre séché avec floc (mg)
                    </label>
                    <span className="font-mono text-ink-soft tabular-nums">{formatFrNumber(p2Mg, 1)} mg</span>
                  </div>
                  <input
                    id="acad-p2"
                    type="number"
                    step="0.5"
                    value={p2Mg}
                    onChange={(e) => setP2Mg(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas text-ink px-3.5 py-2 font-mono text-sm tabular-nums focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1.5">
                    <label htmlFor="acad-vol" className="font-medium text-ink">
                      V — Volume filtré (L)
                    </label>
                    <span className="font-mono text-ink-soft tabular-nums">{formatFrNumber(volumeL, 2)} L</span>
                  </div>
                  <input
                    id="acad-vol"
                    type="range"
                    min="0.05"
                    max="0.5"
                    step="0.05"
                    value={volumeL}
                    onChange={(e) => setVolumeL(Number(e.target.value))}
                    className="bft-slider"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between gap-3 flex-wrap">
                  <StatusLabel status={tss.status} text={tss.label} />
                  <button
                    type="button"
                    onClick={saveTss}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-accent hover:bg-accent-hover text-white px-5 py-2 text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    {tssSaved ? <Check className="w-4 h-4" /> : <Calculator className="w-4 h-4" />}
                    <span>{tssSaved ? 'Mesure ajoutée' : 'Calculer & enregistrer'}</span>
                  </button>
                </div>
                <p className="text-xs text-ink-soft leading-relaxed">{tss.advice}</p>
              </div>

              <div className="flex flex-col items-center justify-center bg-canvas rounded-2xl p-4 border border-hairline">
                <svg viewBox="0 0 90 150" className="w-24 h-36" aria-hidden="true">
                  <defs>
                    <clipPath id="acad-imhoff-clip">
                      <path d="M16 14 L74 14 L48 134 Q45 140 42 134 Z" />
                    </clipPath>
                  </defs>
                  <g clipPath="url(#acad-imhoff-clip)">
                    <rect x="10" y="20" width="70" height="125" fill="#D1EAE8" opacity="0.55" />
                    <rect
                      x="10"
                      y={140 - flocHeightPct * 0.9}
                      width="70"
                      height={flocHeightPct * 0.9 + 5}
                      fill={
                        tss.status === 'urgence'
                          ? '#8C2812'
                          : tss.status === 'vigilance'
                            ? '#B4690E'
                            : '#5C6B2A'
                      }
                      opacity="0.9"
                    />
                  </g>
                  <path
                    d="M16 14 L74 14 L48 134 Q45 140 42 134 Z"
                    fill="none"
                    stroke="var(--bft-ink)"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {[38, 58, 78, 98, 118].map((y) => (
                    <line key={y} x1="36" y1={y} x2="54" y2={y} stroke="var(--bft-ink)" strokeWidth="1" opacity="0.45" />
                  ))}
                </svg>
                <span className="font-mono text-[12px] text-ink-faint mt-1">Cône 1 L</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-5">
            <article className="galet-lg bg-surface border border-hairline p-2.5">
              <div className="overflow-hidden rounded-tl-[20px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[6px]">
                <SafeImage
                  src={ASSETS.imhoff}
                  alt="Cônes d’Imhoff gradués pour la mesure du biofloc"
                  className="w-full h-52 object-cover"
                />
              </div>
            </article>

            <div className="galet-md bg-surface border border-hairline p-5 flex flex-col gap-3">
              <h2 className="font-headline font-semibold text-lg text-ink">Historique TSS</h2>
              {tssHistory.length === 0 ? (
                <p className="text-sm text-ink-soft leading-relaxed">
                  Aucune mesure MES enregistrée pour le moment. Lancez un calcul après un essai au cône d’Imhoff pour suivre l’évolution de votre bassin.
                </p>
              ) : (
                <div className="divide-y divide-hairline">
                  {tssHistory.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-medium text-ink tabular-nums">
                          {formatFrNumber(item.tssMgL)} mg/L
                        </p>
                        <p className="text-xs text-ink-soft truncate">{item.createdAt}</p>
                      </div>
                      <StatusLabel status={item.status} text={item.label} compact />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lab 2 : carbone */}
      {activeLab === 'cn' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 galet-lg bg-surface border border-hairline p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-ink-faint">Équilibre hétérotrophe</p>
                <h2 className="font-headline text-2xl font-semibold text-ink mt-0.5">
                  Dosage de mélasse
                </h2>
              </div>
              <FlaskConical className="w-6 h-6 text-etang shrink-0" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <label htmlFor="cn-feed" className="font-medium text-ink">
                    Aliment distribué aujourd’hui (kg)
                  </label>
                  <span className="font-mono text-biofloc tabular-nums">{formatFrNumber(feedKg, 1)} kg</span>
                </div>
                <input
                  id="cn-feed"
                  type="range"
                  min="0.5"
                  max="25"
                  step="0.5"
                  value={feedKg}
                  onChange={(e) => setFeedKg(Number(e.target.value))}
                  className="bft-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <label htmlFor="cn-protein" className="font-medium text-ink">
                    Taux de protéines brutes (%)
                  </label>
                  <span className="font-mono text-biofloc tabular-nums">{proteinPct} %</span>
                </div>
                <input
                  id="cn-protein"
                  type="range"
                  min="22"
                  max="48"
                  step="1"
                  value={proteinPct}
                  onChange={(e) => setProteinPct(Number(e.target.value))}
                  className="bft-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <label htmlFor="cn-o2" className="font-medium text-ink">
                    O₂ mesuré (mg/L)
                  </label>
                  <span className="font-mono text-biofloc tabular-nums">{formatFrNumber(doMgL, 1)} mg/L</span>
                </div>
                <input
                  id="cn-o2"
                  type="range"
                  min="0"
                  max="10"
                  step="0.1"
                  value={doMgL}
                  onChange={(e) => setDoMgL(Number(e.target.value))}
                  className="bft-slider"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 galet-lg bg-[#0B2B2E] dark:bg-surface text-[#FBF8F0] border border-hairline p-6 flex flex-col gap-5">
            <span className="font-mono text-[12px] text-sand-gold">
              Apport carbone recommandé
            </span>
            <div>
              <span className="font-headline italic text-4xl text-sand-gold tabular-nums">
                {formatFrNumber(cn.amountKg, 2)} kg
              </span>
              <p className="text-sm text-[#FBF8F0]/80 mt-1">
                de mélasse de canne, après le repas de midi.
              </p>
              {cn.doState !== 'complet' && (
                <p role="status" className="text-sm text-[#F3E1B3] mt-2">{CARBON_DO_MESSAGES[cn.doState]}</p>
              )}
            </div>
            <div className="border-t border-white/15 pt-4 grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="font-mono text-[#FBF8F0]/70 block">Azote rejeté (est.)</span>
                <span className="font-mono text-base text-[#FBF8F0] tabular-nums">
                  {formatFrNumber(cn.nitrogenExcretedG)} g N
                </span>
              </div>
              <div>
                <span className="font-mono text-[#FBF8F0]/70 block">Carbone à apporter</span>
                <span className="font-mono text-base text-[#FBF8F0] tabular-nums">
                  {formatFrNumber(cn.codNeededG)} g DCO
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lab 3: NH3 Toxic Fraction */}
      {activeLab === 'nh3' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 galet-lg bg-surface border border-hairline p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-ink-faint">Équilibre d’Emerson (1975)</p>
                <h2 className="font-headline text-2xl font-semibold text-ink mt-0.5">
                  Fraction d’ammoniac non ionisé (NH₃)
                </h2>
              </div>
              <Droplets className="w-6 h-6 text-biofloc shrink-0" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <label htmlFor="nh3-tan" className="font-medium text-ink">
                    TAN — Ammoniac total (mg/L)
                  </label>
                  <span className="font-mono text-biofloc tabular-nums">{formatFrNumber(tanMgL, 1)} mg/L</span>
                </div>
                <input
                  id="nh3-tan"
                  type="range"
                  min="0.1"
                  max="6.0"
                  step="0.1"
                  value={tanMgL}
                  onChange={(e) => setTanMgL(Number(e.target.value))}
                  className="bft-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <label htmlFor="nh3-ph" className="font-medium text-ink">
                    pH de l’eau
                  </label>
                  <span className="font-mono text-biofloc tabular-nums">{formatFrNumber(ph, 1)}</span>
                </div>
                <input
                  id="nh3-ph"
                  type="range"
                  min="6.0"
                  max="9.0"
                  step="0.1"
                  value={ph}
                  onChange={(e) => setPh(Number(e.target.value))}
                  className="bft-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <label htmlFor="nh3-temp" className="font-medium text-ink">
                    Température (°C)
                  </label>
                  <span className="font-mono text-biofloc tabular-nums">{formatFrNumber(tempC, 1)} °C</span>
                </div>
                <input
                  id="nh3-temp"
                  type="range"
                  min="18"
                  max="36"
                  step="0.2"
                  value={tempC}
                  onChange={(e) => setTempC(Number(e.target.value))}
                  className="bft-slider"
                />
              </div>
            </div>
          </div>

          <div
            className={`lg:col-span-5 galet-lg p-6 flex flex-col gap-4 border ${
              nh3.status === 'urgence'
                ? 'bg-urgence text-white border-urgence'
                : nh3.status === 'vigilance'
                  ? 'bg-warn-soft text-ink border-warn/40'
                  : 'bg-[#0B2B2E] dark:bg-surface text-[#FBF8F0] border-hairline'
            }`}
          >
            <span className="font-mono text-[12px] opacity-85">
              Concentration NH₃ toxique
            </span>
            <span className="font-headline italic text-4xl tabular-nums">
              {formatFrNumber(nh3.nh3MgL, 3)} mg/L
            </span>
            <p className="text-sm leading-relaxed opacity-90">
              {nh3.label} — {formatFrNumber(nh3.percentNH3, 2)} % du TAN est sous forme NH₃ gazeuse toxique à pH{' '}
              {formatFrNumber(ph, 1)} et {formatFrNumber(tempC, 1)} °C.
            </p>
            <p className="font-mono text-xs opacity-75 pt-2 border-t border-current/20">
              Seuil chronique tilapia : 0,025 mg/L · Seuil d’alerte : 0,050 mg/L
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
