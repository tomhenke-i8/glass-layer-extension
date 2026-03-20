import { supabase } from "@/integrations/supabase/client";

const BUCKET = "chat-attachments";

export interface UploadedFile {
  name: string;
  path: string;
  url: string;
  size: number;
  type: string;
}

/**
 * Upload a file to the chat-attachments bucket under the user's folder.
 * Returns the stored path and a signed URL (valid 1 hour).
 */
export async function uploadChatFile(
  userId: string,
  file: File
): Promise<UploadedFile> {
  const ts = Date.now();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${userId}/${ts}-${safeName}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, file, { upsert: false });

  if (error) throw new Error(`Upload failed: ${error.message}`);

  const { data: urlData } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, 3600);

  return {
    name: file.name,
    path: storagePath,
    url: urlData?.signedUrl || "",
    size: file.size,
    type: file.type,
  };
}

/**
 * Delete a file from chat-attachments bucket.
 */
export async function deleteChatFile(storagePath: string): Promise<void> {
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([storagePath]);
  if (error) throw new Error(`Delete failed: ${error.message}`);
}
