"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { buildWaitlistEntry } from "@/lib/validation";

// Waitlist signup form. Inserts into the `waitlist` table (see
// supabase/schema.sql). The has_pet toggle is the important bit of data:
// it tells you whether owners or non-owners want Pawllo more.

type Status = "idle" | "submitting" | "done" | "already" | "error" | "unconfigured";

export default function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [hasPet, setHasPet] = useState(true);
  const [petName, setPetName] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      setStatus("unconfigured");
      return;
    }
    setStatus("submitting");
    const { error } = await supabase
      .from("waitlist")
      .insert(buildWaitlistEntry({ email, hasPet, petName, city }));
    if (!error) {
      setStatus("done");
    } else if (error.code === "23505") {
      // Unique violation on email — they're already in line. Good problem.
      setStatus("already");
    } else {
      setStatus("error");
    }
  }

  if (status === "done" || status === "already") {
    return (
      <div className="card" role="status">
        <h2>{status === "done" ? "You're in line" : "Already in line"}</h2>
        <p>
          Truffle and Waffle are #1 and #2. We&apos;ll email you when Pawllo
          opens in your city.
        </p>
      </div>
    );
  }

  return (
    <form className="card waitlist-form" onSubmit={onSubmit}>
      <div className="toggle-row" role="group" aria-label="Do you have a pet?">
        <button
          type="button"
          className={hasPet ? "toggle active" : "toggle"}
          aria-pressed={hasPet}
          onClick={() => setHasPet(true)}
        >
          I have a pet
        </button>
        <button
          type="button"
          className={!hasPet ? "toggle active" : "toggle"}
          aria-pressed={!hasPet}
          onClick={() => setHasPet(false)}
        >
          I just love pets
        </button>
      </div>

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

      {hasPet && (
        <label>
          Pet&apos;s name (optional)
          <input
            value={petName}
            onChange={(e) => setPetName(e.target.value)}
            placeholder="Truffle"
          />
        </label>
      )}

      <label>
        City (optional)
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Trenton, NJ"
          autoComplete="address-level2"
        />
      </label>

      <button type="submit" className="primary" disabled={status === "submitting"}>
        {status === "submitting" ? "Joining…" : "Join the waitlist"}
      </button>

      {status === "unconfigured" && (
        <p className="form-note">
          Waitlist isn&apos;t connected yet — add your Supabase keys to{" "}
          <code>.env.local</code> (see README) and this form goes live.
        </p>
      )}
      {status === "error" && (
        <p className="form-note" role="alert">Something went wrong. Please try again.</p>
      )}
    </form>
  );
}
