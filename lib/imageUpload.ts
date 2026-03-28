import { supabase } from './supabase';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';

export type BucketName = 'salon-images' | 'service-images' | 'package-images' | 'gallery-images';

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

export async function uploadImage(
  uri: string,
  bucket: BucketName,
  fileName?: string
): Promise<UploadResult> {
  try {
    const fileExt = uri.split('.').pop()?.toLowerCase() || 'jpg';
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(7);
    const finalFileName = fileName || `${timestamp}-${randomStr}.${fileExt}`;

    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: 'base64',
    });

    const arrayBuffer = decode(base64);

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(finalFileName, arrayBuffer, {
        contentType: `image/${fileExt}`,
        upsert: false,
      });

    if (error) {
      console.error('Upload error:', error);
      return { success: false, error: error.message };
    }

    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);

    return {
      success: true,
      url: urlData.publicUrl,
    };
  } catch (error: any) {
    console.error('Upload exception:', error);
    return {
      success: false,
      error: error.message || 'Failed to upload image',
    };
  }
}

export async function deleteImage(url: string, bucket: BucketName): Promise<boolean> {
  try {
    const path = url.split(`${bucket}/`)[1];
    if (!path) return false;

    const { error } = await supabase.storage.from(bucket).remove([path]);

    if (error) {
      console.error('Delete error:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Delete exception:', error);
    return false;
  }
}

export function validateImage(uri: string): { valid: boolean; error?: string } {
  const validExtensions = ['jpg', 'jpeg', 'png', 'webp'];
  const fileExt = uri.split('.').pop()?.toLowerCase();

  if (!fileExt || !validExtensions.includes(fileExt)) {
    return {
      valid: false,
      error: 'Invalid file type. Please use JPG, PNG, or WEBP',
    };
  }

  return { valid: true };
}
