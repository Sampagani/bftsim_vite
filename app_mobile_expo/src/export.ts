import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/** Écrit un fichier texte et ouvre le partage du téléphone (sur le web : téléchargement). */
export async function partagerTexte(nom: string, texte: string): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([texte], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nom;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const fichier = new File(Paths.cache, nom);
  if (fichier.exists) fichier.delete();
  fichier.create();
  await fichier.write(texte);
  try {
    await Sharing.shareAsync(fichier.uri, { mimeType: 'application/json', dialogTitle: 'Exporter mes données' });
  } finally {
    // Copie de travail : ne pas laisser les données de la ferme dans le cache.
    if (fichier.exists) fichier.delete();
  }
}
