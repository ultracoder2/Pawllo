import type { SupabaseClient } from "@supabase/supabase-js";
import { resizeImageFile } from "@/lib/image-resize";

// Photo uploads go to the "pet-photos" Supabase Storage bucket under
// {user_id}/... — storage policies (see supabase/schema.sql) only let a
// user write inside their own folder, and reads are public.

export const PET_PHOTOS_BUCKET = "pet-photos";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB, matches bucket file_size_limit

export function validatePhoto(file: File): string | null {
  if (!file.type.startsWith("image/")) {
    return "That file isn't an image. Pick a JPG, PNG, WebP or GIF photo.";
  }
  if (file.size > MAX_BYTES) {
    return "That photo is over 10 MB. Pick a smaller one.";
  }
  return null;
}

function extensionFor(file: File): string {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (file.name.includes(".") && fromName && /^[a-z0-9]{2,5}$/.test(fromName))
    return fromName;
  const fromType = file.type.split("/").pop()?.toLowerCase();
  return fromType === "jpeg" ? "jpg" : fromType || "jpg";
}

// Storage path for an upload: {user_id}/{kind}-{uuid}.{ext}. The first
// folder must be the user id — storage policies enforce it.
export function buildPhotoPath(
  userId: string,
  kind: "profile" | "post",
  file: File,
  uuid: string = crypto.randomUUID()
): string {
  return `${userId}/${kind}-${uuid}.${extensionFor(file)}`;
}

// Uploads and returns the public URL, or a human-readable error.
// The bucket-missing case gets a specific message because it's the most
// likely first-run problem: the storage SQL block in schema.sql must be
// run once in the Supabase dashboard before uploads can work.
export async function uploadPetPhoto(
  supabase: SupabaseClient,
  userId: string,
  file: File,
  kind: "profile" | "post"
): Promise<{ url: string | null; error: string | null }> {
  const invalid = validatePhoto(file);
  if (invalid) return { url: null, error: invalid };
  file = await resizeImageFile(file);
  const path = buildPhotoPath(userId, kind, file);
  const { error } = await supabase.storage
    .from(PET_PHOTOS_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) {
    const msg = error.message || "";
    if (/bucket not found/i.test(msg)) {
      return {
        url: null,
        error:
          'Photo storage isn\'t set up yet: the "pet-photos" bucket doesn\'t ' +
          "exist. Run the storage block at the end of supabase/schema.sql " +
          "once in the Supabase dashboard (SQL Editor), then try again — " +
          "or remove the photo and save without one for now.",
      };
    }
    if (/row-level security|unauthorized|permission/i.test(msg)) {
      return {
        url: null,
        error:
          "Upload was blocked by storage permissions. Make sure the " +
          "storage policies at the end of supabase/schema.sql have been " +
          "run in the Supabase dashboard, and that you're logged in.",
      };
    }
    return { url: null, error: `Photo upload failed: ${msg}` };
  }

  const { data } = supabase.storage
    .from(PET_PHOTOS_BUCKET)
    .getPublicUrl(path);
  return { url: data.publicUrl, error: null };
}
