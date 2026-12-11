import { supabase } from './supabase';

const BUCKET_NAME = 'optica-media';

export async function uploadMedia(file, folder = 'general') {
    const ext = file.name.split('.').pop();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const filePath = `${folder}/${safeName}`;

    const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
    return data.publicUrl;
}

export async function deleteMediaByUrl(publicUrl) {
    if (!publicUrl || !publicUrl.includes(`/object/public/${BUCKET_NAME}/`)) return;

    const path = publicUrl.split(`/object/public/${BUCKET_NAME}/`)[1];
    if (!path) return;

    await supabase.storage.from(BUCKET_NAME).remove([path]);
}