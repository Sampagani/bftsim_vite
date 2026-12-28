/**
 * Mémoire du téléphone avec la même interface que le `localStorage` du site.
 *
 * Tout est lu une fois au démarrage (`chargerStockage`), puis servi depuis la mémoire vive :
 * les écrans gardent des lectures immédiates. Chaque écriture part aussitôt sur le disque.
 * La connexion (qui contient le code d'accès de la ferme) va dans le coffre du système.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const CLE_CONNEXION = 'bftsim_api_config_v1';
const COFFRE = Platform.OS !== 'web';

const memoire = new Map<string, string>();
let file: Promise<unknown> = Promise.resolve();
let surEchec: (() => void) | null = null;

/** Les écritures se suivent dans l'ordre : la dernière valeur écrite est toujours la dernière reçue. */
function enFile(action: () => Promise<unknown>): void {
  file = file.then(action).catch(() => surEchec?.());
}

/** Prévient l'app quand le téléphone refuse d'enregistrer (mémoire pleine). */
export function signalerEchecEcriture(f: (() => void) | null): void {
  surEchec = f;
}

export async function chargerStockage(): Promise<void> {
  const cles = await AsyncStorage.getAllKeys();
  for (const [cle, valeur] of await AsyncStorage.multiGet(cles)) {
    if (valeur !== null) memoire.set(cle, valeur);
  }
  if (COFFRE) {
    const connexion = await SecureStore.getItemAsync(CLE_CONNEXION);
    if (connexion !== null) memoire.set(CLE_CONNEXION, connexion);
  }
}

/** Attend que tout ce qui a été écrit soit sur le disque. */
export function ecrituresTerminees(): Promise<unknown> {
  return file;
}

export const localStorage = {
  getItem(cle: string): string | null {
    return memoire.get(cle) ?? null;
  },
  setItem(cle: string, valeur: string): void {
    if (memoire.get(cle) === valeur) return;
    memoire.set(cle, valeur);
    if (COFFRE && cle === CLE_CONNEXION) enFile(() => SecureStore.setItemAsync(cle, valeur));
    else enFile(() => AsyncStorage.setItem(cle, valeur));
  },
  removeItem(cle: string): void {
    memoire.delete(cle);
    if (COFFRE && cle === CLE_CONNEXION) enFile(() => SecureStore.deleteItemAsync(cle));
    else enFile(() => AsyncStorage.removeItem(cle));
  },
  clear(): void {
    const cles = [...memoire.keys()];
    memoire.clear();
    enFile(() => AsyncStorage.multiRemove(cles.filter((c) => !(COFFRE && c === CLE_CONNEXION))));
    if (COFFRE) enFile(() => SecureStore.deleteItemAsync(CLE_CONNEXION));
  },
};
