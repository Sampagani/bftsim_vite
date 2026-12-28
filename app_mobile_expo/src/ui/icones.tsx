/** Icônes Lucide avec les classes du site : `<Bell className="w-4 h-4 text-biofloc" />`. */
import { useEffect, useState, type ComponentType } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import DActivity from 'lucide-react-native/icons/activity';
import DAlertCircle from 'lucide-react-native/icons/alert-circle';
import DAlertOctagon from 'lucide-react-native/icons/alert-octagon';
import DAlertTriangle from 'lucide-react-native/icons/alert-triangle';
import DArrowLeft from 'lucide-react-native/icons/arrow-left';
import DArrowRight from 'lucide-react-native/icons/arrow-right';
import DBell from 'lucide-react-native/icons/bell';
import DBookOpen from 'lucide-react-native/icons/book-open';
import DCalculator from 'lucide-react-native/icons/calculator';
import DCamera from 'lucide-react-native/icons/camera';
import DCheck from 'lucide-react-native/icons/check';
import DCheckCircle2 from 'lucide-react-native/icons/check-circle-2';
import DChevronDown from 'lucide-react-native/icons/chevron-down';
import DChevronLeft from 'lucide-react-native/icons/chevron-left';
import DChevronRight from 'lucide-react-native/icons/chevron-right';
import DChevronUp from 'lucide-react-native/icons/chevron-up';
import DClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import DClipboardX from 'lucide-react-native/icons/clipboard-x';
import DClock from 'lucide-react-native/icons/clock';
import DDownload from 'lucide-react-native/icons/download';
import DDroplet from 'lucide-react-native/icons/droplet';
import DDroplets from 'lucide-react-native/icons/droplets';
import DEye from 'lucide-react-native/icons/eye';
import DFilter from 'lucide-react-native/icons/filter';
import DFish from 'lucide-react-native/icons/fish';
import DFlaskConical from 'lucide-react-native/icons/flask-conical';
import DGem from 'lucide-react-native/icons/gem';
import DImage from 'lucide-react-native/icons/image';
import DImages from 'lucide-react-native/icons/images';
import DInfo from 'lucide-react-native/icons/info';
import DKeyRound from 'lucide-react-native/icons/key-round';
import DLayers from 'lucide-react-native/icons/layers';
import DLoader2 from 'lucide-react-native/icons/loader-2';
import DLogOut from 'lucide-react-native/icons/log-out';
import DMenu from 'lucide-react-native/icons/menu';
import DMessageSquare from 'lucide-react-native/icons/message-square';
import DMinus from 'lucide-react-native/icons/minus';
import DMoon from 'lucide-react-native/icons/moon';
import DPlus from 'lucide-react-native/icons/plus';
import DPlusCircle from 'lucide-react-native/icons/plus-circle';
import DRefreshCw from 'lucide-react-native/icons/refresh-cw';
import DRotateCcw from 'lucide-react-native/icons/rotate-ccw';
import DSend from 'lucide-react-native/icons/send';
import DServer from 'lucide-react-native/icons/server';
import DSettings from 'lucide-react-native/icons/settings';
import DShare2 from 'lucide-react-native/icons/share-2';
import DSlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import DSun from 'lucide-react-native/icons/sun';
import DSunMoon from 'lucide-react-native/icons/sun-moon';
import DTable2 from 'lucide-react-native/icons/table-2';
import DTrash2 from 'lucide-react-native/icons/trash-2';
import DUser from 'lucide-react-native/icons/user';
import DUtensils from 'lucide-react-native/icons/utensils';
import DWaves from 'lucide-react-native/icons/waves';
import DWifiOff from 'lucide-react-native/icons/wifi-off';
import DX from 'lucide-react-native/icons/x';
import { useContexteStyle, useHeritage } from './contexte';
import { useMouvementReduit } from './mouvement';
import { resoudre } from './styles';

export interface PropsIcone { className?: string; 'aria-hidden'?: boolean | 'true' | 'false'; strokeWidth?: number }
export type LucideIcon = ComponentType<PropsIcone> & { estIcone?: boolean };

function Tourne({ children }: { children: React.ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  const reduit = useMouvementReduit();
  useEffect(() => {
    if (reduit) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1000, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    a.start();
    return () => a.stop();
  }, [v, reduit]);
  return <Animated.View style={{ transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>{children}</Animated.View>;
}

function icone(Dessin: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>): LucideIcon {
  const C: LucideIcon = ({ className, strokeWidth }) => {
    const h = useHeritage();
    const r = resoudre(className, useContexteStyle());
    if (r.affichage === 'cache') return null;
    const { width, height, ...cadre } = r.boite;
    const taille = typeof width === 'number' ? width : typeof height === 'number' ? height : 24;
    const dessin = <Dessin size={taille} color={r.texte.couleur ?? h.texte.couleur} strokeWidth={strokeWidth ?? 2} />;
    return (
      <View style={[cadre, { width: taille, height: taille, flexShrink: 0 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        {r.tourne ? <Tourne>{dessin}</Tourne> : dessin}
      </View>
    );
  };
  C.estIcone = true;
  return C;
}

export const Activity = icone(DActivity);
export const AlertCircle = icone(DAlertCircle);
export const AlertOctagon = icone(DAlertOctagon);
export const AlertTriangle = icone(DAlertTriangle);
export const ArrowLeft = icone(DArrowLeft);
export const ArrowRight = icone(DArrowRight);
export const Bell = icone(DBell);
export const BookOpen = icone(DBookOpen);
export const Calculator = icone(DCalculator);
export const Camera = icone(DCamera);
export const Check = icone(DCheck);
export const CheckCircle2 = icone(DCheckCircle2);
export const ChevronDown = icone(DChevronDown);
export const ChevronLeft = icone(DChevronLeft);
export const ChevronRight = icone(DChevronRight);
export const ChevronUp = icone(DChevronUp);
export const ClipboardCheck = icone(DClipboardCheck);
export const ClipboardX = icone(DClipboardX);
export const Clock = icone(DClock);
export const Download = icone(DDownload);
export const Droplet = icone(DDroplet);
export const Droplets = icone(DDroplets);
export const Eye = icone(DEye);
export const Filter = icone(DFilter);
export const Fish = icone(DFish);
export const FlaskConical = icone(DFlaskConical);
export const Gem = icone(DGem);
export const Image = icone(DImage);
export const Images = icone(DImages);
export const Info = icone(DInfo);
export const KeyRound = icone(DKeyRound);
export const Layers = icone(DLayers);
export const Loader2 = icone(DLoader2);
export const LogOut = icone(DLogOut);
export const Menu = icone(DMenu);
export const MessageSquare = icone(DMessageSquare);
export const Minus = icone(DMinus);
export const Moon = icone(DMoon);
export const Plus = icone(DPlus);
export const PlusCircle = icone(DPlusCircle);
export const RefreshCw = icone(DRefreshCw);
export const RotateCcw = icone(DRotateCcw);
export const Send = icone(DSend);
export const Server = icone(DServer);
export const Settings = icone(DSettings);
export const Share2 = icone(DShare2);
export const SlidersHorizontal = icone(DSlidersHorizontal);
export const Sun = icone(DSun);
export const SunMoon = icone(DSunMoon);
export const Table2 = icone(DTable2);
export const Trash2 = icone(DTrash2);
export const User = icone(DUser);
export const Utensils = icone(DUtensils);
export const Waves = icone(DWaves);
export const WifiOff = icone(DWifiOff);
export const X = icone(DX);
