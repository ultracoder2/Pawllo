// Free reverse geocoding via OpenStreetMap Nominatim (no API key).
// Best-effort: returns a "City, ST" label or null on any failure —
// callers fall back to the typed city / approximate coordinates.

export async function reverseGeocodeCity(
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const a = data?.address ?? {};
    const city = a.city || a.town || a.village || a.suburb || a.county;
    if (!city) return null;
    return a.state ? `${city}, ${a.state}` : city;
  } catch {
    return null;
  }
}

export function getCurrentPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation isn't available in this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => reject(new Error("Couldn't get your location — check browser permission.")),
      { timeout: 10000, maximumAge: 300000 }
    );
  });
}
