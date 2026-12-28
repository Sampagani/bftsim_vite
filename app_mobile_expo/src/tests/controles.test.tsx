import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { AstryxAppRoot, InternationalizationProvider } from '@astryxdesign/react-native';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Input, Interrupteur } from '../ui/controles';
import { TEXTES_ASTRYX } from '../ui/textesAstryx';
import { FORMES, THEME_MAREE } from '../ui/themeAstryx';

const mesures = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, right: 0, bottom: 0, left: 0 } };

function afficher(contenu: ReactNode) {
  return render(
    <SafeAreaProvider initialMetrics={mesures}>
      <AstryxAppRoot theme={THEME_MAREE} mode="light" components={FORMES} nativeHosts={null} safeArea={false}>
        <InternationalizationProvider locale="fr" overrides={TEXTES_ASTRYX}>{contenu}</InternationalizationProvider>
      </AstryxAppRoot>
    </SafeAreaProvider>
  );
}
const attendre = () => act(async () => { jest.advanceTimersByTime(1000); });

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => { jest.useRealTimers(); });

test('interrupteur : un appui appelle onToggle une seule fois', async () => {
  const onToggle = jest.fn();
  await afficher(<Interrupteur label="Mode plein soleil" checked={false} onToggle={onToggle} />);
  const piste = screen.getByRole('switch', { name: 'Mode plein soleil' });
  const touche = { nativeEvent: { pageX: 10, pageY: 10, timestamp: 0, touches: [{}], target: 1 } };
  expect(piste.props.onStartShouldSetResponder(touche)).toBe(true);
  await act(async () => {
    piste.props.onResponderGrant(touche);
    piste.props.onResponderRelease({ nativeEvent: { ...touche.nativeEvent, timestamp: 60 } });
  });
  expect(onToggle).toHaveBeenCalledTimes(1);
});

test('date : le champ ouvre un calendrier en français et renvoie le jour choisi', async () => {
  const onChange = jest.fn();
  await afficher(<Input type="date" aria-label="Date de mise en charge" value="2026-12-28" onChange={onChange} />);
  const doigt = userEvent.setup();
  await doigt.press(screen.getByRole('button', { name: /Date de mise en charge/ }));
  await attendre();
  expect(screen.getAllByText(/décembre 2026/i).length).toBeGreaterThan(0);
  await doigt.press(screen.getByRole('button', { name: /15 décembre 2026/ }));
  expect(onChange).toHaveBeenCalledWith({ target: { value: '2026-12-15', checked: false } });
});
