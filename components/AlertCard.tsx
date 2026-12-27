"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { canTransitionAlertStatus, contactLinks } from "@/lib/alerts";
import type { AlertStatus, AlertWithPet } from "@/lib/types";
import PawMark from "@/components/PawMark";
import StickerBadge from "@/components/StickerBadge";
import ReportMissingForm from "@/components/ReportMissingForm";

// One missing-pet alert. Contact info stays hidden until a finder taps
// "I spotted this pet". The reporter/owner additionally gets
// mark-found / close / edit actions.
export default function AlertCard({
  alert,
  isOwner,
  distanceLabel,
}: {
  alert: AlertWithPet;
  isOwner: boolean;
  distanceLabel?: string | null;
}) {
  const router = useRouter();
  const [revealed, setRevealed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pet = alert.pet;
  const links = contactLinks(alert);
  const found = alert.status === "found";

  async function transition(to: AlertStatus) {
    if (!canTransitionAlertStatus(alert.status, to)) return;
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase
      .from("missing_alerts")
      .update({ status: to, resolved_at: new Date().toISOString() })
      .eq("id", alert.id);
    setBusy(false);
    if (updateError) {
      setError(`Couldn't update the alert: ${updateError.message}`);
      return;
    }
    router.refresh();
  }

  return (
    <article className={`card alert-card${found ? " alert-found" : ""}`}>
      <div className="alert-card-head">
        {pet?.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pet.photo_url} alt="" loading="lazy" decoding="async" className="alert-photo" />
        ) : (
          <div className="alert-photo alert-photo-placeholder">
            <PawMark size={36} />
          </div>
        )}
        <div className="alert-card-title">
          <StickerBadge rotate={-5} tone={found ? "teal" : "coral"}>
            {found ? "REUNITED" : "MISSING"}
          </StickerBadge>
          <h2>
            {pet ? (
              <Link href={`/pets/${pet.id}`}>{pet.name}</Link>
            ) : (
              "Unknown pet"
            )}
            {pet?.breed ? ` · ${pet.breed}` : ""}
          </h2>
          <p className="alert-meta">
            {found ? "Reunited" : "Last seen"} in {alert.city}
            {alert.last_seen_at &&
              ` · ${new Date(alert.last_seen_at).toLocaleString()}`}
          </p>
          {pet?.microchip_id && (
            <p className="microchip-note">
              <PawMark size={14} /> Microchip: {pet.microchip_id}
            </p>
          )}
        </div>
      </div>

      {alert.description && <p>{alert.description}</p>}
      <p className="stub-note">
        {distanceLabel ? `${distanceLabel} · ` : ""}
        Alert radius: {alert.radius_km} km · Reported{" "}
        {new Date(alert.created_at).toLocaleString()}
      </p>

      {!found && !revealed && (
        <button
          type="button"
          className="primary"
          aria-expanded={revealed}
          aria-controls={`alert-contact-${alert.id}`}
          onClick={() => setRevealed(true)}
        >
          I spotted this pet
        </button>
      )}
      {!found && revealed && (
        <div className="alert-contact" id={`alert-contact-${alert.id}`}>
          {links.tel && alert.contact_phone && (
            <a className="button-link" href={links.tel}>
              Call {alert.contact_phone}
            </a>
          )}
          {links.mailto && alert.contact_email && (
            <a className="button-link" href={links.mailto}>
              Email {alert.contact_email}
            </a>
          )}
          {!links.tel && !links.mailto && (
            <p className="stub-note">No contact info on this alert yet.</p>
          )}
        </div>
      )}

      {isOwner && !found && alert.status === "active" && (
        <div className="alert-owner-actions">
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => transition("found")}
          >
            Mark found
          </button>
          <button
            type="button"
            className="button-ghost"
            disabled={busy}
            onClick={() => setEditing((v) => !v)}
          >
            Edit alert
          </button>
          <button
            type="button"
            className="button-ghost"
            disabled={busy}
            onClick={() => transition("closed")}
          >
            Close alert
          </button>
        </div>
      )}
      {editing && pet && (
        <ReportMissingForm
          petId={pet.id}
          petName={pet.name}
          alert={alert}
          onDone={() => setEditing(false)}
        />
      )}
      {error && <p className="form-note" role="alert">{error}</p>}
    </article>
  );
}
