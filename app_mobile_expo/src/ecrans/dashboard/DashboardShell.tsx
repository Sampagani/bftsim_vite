import { Button, Div, Footer, Header, Main, Nav, Span } from '../../ui/balises';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useContexteStyle } from '../../ui/contexte';
import { PALETTES } from '../../ui/theme';
import {
  Activity,
  AlertCircle,
  Bell,
  Calculator,
  Clock,
  Droplet,
  Layers,
  Menu,
  Moon,
  PlusCircle,
  Settings,
  Images,
  Sun,
  User,
  X,
} from '../../ui/icones';

export type DashboardSection =
  | 'journee'
  | 'comparaison'
  | 'outils'
  | 'nouveau_bassin'
  | 'bilan_soir'
  | 'historique'
  | 'carbone'
  | 'rappels'
  | 'notifications'
  | 'profil'
  | 'reglages'
  | 'limites';

interface DashboardShellProps {
  section: DashboardSection;
  onChangeSection: (section: DashboardSection) => void;
  bassinNom: string;
  unreadNotificationsCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenOnboarding: () => void;
  children: ReactNode;
}

const PRIMARY_NAV: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'journee', label: 'Ma journée', icon: Activity },
  { id: 'comparaison', label: 'Comparaison', icon: Layers },
  { id: 'outils', label: 'Outils', icon: Calculator },
];

const FIELD_NAV: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'nouveau_bassin', label: 'Nouveau bassin', icon: PlusCircle },
  { id: 'bilan_soir', label: 'Bilan du soir', icon: Moon },
  { id: 'historique', label: 'Historique', icon: Clock },
  { id: 'carbone', label: 'Carbone', icon: Droplet },
];

const SECONDARY_NAV: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'rappels', label: 'Rappels', icon: Bell },
  { id: 'limites', label: 'Limites du modèle', icon: AlertCircle },
];

const ACCOUNT_NAV: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profil', label: 'Profil', icon: User },
  { id: 'reglages', label: 'Réglages', icon: Settings },
];

const MOBILE_TABS: { id: DashboardSection; label: string; icon: typeof Activity }[] = [
  { id: 'journee', label: 'Journée', icon: Activity },
  { id: 'bilan_soir', label: 'Bilan', icon: Moon },
  { id: 'comparaison', label: 'Prévu/réel', icon: Layers },
  { id: 'historique', label: 'Histo.', icon: Clock },
];

const SECTION_TITLES: Record<DashboardSection, string> = {
  journee: 'Ma journée',
  comparaison: 'Comparaison',
  outils: 'Outils',
  nouveau_bassin: 'Nouveau bassin',
  bilan_soir: 'Bilan du soir',
  historique: 'Historique',
  carbone: 'Carbone',
  rappels: 'Rappels',
  notifications: 'Notifications',
  profil: 'Profil',
  reglages: 'Réglages',
  limites: 'Limites du modèle',
};

