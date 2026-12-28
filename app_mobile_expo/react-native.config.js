// Astryx est utilisé dans sa version JavaScript (voir `nativeHosts={null}` dans src/Racine.tsx) :
// son code natif, encore expérimental, n'entre pas dans l'app.
module.exports = {
  dependencies: { '@astryxdesign/react-native': { platforms: { android: null, ios: null } } },
};
