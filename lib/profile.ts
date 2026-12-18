import type { SupabaseClient, User } from "@supabase/supabase-js";

// Every logged-in human needs a profiles row: pets.owner_id, likes,
// comments and follows all reference profiles(id). Call this right after
// login (auth callback) and defensively before any owner-scoped write.
//
// ignoreDuplicates means an existing row (with the user's edited
// display_name/city) is never overwritten by a later login.
// Only the id: display_name/city are the user's to edit and must never
// be clobbered by a login-time upsert.
export function profileUpsertPayload(userId: string): { id: string } {
  return { id: userId };
}

export async function ensureProfile(
  supabase: SupabaseClient,
  user: User
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("profiles")
    .upsert(profileUpsertPayload(user.id), {
      onConflict: "id",
      ignoreDuplicates: true,
    });
  return { error: error ? error.message : null };
}
