import type { SupabaseClient, User } from "@supabase/supabase-js";

// Every logged-in human needs a profiles row: pets.owner_id, likes,
// comments and follows all reference profiles(id). Call this right after
// login (auth callback) and defensively before any owner-scoped write.
//
// ignoreDuplicates means an existing row (with the user's edited
// display_name/city) is never overwritten by a later login.
export async function ensureProfile(
  supabase: SupabaseClient,
  user: User
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("profiles")
    .upsert(
      { id: user.id },
      { onConflict: "id", ignoreDuplicates: true }
    );
  return { error: error ? error.message : null };
}
