import { useState, type ReactNode } from 'react';
import {
  Activity,
  Bell,
  Calculator,
  Clock,
  Droplet,
  Folder,
  Layers,
  LineChart,
  Menu,
  Moon,
  Play,
  PlusCircle,
  ScrollText,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Table2,
  User,
  X,
} from 'lucide-react';
import type { ProductionSystem } from '../../data/simulationEngine';
import { SYSTEM_META } from '../../data/simulationEngine';
import { PWAInstallButton } from '../ui/PWAInstallButton';

export type DashboardSection =
  | 'resultats'
  | 'scenarios'
  | 'comparaison'
  | 'journal'
  | 'outils'
  | 'nouveau_bassin'
  | 'bilan_soir'
  | 'historique'
  | 'carbone'
  | 'rappels'
  | 'projets'
  | 'donnees'
  | 'simulations'
  | 'notifications'
  | 'profil'
  | 'reglages';

interface DashboardShellProps {
  section: DashboardSection;
  onChangeSection: (section: DashboardSection) => void;
  activeScenarioName: string;
  activeSystem: ProductionSystem;
  comparedCount: number;
  activeRemindersCount: number;
  unreadNotificationsCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onRunQuickSim: () => void;
  onOpenOnboarding: () => void;
  children: ReactNode;
}

const PRIMARY_NAV: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'resultats', label: 'Résultats', icon: Activity },
  { id: 'scenarios', label: 'Scénarios', icon: SlidersHorizontal },
  { id: 'comparaison', label: 'Comparaison', icon: Layers },
  { id: 'journal', label: 'Journal d’actions', icon: ScrollText },
  { id: 'outils', label: 'Outils & Terrain', icon: Calculator },
];

const FIELD_NAV: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'nouveau_bassin', label: 'Nouveau bassin', icon: PlusCircle },
  { id: 'bilan_soir', label: 'Bilan du soir', icon: Moon },
  { id: 'historique', label: 'Historique', icon: Clock },
  { id: 'carbone', label: 'Carbone', icon: Droplet },
];

const SECONDARY_NAV: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'rappels', label: 'Rappels', icon: Bell },
  { id: 'projets', label: 'Projets', icon: Folder },
  { id: 'donnees', label: 'Données', icon: Table2 },
  { id: 'simulations', label: 'Simulations', icon: LineChart },
];

const ACCOUNT_NAV: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profil', label: 'Profil', icon: User },
  { id: 'reglages', label: 'Réglages', icon: Settings },
];

const MOBILE_TABS: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'resultats', label: 'Résultats', icon: Activity },
  { id: 'outils', label: 'Outils', icon: Calculator },
  { id: 'historique', label: 'Histo.', icon: Clock },
  { id: 'profil', label: 'Profil', icon: User },
];

const SECTION_TITLES: Record<DashboardSection, string> = {
  resultats: 'Résultats',
  scenarios: 'Scénarios',
  comparaison: 'Comparaison',
  journal: 'Journal d’actions',
  outils: 'Outils',
  nouveau_bassin: 'Nouveau bassin',
  bilan_soir: 'Bilan du soir',
  historique: 'Historique',
  carbone: 'Carbone',
  rappels: 'Rappels',
  projets: 'Projets',
  donnees: 'Données',
  simulations: 'Simulations',
  notifications: 'Notifications',
  profil: 'Profil',
  reglages: 'Réglages',
};

