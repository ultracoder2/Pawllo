// Auth helpers shared by the login page and /auth/callback.
// Google OAuth and email magic link both land on /auth/callback.

export const GOOGLE_NOT_ENABLED_MESSAGE =
  "Google sign-in isn't switched on yet — use the email link below.";

const GENERIC_OAUTH_MESSAGE =
  "Google sign-in didn't work. Try again, or use the email link below.";

/** Where Supabase should send the user after Google sign-in. */
export function buildOAuthRedirectUrl(
  origin: string,
  next: string = "/my-pets"
): string {
  return `${origin.replace(/\/+$/, "")}/auth/callback?next=${next}`;
}

/**
 * Turn a Supabase OAuth error into user-facing copy. The common case
 * before setup is finished: the Google provider isn't enabled in the
 * Supabase dashboard yet — say that plainly instead of showing the
 * raw "Unsupported provider" error.
 */
export function mapOAuthError(
  error: { message?: string } | string | null | undefined
): string {
  const message =
    typeof error === "string" ? error : (error?.message ?? "");
  if (/not enabled|unsupported provider/i.test(message)) {
    return GOOGLE_NOT_ENABLED_MESSAGE;
  }
  return GENERIC_OAUTH_MESSAGE;
}

/**
 * Display name from OAuth user_metadata (Google sends full_name + name).
 * Returns null for magic-link users / missing metadata so callers can
 * leave display_name unset instead of writing blanks.
 */
export function extractDisplayName(
  metadata: Record<string, unknown> | null | undefined
): string | null {
  if (!metadata) return null;
  for (const key of ["full_name", "name"]) {
    const value = metadata[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}
