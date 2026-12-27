"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  buildOAuthRedirectUrl,
  mapOAuthError,
  GOOGLE_NOT_ENABLED_MESSAGE,
} from "@/lib/auth";

// /login — Continue with Google (primary, one tap) or email magic link
// (fallback, no password). Both land on /auth/callback, which exchanges
// the code for a session, creates the profiles row, and redirects to
// /my-pets. Google needs one-time setup in Supabase + Google Cloud
// (see docs/RUNBOOK.md); until then the button shows a friendly note.

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error" | "unconfigured"
  >("idle");
  const [googleStatus, setGoogleStatus] = useState<
    "idle" | "redirecting" | "error"
  >("idle");
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [linkError, setLinkError] = useState(false);

  useEffect(() => {
    // /auth/callback redirects here with ?error=link if the magic link
    // was expired/used, or ?error=google-not-enabled if Google OAuth
    // isn't switched on in Supabase yet.
    const error = new URLSearchParams(window.location.search).get("error");
    if (error === "google-not-enabled") {
      setGoogleError(GOOGLE_NOT_ENABLED_MESSAGE);
    } else if (error) {
      setLinkError(true);
    }
  }, []);

  async function onGoogle() {
    const supabase = createClient();
    if (!supabase) {
      setStatus("unconfigured");
      return;
    }
    setGoogleStatus("redirecting");
    setGoogleError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: buildOAuthRedirectUrl(window.location.origin),
      },
    });
    if (error) {
      setGoogleStatus("error");
      setGoogleError(mapOAuthError(error));
    }
    // On success the browser navigates to Google; nothing else to do.
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      setStatus("unconfigured");
      return;
    }
    setStatus("sending");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/my-pets`,
      },
    });
    setStatus(error ? "error" : "sent");
  }

  return (
    <div className="card auth-card">
      <h1>Welcome back</h1>
      <p className="auth-sub">
        One tap with Google, or a magic link by email — no password either
        way.
      </p>
      {linkError && status !== "sent" && (
        <p className="form-note">
          That login link didn&apos;t work — it may have expired or already
          been used. Request a fresh one below.
        </p>
      )}
      {status === "sent" ? (
        <p>Check your email — we sent you a login link.</p>
      ) : (
        <>
          <button
            type="button"
            className="google-button"
            onClick={onGoogle}
            disabled={googleStatus === "redirecting"}
          >
            <GoogleMark />
            {googleStatus === "redirecting"
              ? "Taking you to Google…"
              : "Continue with Google"}
          </button>
          {googleError && <p className="form-note" role="alert">{googleError}</p>}
          <div className="auth-divider" aria-hidden="true">
            <span>or</span>
          </div>
          <form className="waitlist-form" onSubmit={onSubmit}>
            <label>
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>
            <button
              type="submit"
              className="primary"
              disabled={status === "sending"}
            >
              {status === "sending" ? "Sending…" : "Email me a login link"}
            </button>
            {status === "unconfigured" && (
              <p className="form-note">
                Auth isn&apos;t connected yet — add your Supabase keys to{" "}
                <code>.env.local</code> (see README).
              </p>
            )}
            {status === "error" && (
              <p className="form-note" role="alert">Couldn&apos;t send the link. Try again.</p>
            )}
          </form>
        </>
      )}
      <p className="stub-note auth-legal">
        By signing in you agree to our <Link href="/terms">Terms</Link> and{" "}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </div>
  );
}
