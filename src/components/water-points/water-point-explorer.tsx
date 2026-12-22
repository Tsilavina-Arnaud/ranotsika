"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Crosshair, Droplets, MapPin, Navigation, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/feedback";
import type { PublicWaterPoint } from "@/features/water-points/queries";
import { toast } from "sonner";

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function WaterPointExplorer({
  points,
  regions,
  districts,
}: {
  points: PublicWaterPoint[];
  regions: string[];
  districts: string[];
}) {
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = points.filter((point) => {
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
  }, [points, search, region, district, location]);

  const withCoordinates = filtered.filter((point) => point.latitude != null && point.longitude != null);
  const bounds = withCoordinates.reduce(
    (acc, point) => ({
      minLat: Math.min(acc.minLat, point.latitude!),
      maxLat: Math.max(acc.maxLat, point.latitude!),
      minLon: Math.min(acc.minLon, point.longitude!),
      maxLon: Math.max(acc.maxLon, point.longitude!),
    }),
    { minLat: Infinity, maxLat: -Infinity, minLon: Infinity, maxLon: -Infinity },
  );

  function locate() {
    if (!navigator.geolocation) {
      toast.error("Tsy tohanan'ity fitaovana ity ny fametrahana toerana.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        toast.success("Voafaritra ny toeranao. Voalamina araka ny halavirana ny lisitra.");
      },
      () => toast.error("Tsy afaka namaritra ny toeranao. Azonao atao ny mikaroka amin'ny anarana."),
      { timeout: 8000 },
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <div>
        <div className="card-surface grid gap-3 p-4 sm:grid-cols-[1fr_150px_150px_auto]">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Karohy anarana, adiresy, fokontany…" aria-label="Karohy toerana fakana rano" />
          <Select value={region} onChange={(event) => { setRegion(event.target.value); setDistrict(""); }} aria-label="Sivana faritra">
            <option value="">Faritra rehetra</option>
            {regions.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select value={district} onChange={(event) => setDistrict(event.target.value)} aria-label="Sivana distrika">
            <option value="">Distrika rehetra</option>
            {districts.filter((item) => !region || points.some((point) => point.district === item && point.region === region)).map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Button variant="outline" onClick={locate} className="shrink-0"><Crosshair className="h-4 w-4" /> Toerako</Button>
        </div>

        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.06em] text-muted">{filtered.length} toerana hita</p>
        <div className="mt-3 space-y-3">
          {filtered.length === 0 ? (
            <EmptyState description="Andramo hanova ny fikarohana na ny sivana." />
          ) : (
            filtered.map((point) => (
              <article key={point.id} className="card-surface p-5 transition-shadow hover:shadow-[0_8px_24px_rgba(8,43,99,0.1)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-heading">{point.name}</h3>
                    <p className="mt-1 flex items-start gap-1.5 text-sm leading-6 text-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{point.address}, {point.fokontany}</p>
                  </div>
                  <Badge variant={point.queueOpen ? "success" : "warning"}>{point.queueOpen ? "Misokatra" : "Mikatona"}</Badge>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
                  <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-primary" /> {point.waiting} miandry</span>
                  <span className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-primary" /> {point.maxContainersPerPerson} siny / olona</span>
                  {location && point.latitude != null && point.longitude != null ? (
                    <span className="flex items-center gap-1.5"><Navigation className="h-4 w-4 text-primary" /> {distanceKm(location.latitude, location.longitude, point.latitude, point.longitude).toFixed(1)} km</span>
                  ) : null}
                </div>
                <Link href={`/toerana-fakana-rano/${point.slug}`} className={`${buttonStyles({ variant: "secondary", size: "sm" })} mt-4`}>
                  Hijery antsipiriany <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            ))
          )}
        </div>
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div>
              <h2 className="font-bold text-heading">Sarin&apos;ny toerana</h2>
              <p className="text-xs text-muted">Fipoahana an-tsary tsotra, tsy mitaky kaonty</p>
            </div>
            <MapPin className="h-5 w-5 text-primary" aria-hidden />
          </div>
          <div className="relative h-[420px] overflow-hidden bg-[#eaf3ff]">
            <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(#cfe0f7 1px, transparent 1px), linear-gradient(90deg, #cfe0f7 1px, transparent 1px)", backgroundSize: "40px 40px" }} aria-hidden />
            <div className="absolute inset-x-5 top-5 rounded-xl border bg-white/85 px-3 py-2 text-xs text-muted backdrop-blur-[2px]">
              {withCoordinates.length === 0 ? "Tsy misy fandrindrana (latitude/longitude) ho an'ireo toerana voasivana." : `${withCoordinates.length} toerana manana fandrindrana`}
            </div>
            {withCoordinates.map((point, index) => {
              const spanLat = bounds.maxLat - bounds.minLat || 1;
              const spanLon = bounds.maxLon - bounds.minLon || 1;
              const left = 12 + ((point.longitude! - bounds.minLon) / spanLon) * 76;
              const top = 18 + (1 - (point.latitude! - bounds.minLat) / spanLat) * 68;
              return (
                <div key={point.id} className="group absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${left}%`, top: `${top}%` }}>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-primary text-xs font-bold text-white shadow-[0_4px_12px_rgba(8,43,99,0.3)]">{index + 1}</span>
                  <span className="pointer-events-none absolute left-1/2 top-11 z-10 hidden w-44 -translate-x-1/2 rounded-xl border bg-white p-2 text-center text-[11px] font-semibold text-heading shadow-[0_8px_20px_rgba(8,43,99,0.16)] group-hover:block">{point.name}</span>
                </div>
              );
            })}
            {location ? (
              <div className="absolute bottom-6 right-6 flex items-center gap-2 rounded-full bg-primary-deep px-3 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(8,43,99,0.24)]">
                <Crosshair className="h-4 w-4 text-secondary" /> Toeranao
              </div>
            ) : null}
          </div>
          <div className="border-t px-5 py-3 text-xs leading-5 text-muted">
            Azonao atao ny mampiasa ny toeranao hanasokajiana ny lisitra araka ny halavirana. Tsy voatery izany.
          </div>
        </div>
      </div>
    </div>
  );
}
