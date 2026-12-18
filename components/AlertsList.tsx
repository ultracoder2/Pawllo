"use client";

import { useMemo, useState } from "react";
import {
  alertDistanceKm,
  filterAlertsByCity,
  formatDistanceKm,
  sortAlertsByDistance,
  splitAlerts,
  type LatLng,
} from "@/lib/alerts";
import { getCurrentPosition } from "@/lib/geocode";
import type { AlertWithPet } from "@/lib/types";
import AlertCard from "@/components/AlertCard";
import PawMark from "@/components/PawMark";

// Alerts list with city search. Active alerts first (newest first),
// then a "Recently reunited" section when there are found alerts.
export default function AlertsList({
  alerts,
  currentUserId,
}: {
  alerts: AlertWithPet[];
  currentUserId: string | null;
}) {
  const [query, setQuery] = useState("");
  const [viewerPos, setViewerPos] = useState<LatLng | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const { active, reunited } = useMemo(() => {
    const split = splitAlerts(filterAlertsByCity(alerts, query));
    if (viewerPos) split.active = sortAlertsByDistance(split.active, viewerPos);
    return split;
  }, [alerts, query, viewerPos]);

  return (
    <>
      <label className="alert-search">
        Search by city
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Trenton, Hamilton…"
          type="search"
        />
      </label>
      <div className="alert-location">
        <button
          type="button"
          className="button-ghost"
          onClick={async () => {
            setLocError(null);
            try {
              setViewerPos(await getCurrentPosition());
            } catch (e) {
              setLocError(e instanceof Error ? e.message : "Couldn't get your location.");
            }
          }}
        >
          {viewerPos ? "Sorted by distance from you" : "Sort by distance from me"}
        </button>
        {locError && <span className="form-note">{locError}</span>}
      </div>

      {active.length === 0 ? (
        <div className="card empty-state">
          <PawMark size={40} />
          <h2>Every pet is home</h2>
          <p>
            {query
              ? `No active missing-pet alerts matching “${query}”.`
              : "No active missing-pet alerts right now."}
          </p>
        </div>
      ) : (
        active.map((alert) => (
          <AlertCard
            key={alert.id}
            alert={alert}
            isOwner={!!currentUserId && alert.reporter_id === currentUserId}
            distanceLabel={formatDistanceKm(alertDistanceKm(alert, viewerPos))}
          />
        ))
      )}

      {reunited.length > 0 && (
        <>
          <h2 className="reunited-heading">Recently reunited</h2>
          {reunited.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              isOwner={!!currentUserId && alert.reporter_id === currentUserId}
            />
          ))}
        </>
      )}
    </>
  );
}
