import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";

// /auth/callback — where both the magic link and Google OAuth land.
// Exchanges the one-time code for a session (sets cookies), makes sure
// a profiles row exists (seeding display_name from Google metadata on
// first login, never overwriting edits), then sends the user on to
// ?next= (default /my-pets).

function safeNext(raw: string | null): string {
  // Only same-site paths, never an open redirect.
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/my-pets";
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  // OAuth providers report failures here instead of sending a code.
  const oauthError =
    searchParams.get("error_description") ?? searchParams.get("error");
  if (oauthError) {
    const notEnabled = /not enabled|unsupported provider/i.test(oauthError);
    return NextResponse.redirect(
      `${origin}/login?error=${notEnabled ? "google-not-enabled" : "link"}`
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?error=unconfigured`);
  }

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      await ensureProfile(supabase, data.user);
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=link`);
}