export function DashboardShell({
  section,
  onChangeSection,
  activeScenarioName,
  activeSystem,
  comparedCount,
  activeRemindersCount,
  unreadNotificationsCount,
  isDark,
  onToggleTheme,
  onRunQuickSim,
  onOpenOnboarding,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const sysMeta = SYSTEM_META[activeSystem];

  const selectAndClose = (id: DashboardSection) => {
    onChangeSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Desktop Sidebar (248px Atlas rail) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[248px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface border-r border-hairline px-4 py-6 justify-between overflow-y-auto">
        <div className="flex flex-col gap-6">
          {/* Brand */}
          <div className="px-2">
            <button
              type="button"
              onClick={() => onChangeSection('resultats')}
              className="font-display italic font-semibold text-3xl leading-none tracking-[-0.02em] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-biofloc rounded"
            >
              <span className="text-ink">BFT</span>
              <span className="text-etang">Sim</span>
            </button>
          </div>

          {/* Primary Nav */}
          <nav className="flex flex-col gap-1" aria-label="Navigation principale">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeSection(item.id)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-surface-high text-ink font-semibold'
                      : 'text-ink-soft hover:bg-surface-muted hover:text-ink font-medium'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-biofloc' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'comparaison' && (
                    <span className="font-mono text-[11px] text-ink-faint tabular-nums">
                      {comparedCount}/4
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Terrain & Bassins Nav Group */}
          <div className="flex flex-col gap-1 pt-4 border-t border-hairline">
            <span className="px-3 pb-1 text-[11px] font-medium text-ink-faint">
              Terrain &amp; Bassins
            </span>
            <nav className="flex flex-col gap-1" aria-label="Navigation terrain et bassins">
              {FIELD_NAV.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSection(item.id)}
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-surface-high text-ink font-semibold'
                        : 'text-ink-soft hover:bg-surface-muted hover:text-ink font-medium'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-biofloc' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Researcher & Reminders Nav Group */}
          <div className="flex flex-col gap-1 pt-4 border-t border-hairline">
            <span className="px-3 pb-1 text-[11px] font-medium text-ink-faint">
              Chercheur &amp; Rappels
            </span>
            <nav className="flex flex-col gap-1" aria-label="Navigation chercheur et rappels">
              {SECONDARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSection(item.id)}
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-surface-high text-ink font-semibold'
                        : 'text-ink-soft hover:bg-surface-muted hover:text-ink font-medium'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-biofloc' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'rappels' && (
                      <span className="font-mono text-[11px] text-ink-faint tabular-nums">
                        {activeRemindersCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Account Nav Group */}
          <div className="flex flex-col gap-1 pt-4 border-t border-hairline">
            <span className="px-3 pb-1 text-[11px] font-medium text-ink-faint">Compte</span>
            <nav className="flex flex-col gap-1" aria-label="Navigation compte">
              {ACCOUNT_NAV.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSection(item.id)}
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-surface-high text-ink font-semibold'
                        : 'text-ink-soft hover:bg-surface-muted hover:text-ink font-medium'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-biofloc' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'notifications' && unreadNotificationsCount > 0 && (
                      <span className="min-w-5 h-5 rounded-full bg-accent text-white font-mono text-[10px] font-semibold flex items-center justify-center px-1 tabular-nums">
                        {unreadNotificationsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Theme + Onboarding Replay */}
        <div className="flex flex-col gap-1.5 pt-4 border-t border-hairline mt-6">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink-soft hover:bg-surface-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            {isDark ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
            <span>{isDark ? 'Thème clair (Sable)' : 'Thème sombre (Abysse)'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenOnboarding}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink-soft hover:bg-surface-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Écrans d’accueil (4)</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="sticky top-0 z-30 h-14 bg-canvas/92 backdrop-blur-sm border-b border-hairline px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onChangeSection('resultats')}
              className="lg:hidden font-display italic font-semibold text-xl leading-none whitespace-nowrap shrink-0"
            >
              <span className="text-ink">BFT</span>
              <span className="text-etang">Sim</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-ink-soft min-w-0">
              <span className="whitespace-nowrap">{SECTION_TITLES[section]}</span>
              <span aria-hidden="true">/</span>
              <span className={`font-medium whitespace-nowrap ${sysMeta.textClass}`}>
                {sysMeta.shortLabel}
              </span>
              <span aria-hidden="true">/</span>
              <span className="text-ink font-medium truncate max-w-[260px]">
                {activeScenarioName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Passer au thème clair' : 'Passer au thème sombre'}
              className="lg:hidden min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-full border border-hairline bg-surface text-ink-soft hover:text-ink"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onRunQuickSim}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-accent hover:bg-accent-hover text-white px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Calculer</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 pt-6 pb-24 lg:py-8">
          {children}
        </main>

        {/* Quiet Desktop Footer */}
        <footer className="hidden lg:flex items-center justify-between border-t border-hairline px-8 py-4 text-xs text-ink-faint">
          <span>BFTSim — Système Marée II · Simulation piscicole</span>
          <span className="font-mono">Biofloc · Étang · RAS</span>
        </footer>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigation mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-hairline"
      >
        <div className="grid grid-cols-5 h-[60px]">
          {MOBILE_TABS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectAndClose(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                  active ? 'text-biofloc font-semibold' : 'text-ink-soft'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="text-[10px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-ink-soft"
          >
            <Menu className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="text-[10px] leading-none whitespace-nowrap">Menu</span>
          </button>
        </div>
      </nav>

      {/* Mobile Sheet for additional pages */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#0B2B2E]/50 backdrop-blur-xs flex items-end"
          onClick={() => setMobileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Toutes les sections"
        >
          <div
            className="w-full bg-surface text-ink rounded-t-[28px] border-t border-hairline p-5 pb-8 flex flex-col gap-3 animate-stage-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-hairline">
              <span className="font-headline font-semibold text-lg">Toutes les pages</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="w-9 h-9 rounded-full bg-canvas hover:bg-surface-muted flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-[60vh] overflow-y-auto">
              {[...PRIMARY_NAV, ...FIELD_NAV, ...SECONDARY_NAV, ...ACCOUNT_NAV].map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectAndClose(item.id)}
                    className={`min-h-[46px] px-3.5 rounded-xl flex items-center gap-2.5 text-sm font-medium border transition-colors ${
                      active
                        ? 'bg-biofloc-soft border-biofloc text-biofloc'
                        : 'bg-canvas border-hairline text-ink'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <PWAInstallButton variant="sheet" onInstalled={() => setMobileMenuOpen(false)} />
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenOnboarding();
              }}
              className="mt-1 min-h-[44px] w-full rounded-full border border-hairline-strong bg-canvas text-xs font-medium text-ink flex items-center justify-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Revoir les 4 écrans d’accueil</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
