import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Appelle `f` au retour du réseau et au retour dans l'app. */
export function surRetour(f: () => void): () => void {
  let enLigne = true;
  const reseau = NetInfo.addEventListener((e) => {
    const maintenant = e.isConnected !== false;
    if (maintenant && !enLigne) f();
    enLigne = maintenant;
  });
  const app = AppState.addEventListener('change', (etat) => { if (etat === 'active') f(); });
  return () => { reseau(); app.remove(); };
}

export function appVisible(): boolean {
  return AppState.currentState !== 'background';
}

export function useOnlineStatus(): boolean {
  const [enLigne, setEnLigne] = useState(true);
  useEffect(() => NetInfo.addEventListener((e) => setEnLigne(e.isConnected !== false)), []);
  return enLigne;
}
