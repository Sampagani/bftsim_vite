const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const adaptateur = require.resolve('./web-astryx/rn-web-astryx.js');
const accessibilite = require.resolve('./web-astryx/accessibilite.js');
const vide = require.resolve('./web-astryx/vide.js');

// Aperçu dans le navigateur seulement : Astryx vise Android et iOS, l'adaptateur comble ce qui manque au web.
config.resolver.resolveRequest = (contexte, nom, plateforme) => {
  if (plateforme === 'web') {
    if (/^react-native(-web\/dist\/index)?$/.test(nom) && /@astryxdesign/.test(contexte.originModulePath)) {
      return { type: 'sourceFile', filePath: adaptateur };
    }
    if (/^react-native-web\/dist\/exports\/AccessibilityInfo$/.test(nom) && /@astryxdesign/.test(contexte.originModulePath)) {
      return { type: 'sourceFile', filePath: accessibilite };
    }
    if (/^react-native\/(Libraries|src|react-private)/.test(nom)) return { type: 'sourceFile', filePath: vide };
  }
  return contexte.resolveRequest(contexte, nom, plateforme);
};

module.exports = config;
