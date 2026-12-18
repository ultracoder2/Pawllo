"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { confirmationMatches, deletePet } from "@/lib/delete-pet";

// Owner-only danger zone on the pet profile. Two steps, both deliberate:
// open the panel, then type the pet's exact name to enable the button.
// The DB cascades posts/likes/comments/follows/alerts/reminders; photos
// are cleaned up best-effort (see lib/delete-pet.ts). RLS also enforces
// owner-only, so this UI is never the only guard.
export default function DeletePetSection({
  petId,
  petName,
  ownerId,
  photoUrl,
}: {
  petId: string;
  petName: string;
  ownerId: string;
  photoUrl: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState<"idle" | "deleting" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const matches = confirmationMatches(petName, typed);

  function close() {
    setOpen(false);
    setTyped("");
    setError(null);
    setStatus("idle");
  }

  async function onDelete() {
    if (!matches || status === "deleting") return;
    const supabase = createClient();
    if (!supabase) {
      setStatus("error");
      setError("Not connected to Supabase — check .env.local (see README).");
      return;
    }
    setStatus("deleting");
    setError(null);

    const result = await deletePet(supabase, {
      petId,
      petName,
      ownerId,
      photoUrl,
    });

    if (!result.ok) {
      setStatus("error");
      setError(result.error);
      return;
    }
    const params = new URLSearchParams({ deleted: petName });
    if (result.photoWarning) params.set("photos", "failed");
    router.push(`/my-pets?${params.toString()}`);
    router.refresh();
  }

  return (
    <section className="card danger-zone" aria-label={`Delete ${petName}`}>
      <h2>Danger zone</h2>
      {!open ? (
        <>
          <p className="stub-note">
            Remove {petName} from Pawllo permanently.
          </p>
          <button
            type="button"
            className="button-danger-ghost"
            onClick={() => setOpen(true)}
          >
            Delete {petName}
          </button>
        </>
      ) : (
        <div className="delete-pet-confirm">
          <p>
            Deleting <strong>{petName}</strong> permanently removes:
          </p>
          <ul className="delete-pet-list">
            <li>Their profile</li>
            <li>All of their posts, with the likes and comments on them</li>
            <li>Their followers</li>
            <li>Any missing-pet alerts for them</li>
            <li>Their health reminders</li>
            <li>Their photos</li>
          </ul>
          <p>
            <strong>This cannot be undone.</strong> Type{" "}
            <strong>{petName}</strong> to confirm.
          </p>
          <form
            className="waitlist-form delete-pet-form"
            onSubmit={(e) => {
              e.preventDefault();
              onDelete();
            }}
          >
            <label>
              Type {petName}&apos;s name to confirm
              <input
                type="text"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={petName}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            </label>
            {error && (
              <p className="form-note delete-pet-error" role="alert">
                {error}
              </p>
            )}
            <div className="delete-pet-actions">
              <button
                type="submit"
                className="button-danger"
                disabled={!matches || status === "deleting"}
              >
                {status === "deleting"
                  ? `Deleting ${petName}…`
                  : `Delete ${petName} permanently`}
              </button>
              <button
                type="button"
                className="button-ghost"
                onClick={close}
                disabled={status === "deleting"}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
