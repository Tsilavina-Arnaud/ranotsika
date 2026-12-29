"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Crosshair, Droplets, LocateFixed, MapPin, Navigation, Users, Waves } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/feedback";
import type { PublicWaterPoint } from "@/features/water-points/queries";
import { toast } from "sonner";

type Coords = { latitude: number; longitude: number };

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

type Leaflet = {
  map: (el: HTMLElement, opts?: unknown) => { setView: (...a: unknown[]) => unknown; fitBounds: (...a: unknown[]) => unknown; remove: () => void };
  tileLayer: (url: string, opts?: unknown) => { addTo: (map: unknown) => unknown };
  layerGroup: () => { addTo: (map: unknown) => LeafletLayerGroup; clearLayers: () => void };
  marker: (latlng: [number, number], opts?: unknown) => { addTo: (layer: unknown) => LeafletMarker };
  circle: (latlng: [number, number], opts?: unknown) => { addTo: (layer: unknown) => unknown };
  divIcon: (opts: unknown) => unknown;
};
type LeafletMarker = { bindPopup: (html: string) => LeafletMarker };
function escapeHtml(value: string) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as Record<string, string>)[c] ?? c);
}

type LeafletLayerGroup = { clearLayers: () => void };

function loadLeaflet(): Promise<Leaflet> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  const w = window as Window & { L?: Leaflet; __leafletPromise?: Promise<Leaflet> };
  if (w.L) return Promise.resolve(w.L);
  if (w.__leafletPromise) return w.__leafletPromise;
  w.__leafletPromise = new Promise<Leaflet>((resolve, reject) => {
    const resolveLeaflet = () => {
      if (w.L) resolve(w.L);
      else reject(new Error("Leaflet unavailable"));
    };
    const existingCss = document.querySelector('link[data-leaflet="1"]');
    if (!existingCss) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      link.setAttribute("data-leaflet", "1");
      document.head.appendChild(link);
    }
    const existing = document.querySelector('script[data-leaflet="1"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", resolveLeaflet, { once: true });
      existing.addEventListener("error", () => reject(new Error("Leaflet load failed")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.setAttribute("data-leaflet", "1");
    script.onload = resolveLeaflet;
    script.onerror = () => reject(new Error("Leaflet load failed"));
    document.body.appendChild(script);
  });
  return w.__leafletPromise;
}

export function WaterPointExplorer({
  points,
  regions,
  districts,
  detailBasePath = "/toerana-fakana-rano",
  detailKey = "slug",
}: {
  points: PublicWaterPoint[];
  regions: string[];
  districts: string[];
  detailBasePath?: string;
  detailKey?: "slug" | "id";
}) {
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [location, setLocation] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [page, setPage] = useState(1);
  const [extraCoords, setExtraCoords] = useState<Record<string, Coords>>({});
  const attemptedIds = useRef<Set<string>>(new Set());
  const backfillBatches = useRef(0);
  const pageSize = 9;
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<{ setView: (...a: unknown[]) => unknown; fitBounds: (...a: unknown[]) => unknown; remove: () => void } | null>(null);
  const markersLayer = useRef<LeafletLayerGroup | null>(null);

  const pointsWithCoords = useMemo(
    () => points.map((point) => {
      const coords = extraCoords[point.id];
      return coords ? { ...point, ...coords } : point;
    }),
    [points, extraCoords],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = pointsWithCoords.filter((point) => {
      const matchesTerm = !term || [point.name, point.address, point.fokontany, point.commune, point.district, point.region].some((value) => value.toLowerCase().includes(term));
      return matchesTerm && (!region || point.region === region) && (!district || point.district === district);
    });
    if (location) {
      return [...list].sort((a, b) => {
        if (a.latitude == null || a.longitude == null) return 1;
        if (b.latitude == null || b.longitude == null) return -1;
        return distanceKm(location.latitude, location.longitude, a.latitude, a.longitude) - distanceKm(location.latitude, location.longitude, b.latitude, b.longitude);
      });
    }
    return list;
  }, [pointsWithCoords, search, region, district, location]);

  const nearby = useMemo(() => {
    if (!location) return [];
    return filtered
      .filter((p) => p.latitude != null && p.longitude != null)
      .map((p) => ({ ...p, distanceKm: distanceKm(location.latitude, location.longitude, p.latitude!, p.longitude!) }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [filtered, location]);

  const mappable = filtered.filter((point) => point.latitude != null && point.longitude != null);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function locate() {
    if (!navigator.geolocation) {
      toast.error("Tsy tohanan'ity fitaovana ity ny fametrahana toerana.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        setPage(1);
        setLocating(false);
        toast.success("Voafaritra ny toeranao. Ireo toerana akaiky indrindra no aseho voalohany.");
      },
      () => {
        setLocating(false);
        toast.error("Tsy afaka namaritra ny toeranao. Azafady omeo alalana ny GPS/location.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapRef.current) return;
        if (!mapInstance.current) {
          const map = L.map(mapRef.current, { zoomControl: true }) as { setView: (...a: unknown[]) => unknown; fitBounds: (...a: unknown[]) => unknown; remove: () => void };
          map.setView([-18.8792, 47.5079], 12);
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; OpenStreetMap',
            maxZoom: 19,
          }).addTo(map);
          mapInstance.current = map;
          markersLayer.current = L.layerGroup().addTo(map);
        }
        const layer = markersLayer.current;
        const map = mapInstance.current;
        if (!layer || !map) return;
        layer.clearLayers();

        const bounds: [number, number][] = [];
        mappable.forEach((point) => {
          const lat = point.latitude!;
          const lon = point.longitude!;
          bounds.push([lat, lon]);
          const isPump = point.kind === "PUMP";
          const color = point.queueOpen ? "#16a34a" : "#d97706";
          const icon = L.divIcon({
            className: "",
            html: isPump
              ? `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;background:${color};border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,.35);color:white;font-size:14px;font-weight:800;line-height:1">P</div>`
              : `<div style="width:16px;height:16px;border-radius:9999px;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.35)"></div>`,
            iconSize: isPump ? [26, 26] : [16, 16],
            iconAnchor: isPump ? [13, 13] : [8, 8],
          });
          const marker = L.marker([lat, lon], { icon }).addTo(layer);
          const distance = location ? ` · ${distanceKm(location.latitude, location.longitude, lat, lon).toFixed(1)} km` : "";
          const kindLabel = isPump ? "Pompe" : "Toerana rano";
          marker.bindPopup(`<strong>${escapeHtml(point.name)}</strong><br/><span>${escapeHtml(kindLabel)}</span><br/>${escapeHtml(point.address)}<br/>${point.waiting} miandry${distance}<br/><a href="${detailBasePath}/${point[detailKey]}">Hijery</a>`);
        });

        if (location) {
          bounds.push([location.latitude, location.longitude]);
          const userIcon = L.divIcon({
            className: "",
            html: `<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid white;box-shadow:0 0 0 6px rgba(37,99,235,.18)"></div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          });
          L.marker([location.latitude, location.longitude], { icon: userIcon }).addTo(layer).bindPopup("<strong>Toeranao</strong>");
          L.circle([location.latitude, location.longitude], { radius: 1500, color: "#2563eb", fillColor: "#2563eb", fillOpacity: 0.06, weight: 1 }).addTo(layer);
        }

        if (bounds.length === 1) map.setView(bounds[0], 15);
        else if (bounds.length > 1) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
      })
      .catch(() => {
        // Map unavailable (offline/no CDN). List still works.
      });
    return () => { cancelled = true; };
  }, [mappable, location, detailBasePath, detailKey]);

  useEffect(() => {
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
        markersLayer.current = null;
      }
    };
  }, []);

  useEffect(() => {
    attemptedIds.current = new Set();
    backfillBatches.current = 0;
  }, [search, region, district]);

  useEffect(() => {
    if (backfillBatches.current >= 8) return;
    const candidates = filtered
      .filter((point) => point.latitude == null || point.longitude == null)
      .map((point) => point.id)
      .filter((id) => !attemptedIds.current.has(id))
      .slice(0, 6);
    if (candidates.length === 0) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      backfillBatches.current += 1;
      candidates.forEach((id) => attemptedIds.current.add(id));
      void (async () => {
        try {
          const response = await fetch("/api/water-points/geocode-missing", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              q: search.trim() || undefined,
              region: region || undefined,
              district: district || undefined,
            }),
            signal: controller.signal,
          });
          if (!response.ok) return;
          const data = (await response.json()) as { updated?: Array<{ id: string; latitude: number; longitude: number }> };
          const updated = data.updated ?? [];
          if (updated.length === 0) return;
          setExtraCoords((prev) => {
            const next = { ...prev };
            for (const item of updated) {
              next[item.id] = { latitude: item.latitude, longitude: item.longitude };
            }
            return next;
          });
        } catch {
          // Recherche/filtrage continuera à fonctionner même si le géocodage échoue.
        }
      })();
    }, search.trim() ? 900 : 1800);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filtered, search, region, district]);

  return (
    <div className="space-y-6">
      <div className="card-surface grid gap-3 p-4 sm:grid-cols-[1fr_150px_150px_auto]">
        <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Karohy anarana, adiresy, fokontany…" aria-label="Karohy toerana fakana rano" />
        <Select value={region} onChange={(event) => { setRegion(event.target.value); setDistrict(""); setPage(1); }} aria-label="Sivana faritra">
          <option value="">Faritra rehetra</option>
          {regions.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Select value={district} onChange={(event) => { setDistrict(event.target.value); setPage(1); }} aria-label="Sivana distrika">
          <option value="">Distrika rehetra</option>
          {districts.filter((item) => !region || points.some((point) => point.district === item && point.region === region)).map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Button variant="outline" onClick={locate} disabled={locating} className="shrink-0"><Crosshair className="h-4 w-4" /> {locating ? "Mikaroka..." : "Toerako"}</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          {location ? (
            <div className="mb-4 rounded-2xl border border-primary/15 bg-primary/5 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-heading"><LocateFixed className="h-4 w-4 text-primary" /> Toerana akaiky anao</p>
              <p className="mt-1 text-xs text-muted">Voalaha araka ny halavirana avy aminao. Asehoy ny toerana akaiky indrindra ({nearby.length} misy fandrindrana).</p>
            </div>
          ) : null}

          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">{filtered.length} toerana hita</p>
          <div className="mt-3 space-y-3">
            {visible.length === 0 ? (
              <EmptyState description="Andramo hanova ny fikarohana na ny sivana." />
            ) : (
              visible.map((point) => {
                const km = location && point.latitude != null && point.longitude != null
                  ? distanceKm(location.latitude, location.longitude, point.latitude, point.longitude)
                  : null;
                return (
                  <article key={point.id} className="card-surface hover-lift p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-heading">{point.name}</h3>
                        <p className="mt-1 flex items-start gap-1.5 text-sm leading-6 text-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{point.address}, {point.fokontany}</p>
                      </div>
                      <Badge variant={point.queueOpen ? "success" : "warning"}>{point.queueOpen ? "Misokatra" : "Mikatona"}</Badge>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
                      <span className="flex items-center gap-1.5">{point.kind === "PUMP" ? <Waves className="h-4 w-4 text-primary" /> : <Droplets className="h-4 w-4 text-primary" />} {point.kind === "PUMP" ? "Pompe" : "Toerana rano"}</span>
                      <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-primary" /> {point.waiting} miandry</span>
                      <span className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-primary" /> {point.maxContainersPerPerson} siny / olona</span>
                      {km != null ? (
                        <span className="flex items-center gap-1.5 font-semibold text-primary"><Navigation className="h-4 w-4" /> {km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}</span>
                      ) : null}
                    </div>
                    <Link href={`${detailBasePath}/${point[detailKey]}`} className={`${buttonStyles({ variant: "secondary", size: "sm" })} mt-4`}>
                      Hijery antsipiriany <ArrowRight className="h-4 w-4" />
                    </Link>
                  </article>
                );
              })
            )}
          </div>
          {totalPages > 1 ? (
            <nav className="mt-4 flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between" aria-label="Pagementana">
              <p className="text-sm text-muted">
                <strong className="text-heading">{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)}</strong> sur {filtered.length}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1}>
                  <ChevronLeft className="h-4 w-4" /> Teo aloha
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= totalPages}>
                  Manaraka <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </nav>
          ) : null}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="font-bold text-heading">Sarin-tany</h2>
                <p className="text-xs text-muted">Tsindrio “Toerako” raha te-hahita ireo toerana akaiky anao.</p>
              </div>
              <MapPin className="h-5 w-5 text-primary" aria-hidden />
            </div>
            <div ref={mapRef} className="h-[420px] w-full bg-primary-soft" aria-label="Sarin-tanin'ny toerana fakana rano" />
            <div className="border-t px-5 py-3 text-xs leading-5 text-muted">
              <span className="mr-3 inline-flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full bg-green-600" /> Misokatra</span>
              <span className="mr-3 inline-flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-600" /> Mikatona</span>
              <span className="mr-3 inline-flex items-center gap-1"><span className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] bg-primary-deep text-[9px] font-bold text-white">P</span> Pompe</span>
              {location ? <span className="inline-flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full bg-primary-solid" /> Toeranao</span> : null}
              <span className="ml-2 text-muted">• {mappable.length} toerana manana fandrindrana</span>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
