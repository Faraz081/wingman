// Address search (geocoding) and "what's at this point?" (reverse geocoding) via MapTiler.
// Uses the same key as the map tiles. One request per search / pin move.

const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY;
const BASE_URL = 'https://api.maptiler.com/geocoding';

// Countries Wingman serves. Search results are limited to these.
export const SEARCH_COUNTRIES = ['pk', 'sa', 'us'];

function baseParams(extra = {}) {
  if (!MAPTILER_KEY) throw new Error('Map search is not set up (missing map key)');
  return new URLSearchParams({ key: MAPTILER_KEY, language: 'en', ...extra });
}

const round6 = (n) => Number(Number(n).toFixed(6));

// Text → up to 5 places [{ id, label, lat, lng }], best match first.
// `near` ({ lat, lng }) makes nearby results rank higher.
export async function searchPlaces(query, { near, countries = SEARCH_COUNTRIES } = {}) {
  const text = String(query || '').trim().slice(0, 200);
  if (text.length < 3) return [];

  const params = baseParams({ limit: '5', country: countries.join(',') });
  if (near) params.set('proximity', `${near.lng},${near.lat}`); // longitude first!

  const res = await fetch(`${BASE_URL}/${encodeURIComponent(text)}.json?${params}`);
  if (!res.ok) throw new Error('Could not search for that place. Please try again.');
  const data = await res.json();

  return (data.features || [])
    .filter((f) => Array.isArray(f.center) && f.center.length === 2)
    .map((f) => ({
      id: f.id,
      label: f.place_name || f.text,
      lat: round6(f.center[1]),
      lng: round6(f.center[0]),
    }));
}

// Point → a readable address (or null if nothing found)
export async function reverseGeocode({ lat, lng }) {
  const params = baseParams({ limit: '1' });
  const res = await fetch(`${BASE_URL}/${lng},${lat}.json?${params}`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.features?.[0]?.place_name || null;
}