export function DashboardShell({
  section,
  onChangeSection,
  bassinNom,
  unreadNotificationsCount,
  isDark,
  onToggleTheme,
  onOpenOnboarding,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const { mode } = useContexteStyle();
  const defilement = useRef<ScrollViewInstance>(null);

  // Chaque page s'ouvre par le haut.
  useEffect(() => {
    defilement.current?.scrollTo({ y: 0, animated: false });
  }, [section]);

  const selectAndClose = (id: DashboardSection) => {
    onChangeSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right, backgroundColor: PALETTES[mode].canvas }}>
    <Div className="flex-1 bg-canvas text-ink flex flex-col lg:flex-row" style={{ flexBasis: 0, flexShrink: 1, minHeight: 0 }}>
      {/* Desktop Sidebar (248px Atlas rail) */}
      <Div className="hidden lg:flex lg:flex-col lg:w-[248px] lg:shrink-0 lg:sticky lg:top-0 bg-surface border-r border-hairline px-4 py-6 justify-between overflow-y-auto">
        <Div className="flex flex-col gap-6">
          {/* Brand */}
          <Div className="px-2">
            <Button
              type="button"
              onClick={() => onChangeSection('journee')}
              className="font-display italic font-semibold text-3xl leading-none tracking-[-0.02em] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-biofloc rounded"
            >
              <Span className="text-ink">BFT</Span>
              <Span className="text-etang">Sim</Span>
            </Button>
          </Div>

          {/* Primary Nav */}
          <Nav className="flex flex-col gap-1" aria-label="Navigation principale">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <Button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeSection(item.id)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-surface-high text-ink font-semibold'
                      : 'text-ink-soft hover:bg-surface-muted hover:text-ink font-medium'
                  }`}
                >
                  <Span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-biofloc' : ''}`}
                      aria-hidden="true"
                    />
                    <Span className="truncate">{item.label}</Span>
                  </Span>
                </Button>
              );
            })}
          </Nav>

          {/* Terrain & Bassins Nav Group */}
          <Div className="flex flex-col gap-1 pt-4 border-t border-hairline">
            <Span className="px-3 pb-1 text-[12px] font-medium text-ink-faint">
              Terrain &amp; Bassins
            </Span>
            <Nav className="flex flex-col gap-1" aria-label="Navigation terrain et bassins">
              {FIELD_NAV.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <Button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSection(item.id)}
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-surface-high text-ink font-semibold'
                        : 'text-ink-soft hover:bg-surface-muted hover:text-ink font-medium'
                    }`}
                  >
                    <Span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-biofloc' : ''}`}
                        aria-hidden="true"
                      />
                      <Span className="truncate">{item.label}</Span>
                    </Span>
                  </Button>
                );
              })}
            </Nav>
          </Div>

          {/* Researcher & Reminders Nav Group */}
          <Div className="flex flex-col gap-1 pt-4 border-t border-hairline">
            <Span className="px-3 pb-1 text-[12px] font-medium text-ink-faint">
              Aide et rappels
            </Span>
            <Nav className="flex flex-col gap-1" aria-label="Navigation rappels">
              {SECONDARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <Button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSection(item.id)}
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-surface-high text-ink font-semibold'
                        : 'text-ink-soft hover:bg-surface-muted hover:text-ink font-medium'
                    }`}
                  >
                    <Span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-biofloc' : ''}`}
                        aria-hidden="true"
                      />
                      <Span className="truncate">{item.label}</Span>
                    </Span>
                  </Button>
                );
              })}
            </Nav>
          </Div>

          {/* Account Nav Group */}
          <Div className="flex flex-col gap-1 pt-4 border-t border-hairline">
            <Span className="px-3 pb-1 text-[12px] font-medium text-ink-faint">Compte</Span>
            <Nav className="flex flex-col gap-1" aria-label="Navigation compte">
              {ACCOUNT_NAV.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <Button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSection(item.id)}
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-surface-high text-ink font-semibold'
                        : 'text-ink-soft hover:bg-surface-muted hover:text-ink font-medium'
                    }`}
                  >
                    <Span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-biofloc' : ''}`}
                        aria-hidden="true"
                      />
                      <Span className="truncate">{item.label}</Span>
                    </Span>
                    {item.id === 'notifications' && unreadNotificationsCount > 0 && (
                      <Span className="min-w-5 h-5 rounded-full bg-accent text-white font-mono text-[12px] font-semibold flex items-center justify-center px-1 tabular-nums">
                        {unreadNotificationsCount}
                      </Span>
                    )}
                  </Button>
                );
              })}
            </Nav>
          </Div>
        </Div>

        {/* Bottom Theme + Onboarding Replay */}
        <Div className="flex flex-col gap-1.5 pt-4 border-t border-hairline mt-6">
          <Button
            type="button"
            onClick={onToggleTheme}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink-soft hover:bg-surface-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            {isDark ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
            <Span>{isDark ? 'Thème clair (Sable)' : 'Thème sombre (Abysse)'}</Span>
          </Button>

          <Button
            type="button"
            onClick={onOpenOnboarding}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink-soft hover:bg-surface-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            <Images className="w-4 h-4 shrink-0" />
            <Span>Écrans d’accueil (4)</Span>
          </Button>
        </Div>
      </Div>

      {/* Main Column */}
      <Div className="flex-1 min-w-0 flex flex-col" style={{ flexBasis: 0, flexShrink: 1, minHeight: 0 }}>
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <Header className="sticky top-0 z-30 h-14 bg-canvas/92 backdrop-blur-sm border-b border-hairline px-5 sm:px-8 flex items-center justify-between gap-4">
          <Div className="flex items-center gap-2.5 min-w-0">
            <Button
              type="button"
              onClick={() => onChangeSection('journee')}
              className="lg:hidden min-h-[44px] font-display italic font-semibold text-xl leading-none whitespace-nowrap shrink-0"
            >
              <Span className="text-ink">BFT</Span>
              <Span className="text-etang">Sim</Span>
            </Button>
            <Div className="hidden sm:flex items-center gap-2 text-xs text-ink-soft min-w-0">
              <Span className="whitespace-nowrap">{SECTION_TITLES[section]}</Span>
              <Span aria-hidden="true">/</Span>
              <Span className="text-ink font-medium truncate max-w-[260px]">
                {bassinNom}
              </Span>
            </Div>
          </Div>

          <Div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Passer au thème clair' : 'Passer au thème sombre'}
              className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full border border-hairline bg-surface text-ink-soft hover:text-ink"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
          </Div>
        </Header>

        {/* Scrollable Workspace Content */}
        <ScrollView
          ref={defilement}
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <Main className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 pt-6 pb-8 lg:py-8">{children}</Main>
        </ScrollView>

        {/* Quiet Desktop Footer */}
        <Footer className="hidden lg:flex items-center justify-between border-t border-hairline px-8 py-4 text-xs text-ink-faint">
          <Span>BFTSim · Suivi des bassins biofloc</Span>
        </Footer>
      </Div>

      {/* Mobile Bottom Tab Bar */}
      <Nav
        aria-label="Navigation mobile"
        className="lg:hidden bg-surface border-t border-hairline"
        style={{ paddingBottom: insets.bottom }}
      >
        <Div className="grid grid-cols-5 h-[60px]">
          {MOBILE_TABS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <Button
                key={item.id}
                type="button"
                onClick={() => selectAndClose(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                  active ? 'text-biofloc font-semibold' : 'text-ink-soft'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                <Span className="text-[12px] leading-none whitespace-nowrap">{item.label}</Span>
              </Button>
            );
          })}
          <Button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-ink-soft"
          >
            <Menu className="w-[18px] h-[18px]" aria-hidden="true" />
            <Span className="text-[12px] leading-none whitespace-nowrap">Menu</Span>
          </Button>
        </Div>
      </Nav>

      {/* Mobile Sheet for additional pages */}
      {mobileMenuOpen && (
        <Div
          className="lg:hidden fixed inset-0 z-50 bg-[#0B2B2E]/50 backdrop-blur-xs flex items-end"
          onClick={() => setMobileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Toutes les sections"
        >
          <Div
            className="w-full bg-surface text-ink rounded-t-[28px] border-t border-hairline p-5 pb-8 flex flex-col gap-3 animate-stage-enter"
          >
            <Div className="flex items-center justify-between pb-2 border-b border-hairline">
              <Span className="font-headline font-semibold text-lg">Toutes les pages</Span>
              <Button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="w-11 h-11 rounded-full bg-canvas hover:bg-surface-muted flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </Button>
            </Div>
            <Div className="grid grid-cols-2 gap-2 max-h-[60vh] overflow-y-auto">
              {[...PRIMARY_NAV, ...FIELD_NAV, ...SECONDARY_NAV, ...ACCOUNT_NAV].map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <Button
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
                    <Span className="truncate">{item.label}</Span>
                  </Button>
                );
              })}
            </Div>
            <Button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenOnboarding();
              }}
              className="mt-1 min-h-[44px] w-full rounded-full border border-hairline-strong bg-canvas text-xs font-medium text-ink flex items-center justify-center gap-2"
            >
              <Images className="w-3.5 h-3.5" />
              <Span>Revoir les 4 écrans d’accueil</Span>
            </Button>
          </Div>
        </Div>
      )}
    </Div>
    </View>
  );
}
