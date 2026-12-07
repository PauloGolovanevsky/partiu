import * as ImagePicker from 'expo-image-picker';
import { uploadMedia } from '@partiu/shared';
import { supabase } from './supabase';

/** Abre a galeria, recorta e envia a imagem ao Storage. Retorna a URL pública ou null se cancelado. */
export async function pickAndUpload(userId: string, folder: 'avatars' | 'covers' | 'gallery', aspect: [number, number] = [1, 1]): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Permita o acesso às fotos nas configurações do celular.');
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect,
    quality: 0.75,
  });
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) throw new Error('A imagem precisa ter até 5 MB.');
  const buf = await (await fetch(asset.uri)).arrayBuffer();
  return uploadMedia(supabase, userId, buf, asset.mimeType ?? 'image/jpeg', folder);
}
