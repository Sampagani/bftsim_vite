import * as ImagePicker from 'expo-image-picker';

export type ResultatPhoto =
  | { etat: 'ok'; dataUrl: string; octets: number }
  | { etat: 'annule' }
  | { etat: 'refus' }
  | { etat: 'echec' };

/** Prend une photo ou en choisit une dans la galerie. Elle reste sur le téléphone. */
export async function choisirPhoto(source: 'appareil' | 'galerie'): Promise<ResultatPhoto> {
  try {
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', base64: true, quality: 0.5, exif: false };
    if (source === 'appareil') {
      const droit = await ImagePicker.requestCameraPermissionsAsync();
      if (!droit.granted) return { etat: 'refus' };
    }
    const res = source === 'appareil' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (res.canceled) return { etat: 'annule' };
    const base64 = res.assets[0]?.base64;
    if (!base64) return { etat: 'echec' };
    return { etat: 'ok', dataUrl: `data:${res.assets[0].mimeType ?? 'image/jpeg'};base64,${base64}`, octets: Math.round(base64.length * 0.75) };
  } catch {
    return { etat: 'echec' };
  }
}
