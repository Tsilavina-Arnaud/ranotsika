export type GeocodeResult = {
  latitude: number;
  longitude: number;
  displayName: string;
};

type CacheEntry = { value: GeocodeResult | null; expiresAt: number };

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const MADAGASCAR_VIEWBOX = "43.0,-25.7,50.7,-11.5";
const POSITIVE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const NEGATIVE_TTL_MS = 30 * 60 * 1000;
const MIN_INTERVAL_MS = 1100;

const cache = new Map<string, CacheEntry>();
let queue: Promise<unknown> = Promise.resolve();
let lastFetchAt = 0;

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(() => undefined, () => undefined);
  return run;
}

function cleanPart(value?: string | null) {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

function joinUniqueParts(parts: Array<string | null | undefined>) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    const cleaned = cleanPart(part);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out.join(", ");
}

function isInMadagascar(lat: number, lon: number) {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -26 && lat <= -11 && lon >= 43 && lon <= 51;
}

function readCache(key: string): GeocodeResult | null | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

function writeCache(key: string, value: GeocodeResult | null, ttlMs: number) {
  if (cache.size >= 1000) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

async function searchNominatim(query: string): Promise<GeocodeResult | null> {
  const trimmed = cleanPart(query);
  if (trimmed.length < 3) return null;

  const cacheKey = trimmed.toLowerCase();
  const cached = readCache(cacheKey);
  if (cached !== undefined) return cached;

  return enqueue(async () => {
    const cachedInQueue = readCache(cacheKey);
    if (cachedInQueue !== undefined) return cachedInQueue;

    const waitMs = Math.max(0, MIN_INTERVAL_MS - (Date.now() - lastFetchAt));
    if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
    lastFetchAt = Date.now();

    const url = new URL(NOMINATIM_URL);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "3");
    url.searchParams.set("countrycodes", "mg");
    url.searchParams.set("viewbox", MADAGASCAR_VIEWBOX);
    url.searchParams.set("bounded", "1");
    url.searchParams.set("q", trimmed);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent": "RanotsikaApp/1.0 (water-point-geocoder)",
          "Accept-Language": "fr,mg",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      });

      if (!response.ok) return null;

      const rows = (await response.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
      let result: GeocodeResult | null = null;
      for (const row of rows ?? []) {
        const latitude = Number(row.lat);
        const longitude = Number(row.lon);
        if (isInMadagascar(latitude, longitude)) {
          result = { latitude, longitude, displayName: row.display_name || trimmed };
          break;
        }
      }

      writeCache(cacheKey, result, result ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS);
      return result;
    } catch {
      return null;
    }
  });
}

export async function geocodeText(query: string): Promise<GeocodeResult | null> {
  const cleaned = cleanPart(query);
  if (cleaned.length < 3) return null;
  return searchNominatim(/madagascar/i.test(cleaned) ? cleaned : `${cleaned}, Madagascar`);
}

export type WaterPointGeocodeInput = {
  name?: string | null;
  address?: string | null;
  fokontany?: string | null;
  neighborhood?: string | null;
  commune?: string | null;
  district?: string | null;
  region?: string | null;
};

export async function geocodeWaterPointAddress(
  point: WaterPointGeocodeInput,
  options?: { maxAttempts?: number },
): Promise<GeocodeResult | null> {
  const candidates = [
    joinUniqueParts([point.address, point.fokontany, point.commune, point.district, point.region]),
    joinUniqueParts([point.fokontany, point.commune, point.district, point.region]),
    joinUniqueParts([point.neighborhood, point.commune, point.district, point.region]),
    joinUniqueParts([point.name, point.fokontany, point.district]),
    joinUniqueParts([point.commune, point.district, point.region]),
  ].filter((value) => value.length >= 3);

  const unique = [...new Set(candidates)];
  const maxAttempts = Math.max(1, options?.maxAttempts ?? 3);

  for (const candidate of unique.slice(0, maxAttempts)) {
    const query = /madagascar/i.test(candidate) ? candidate : `${candidate}, Madagascar`;
    const found = await searchNominatim(query);
    if (found) return found;
  }

  return null;
}
