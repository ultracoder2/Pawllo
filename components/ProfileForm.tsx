"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ensureProfile } from "@/lib/profile";

// Edit your human profile (display name + city). The row itself is
// created automatically on first login; this just fills in the details.
export default function ProfileForm({
  initialDisplayName,
  initialCity,
}: {
  initialDisplayName: string | null;
  initialCity: string | null;
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialDisplayName ?? "");
  const [city, setCity] = useState(initialCity ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle"
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setStatus("saving");

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    await ensureProfile(supabase, user);

    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.trim() || null,
        city: city.trim() || null,
      })
      .eq("id", user.id);

    if (error) {
      setStatus("error");
      return;
    }
    setStatus("saved");
    router.refresh();
  }

  return (
    <form className="waitlist-form" onSubmit={onSubmit}>
      <label>
        Your name
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Arun"
          autoComplete="name"
        />
      </label>
      <label>
        City
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Trenton, NJ"
          autoComplete="address-level2"
        />
      </label>
      <button type="submit" className="primary" disabled={status === "saving"}>
        {status === "saving" ? "Saving…" : "Save profile"}
      </button>
      {status === "saved" && <p className="form-note" role="status">Saved</p>}
      {status === "error" && (
        <p className="form-note" role="alert">Couldn&apos;t save. Try again.</p>
      )}
    </form>
  );
}
