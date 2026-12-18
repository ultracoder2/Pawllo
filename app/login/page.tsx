"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// /login — magic-link login via Supabase Auth (no passwords to manage).
// The link lands on /auth/callback, which exchanges the code for a
// session, creates the profiles row, and redirects to /my-pets.
//
// TODO (V1, next): optionally add Google sign-in
// (Supabase dashboard -> Auth -> Providers).

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error" | "unconfigured"
  >("idle");

  const [linkError, setLinkError] = useState(false);

  useEffect(() => {
    // /auth/callback redirects here with ?error=link if the magic link
    // was expired or already used.
    if (new URLSearchParams(window.location.search).has("error")) {
      setLinkError(true);
    }
  }, []);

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
      <p className="auth-sub">Log in with a magic link — no password to remember.</p>
      {linkError && status !== "sent" && (
        <p className="form-note">
          That login link didn&apos;t work — it may have expired or already
          been used. Request a fresh one below.
        </p>
      )}
      {status === "sent" ? (
        <p>Check your email — we sent you a login link.</p>
      ) : (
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
            <p className="form-note">Couldn&apos;t send the link. Try again.</p>
          )}
        </form>
      )}
    </div>
  );
}
