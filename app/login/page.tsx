"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

// /login — magic-link login via Supabase Auth (no passwords to manage).
//
// TODO (V1):
//  1. Add /auth/callback route handler to exchange the magic-link code
//     for a session (supabase.auth.exchangeCodeForSession).
//  2. After first login, create a profiles row + "add your pet" onboarding.
//  3. Optionally add Google sign-in (Supabase dashboard -> Auth -> Providers).

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error" | "unconfigured"
  >("idle");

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
      options: { emailRedirectTo: `${window.location.origin}/feed` },
    });
    setStatus(error ? "error" : "sent");
  }

  return (
    <div className="card">
      <h1>Log in</h1>
      {status === "sent" ? (
        <p>Check your email — we sent you a login link. 🐾</p>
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
