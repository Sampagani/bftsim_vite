import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Vrai si le téléphone demande de réduire les animations. */
export function useMouvementReduit(): boolean {
  const [reduit, setReduit] = useState(false);
  useEffect(() => {
    let vivant = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (vivant) setReduit(v); });
    const s = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduit);
    return () => { vivant = false; s.remove(); };
  }, []);
  return reduit;
}
