import { AstryxAppRoot, InternationalizationProvider } from '@astryxdesign/react-native';
import { DMMono_400Regular } from '@expo-google-fonts/dm-mono/400Regular';
import { DMMono_500Medium } from '@expo-google-fonts/dm-mono/500Medium';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_400Regular_Italic } from '@expo-google-fonts/dm-sans/400Regular_Italic';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_500Medium_Italic } from '@expo-google-fonts/dm-sans/500Medium_Italic';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_600SemiBold_Italic } from '@expo-google-fonts/dm-sans/600SemiBold_Italic';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { DMSans_700Bold_Italic } from '@expo-google-fonts/dm-sans/700Bold_Italic';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Fraunces_600SemiBold_Italic } from '@expo-google-fonts/fraunces/600SemiBold_Italic';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import App from './App';
import { chargerStockage } from './stockage';
import { ICONES_ASTRYX } from './ui/iconesAstryx';
import { TEXTES_ASTRYX } from './ui/textesAstryx';
import { PALETTES, useMode } from './ui/theme';
import { FORMES, THEME_MAREE, THEME_SOLEIL } from './ui/themeAstryx';

void SplashScreen.preventAutoHideAsync();

const POLICES = {
  'DM Sans': { 400: 'DMSans_400Regular', 500: 'DMSans_500Medium', 600: 'DMSans_600SemiBold', 700: 'DMSans_700Bold' },
  Figtree: { 400: 'DMSans_400Regular', 500: 'DMSans_500Medium', 600: 'DMSans_600SemiBold', 700: 'DMSans_700Bold' },
};

export default function Racine() {
  const [policesPretes, erreurPolices] = useFonts({
    DMMono_400Regular, DMMono_500Medium, DMSans_400Regular, DMSans_400Regular_Italic, DMSans_500Medium, DMSans_500Medium_Italic,
    DMSans_600SemiBold, DMSans_600SemiBold_Italic, DMSans_700Bold, DMSans_700Bold_Italic, Fraunces_600SemiBold, Fraunces_600SemiBold_Italic,
  });
  const [memoirePrete, setMemoirePrete] = useState(false);

  useEffect(() => {
    // Si la lecture échoue, l'app s'ouvre quand même, comme au premier lancement.
    void chargerStockage().catch(() => {}).finally(() => setMemoirePrete(true));
  }, []);

  const pret = memoirePrete && (policesPretes || erreurPolices !== null);
  useEffect(() => {
    if (pret) void SplashScreen.hideAsync();
  }, [pret]);

  if (!pret) return null;
  return (
    <SafeAreaProvider>
      <Cadre />
    </SafeAreaProvider>
  );
}

function Cadre() {
  const mode = useMode();
  const insets = useSafeAreaInsets();
  return (
    <AstryxAppRoot
      theme={mode === 'soleil' ? THEME_SOLEIL : THEME_MAREE}
      mode={mode === 'nuit' ? 'dark' : 'light'}
      fonts={POLICES}
      icons={ICONES_ASTRYX}
      components={FORMES}
      insets={insets}
      nativeHosts={null}
      safeArea={false}
    >
      <InternationalizationProvider locale="fr" overrides={TEXTES_ASTRYX}>
        <StatusBar style={mode === 'nuit' ? 'light' : 'dark'} />
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: PALETTES[mode].canvas }}>
          <App />
        </KeyboardAvoidingView>
      </InternationalizationProvider>
    </AstryxAppRoot>
  );
}
