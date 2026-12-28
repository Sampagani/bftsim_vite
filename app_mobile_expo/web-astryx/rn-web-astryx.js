// react-native-web n'a pas ces fonctions du natif : Astryx dessine alors ses versions JavaScript.
const React = require('react');
const RNW = require('react-native-web/dist/index');

// Un navigateur n'a pas de moteur d'animation natif : on neutralise le passage en natif.
function neutraliser(valeur) {
  for (let p = Object.getPrototypeOf(valeur); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
    if (Object.prototype.hasOwnProperty.call(p, '__makeNative')) p.__makeNative = () => {};
  }
}
neutraliser(new RNW.Animated.Value(0));
neutraliser(new RNW.Animated.Value(0).interpolate({ inputRange: [0, 1], outputRange: [0, 1] }));

const Vide = () => null;
const COMPLEMENTS = {
  codegenNativeComponent: () => Vide,
  codegenNativeCommands: () => new Proxy({}, { get: () => () => {} }),
  TurboModuleRegistry: {
    get: () => null,
    getEnforcing: () => { throw new Error('Module natif absent du navigateur'); },
  },
  PlatformColor: () => 'transparent',
  DynamicColorIOS: (c) => c.light,
  AccessibilityInfo: require('./accessibilite').default,
  useAnimatedValue: (v) => {
    const ref = React.useRef(null);
    if (!ref.current) ref.current = new RNW.Animated.Value(v);
    return ref.current;
  },
};

module.exports = new Proxy(RNW, { get: (o, k) => (k in COMPLEMENTS ? COMPLEMENTS[k] : o[k]) });
