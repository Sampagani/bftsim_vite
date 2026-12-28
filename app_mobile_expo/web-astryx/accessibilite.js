// Annonces des lecteurs d'écran : fonctions du natif que le navigateur n'a pas.
const RNW = require('react-native-web/dist/index');

Object.defineProperty(exports, '__esModule', { value: true });
exports.default = { ...RNW.AccessibilityInfo, sendAccessibilityEvent: () => {}, announceForAccessibilityWithOptions: () => {} };
