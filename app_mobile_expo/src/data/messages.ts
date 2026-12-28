/**
 * Catalogue centralisé des messages français de BFTSim.
 * Règles éditoriales :
 * - Ton calme, factuel, sans jargon ni blâme.
 * - Succès : une seule ligne claire (ce qui a été fait).
 * - Erreur : cause probable + action concrète suivante.
 * - État vide : pourquoi la zone est vide + action suivante.
 * - Confirmation obligatoire avant toute action irréversible.
 * - Typographie française : espaces insécables (\u00A0) avant :, ;, ?, ! et autour des guillemets « ».
 */

export const MESSAGES = {
  success: {
    simulationComputed: (name: string) =>
      `Simulation calculée pour «\u00A0${name}\u00A0»\u00A0; les résultats sont à jour.`,
    scenarioCreated: (name: string) => `Scénario «\u00A0${name}\u00A0» créé et ouvert dans l’éditeur.`,
    scenarioDuplicated: (name: string) => `Copie créée\u00A0: «\u00A0${name}\u00A0».`,
    scenarioDeleted: (name: string) => `Scénario «\u00A0${name}\u00A0» supprimé.`,
    tankCreated: (name: string) => `Bassin «\u00A0${name}\u00A0» enregistré et ajouté à l’historique.`,
    measurementSaved: (tank: string) => `Relevé enregistré pour ${tank}.`,
    tssSaved: (value: string) => `Calcul MES gardé sur ce téléphone (${value}\u00A0mg/L), pas envoyé au serveur.`,
    eveningReportSaved: (tank: string) => `Bilan du soir enregistré dans l’historique de ${tank}.`,
    profileSaved: 'Profil mis à jour sur cet appareil.',
    notificationsRead: 'Toutes les notifications sont marquées comme lues.',
    exportReady: 'Export JSON téléchargé (bftsim-donnees.json).',
    logoutDone: 'Session fermée\u00A0; vos données restent enregistrées sur cet appareil.',
    accountDeleted: 'Toutes les données locales ont été effacées de cet appareil.',
    carbonCleared: 'Valeurs effacées. Vous pouvez les rétablir ou saisir un nouveau calcul.',
    carbonRestored: 'Valeurs précédentes rétablies.',
    ammoniaResolved: 'Alerte ammoniac marquée comme traitée. Surveillez le prochain relevé TAN.',
    serverConnected: (farm: string) => `Connecté à la ferme «\u00A0${farm}\u00A0».`,
    syncDone: (count: number) =>
      `${count}\u00A0${count > 1 ? 'entrées synchronisées' : 'entrée synchronisée'} avec le serveur.`,
    syncQueued: 'Enregistré hors-ligne\u00A0; la synchronisation partira automatiquement au retour du réseau.',
    serverDisconnected: 'Connexion au serveur fermée\u00A0; l’application continue en mode hors-ligne.',
  },

  errors: {
    exportFailed:
      'L’export JSON n’a pas abouti (mémoire du téléphone pleine ou partage impossible). Libérez de la place puis réessayez.',
    storageResetFailed:
      'Impossible d’effacer toutes les données locales du téléphone. Réessayez, ou effacez les données de l’app dans les réglages du téléphone.',
    photoReadFailed:
      'Ce fichier image n’a pas pu être lu (format non pris en charge ou fichier abîmé). Choisissez une image JPG, PNG ou WebP.',
    storageWriteFailed:
      'Le téléphone n’a pas pu enregistrer. Libérez de la place, puis refaites la saisie.',
    photoPermission:
      'L’app n’a pas le droit d’utiliser l’appareil photo. Autorisez-le dans les réglages du téléphone, ou choisissez une photo de la galerie.',
    photoTooLarge:
      'Cette image est trop lourde et risque de saturer la mémoire locale. Choisissez une photo plus légère.',
    densityTooHigh:
      'La densité dépasse 300\u00A0poissons/m³, ce qui expose le bassin à un manque d’oxygène. Réduisez l’effectif ou augmentez le volume utile.',
    lastScenarioLocked:
      'Au moins un scénario doit rester actif pour afficher les résultats. Dupliquez-le ou créez-en un autre avant de supprimer.',
  },

  empty: {
    compareTitle: 'Aucun scénario sélectionné',
    compareBody:
      'La comparaison est vide car aucun scénario n’est coché. Ajoutez-en jusqu’à 4 ci-dessous pour comparer leurs courbes et leur rentabilité.',
    journalFiltered:
      'Aucun événement ne correspond à vos filtres actuels sur ce scénario. Réinitialisez les filtres pour revoir tout le cycle.',
    historyFiltered:
      'Aucune action n’est enregistrée pour ce jour et cette catégorie. Changez de filtre ou affichez toutes les entrées.',
    notificationsTitle: 'Aucune notification en attente',
    notificationsBody:
      'Le serveur ne signale rien aujourd’hui.',
    tssHistory:
      'Aucune mesure MES enregistrée pour le moment. Ouvrez le calculateur TSS après un essai au cône d’Imhoff pour suivre votre historique.',
  },

  confirm: {
    deleteScenarioTitle: (name: string) => `Supprimer «\u00A0${name}\u00A0»\u00A0?`,
    deleteScenarioBody:
      'Cette action est définitive\u00A0: le scénario et ses réglages seront retirés de cet appareil et de la comparaison.',
    deleteAccountTitle: 'Effacer les données de ce téléphone\u00A0?',
    deleteAccountBody:
      'Cette action est irréversible\u00A0: elle efface uniquement les données enregistrées sur ce téléphone (profil, réglages, cache et file locale), pas votre ferme ni les données déjà reçues par le serveur.',
    deleteAccountWithQueueBody: (pendingCount: number) =>
      `Attention\u00A0: ${pendingCount}\u00A0${
        pendingCount > 1 ? 'saisies non envoyées restent' : 'saisie non envoyée reste'
      } dans la file hors ligne et ${
        pendingCount > 1 ? 'seront définitivement perdues' : 'sera définitivement perdue'
      }. Cette action efface uniquement les données de ce téléphone, pas votre ferme sur le serveur.`,
    clearCarbonTitle: 'Effacer les valeurs saisies\u00A0?',
    clearCarbonBody:
      'Les champs aliment, protéine et oxygène seront vidés. Vous pourrez tout de même rétablir les dernières valeurs si besoin.',
  },

  levelLabels: {
    urgence: 'Urgence',
    vigilance: 'Vigilance',
    stable: 'Info',
    success: 'Succès',
    error: 'Erreur',
  },
} as const;
