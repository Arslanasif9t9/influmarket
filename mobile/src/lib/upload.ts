// Image uploads → Supabase Storage bucket "im-uploads" (public-read,
// unguessable paths — MVP tradeoff, see PLANNING.md §15D).
// In demo mode the local device URI is returned unchanged.
import { newId } from '@/lib/repo';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const BUCKET = 'im-uploads';

export async function uploadImage(localUri: string, folder: string): Promise<string> {
  if (!isSupabaseConfigured) return localUri;

  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();

  const rawExt = localUri.split('.').pop()?.split('?')[0]?.toLowerCase() ?? 'jpg';
  const ext = ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt) ? rawExt : 'jpg';
  const path = `${folder}/${newId('img')}.${ext}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, arrayBuffer, {
    contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
  });
  if (error) throw new Error(`Upload failed: ${error.message}`);

  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
