import type { SupabaseClient, User } from "@supabase/supabase-js";
import { extractDisplayName } from "@/lib/auth";

// Every logged-in human needs a profiles row: pets.owner_id, likes,
// comments and follows all reference profiles(id). Call this right after
// login (auth callback) and defensively before any owner-scoped write.
//
// ignoreDuplicates means an existing row (with the user's edited
// display_name/city) is never overwritten by a later login. On a first
// Google login we seed display_name from user_metadata; after that the
// row exists and ignoreDuplicates keeps the user's edits.
export function profileUpsertPayload(
  userId: string,
  displayName?: string | null
): { id: string; display_name?: string } {
  return displayName ? { id: userId, display_name: displayName } : { id: userId };
}

export async function ensureProfile(
  supabase: SupabaseClient,
  user: User
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("profiles")
    .upsert(
      profileUpsertPayload(user.id, extractDisplayName(user.user_metadata)),
      {
        onConflict: "id",
        ignoreDuplicates: true,
      }
    );
  return { error: error ? error.message : null };
}
