import type { SupabaseClient } from "@supabase/supabase-js";
import { PET_PHOTOS_BUCKET } from "@/lib/storage";

// Deleting a pet. The database does the heavy lifting: every table that
// references pets (posts, follows, missing_alerts, health_reminders)
// has ON DELETE CASCADE in supabase/schema.sql, and likes/comments
// cascade from posts — so one DELETE on the pets row removes the whole
// graph atomically. RLS ("pets owner delete": auth.uid() = owner_id)
// means only the owner can do it; unowned seed pets (owner_id null)
// match nobody and cannot be deleted until claimed.
//
// Photos in the pet-photos bucket are NOT covered by FK cascades, so
// they are removed best-effort after the row is gone. A storage failure
// never blocks or undoes the deletion — it is reported as a warning.

export function canDeletePet({
  userId,
  ownerId,
}: {
  userId: string | null;
  ownerId: string | null;
}): boolean {
  return !!userId && !!ownerId && userId === ownerId;
}

// Typed-name confirmation. Exact match (case-sensitive) after trimming
// surrounding whitespace — deliberate friction against accidents.
export function confirmationMatches(petName: string, typed: string): boolean {
  return typed.trim() === petName;
}

// "https://<ref>.supabase.co/storage/v1/object/public/pet-photos/<path>"
// -> "<path>". Anything else (external images, other buckets) -> null.
export function storagePathFromPublicUrl(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${PET_PHOTOS_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const raw = url.slice(idx + marker.length).split(/[?#]/)[0];
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

// Bucket paths for a pet's profile + post photos. Only paths inside the
// owner's folder are returned — storage RLS only allows deleting those,
// and anything else isn't ours to remove.
export function collectPetPhotoPaths({
  ownerId,
  photoUrl,
  postImageUrls,
}: {
  ownerId: string;
  photoUrl: string | null | undefined;
  postImageUrls: (string | null | undefined)[];
}): string[] {
  const paths = new Set<string>();
  for (const url of [photoUrl, ...postImageUrls]) {
    const path = storagePathFromPublicUrl(url);
    if (path && path.startsWith(`${ownerId}/`)) paths.add(path);
  }
  return [...paths];
}

export interface DeletePetResult {
  ok: boolean;
  error: string | null;
  // Set when the pet is deleted but some photos could not be removed.
  photoWarning: string | null;
}

export async function deletePet(
  supabase: SupabaseClient,
  {
    petId,
    petName,
    ownerId,
    photoUrl,
  }: {
    petId: string;
    petName: string;
    ownerId: string;
    photoUrl: string | null;
  }
): Promise<DeletePetResult> {
  // Collect post photo URLs first — after the row delete cascades, the
  // posts (and their image_url values) are gone. A lookup failure only
  // means orphaned photos, so it warns instead of blocking.
  let postImageUrls: (string | null)[] = [];
  let photoWarning: string | null = null;
  const { data: posts, error: postsError } = await supabase
    .from("posts")
    .select("image_url")
    .eq("pet_id", petId);
  if (postsError) {
    photoWarning =
      `${petName} was deleted, but we couldn't look up all of their ` +
      "photos, so some photo files may remain in storage.";
    console.warn("deletePet: post photo lookup failed", postsError.message);
  } else {
    postImageUrls = (posts ?? []).map(
      (p: { image_url: string | null }) => p.image_url
    );
  }

  // The delete itself. owner_id is in the WHERE clause as well as RLS,
  // and .select() lets us detect the 0-rows case (not the owner, or
  // already deleted) instead of silently "succeeding".
  const { data: deleted, error: deleteError } = await supabase
    .from("pets")
    .delete()
    .eq("id", petId)
    .eq("owner_id", ownerId)
    .select("id");

  if (deleteError) {
    return {
      ok: false,
      error: `Couldn't delete ${petName}: ${deleteError.message}`,
      photoWarning: null,
    };
  }
  if (!deleted || deleted.length === 0) {
    return {
      ok: false,
      error:
        `${petName} couldn't be deleted — only their owner can delete ` +
        "a pet, and they may already be gone.",
      photoWarning: null,
    };
  }

  // Row (and everything cascading from it) is gone. Photo cleanup is
  // best-effort from here.
  const paths = collectPetPhotoPaths({ ownerId, photoUrl, postImageUrls });
  if (paths.length > 0) {
    const { error: removeError } = await supabase.storage
      .from(PET_PHOTOS_BUCKET)
      .remove(paths);
    if (removeError) {
      photoWarning =
        `${petName} was deleted, but some of their photos couldn't be ` +
        "removed from storage.";
      console.warn("deletePet: photo cleanup failed", removeError.message);
    }
  }

  return { ok: true, error: null, photoWarning };
}
