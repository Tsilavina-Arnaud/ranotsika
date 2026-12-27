import { Droplets, ListOrdered, ShieldCheck, Smartphone } from "lucide-react";

export function AuthShowcase() {
  return (
    <div className="relative w-full max-w-md">
      <div className="hover-lift rounded-[24px] border border-white/15 bg-white/[0.07] p-6 backdrop-blur-[2px]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary-deep">
              <Droplets className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-bold text-white">Toerana fakana rano</p>
              <p className="text-xs text-blue-100">Analakely · Pompe</p>
            </div>
          </div>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-secondary">Misasama</span>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2.5" aria-hidden>
          {["A-012", "A-013", "A-014"].map((ticket, idx) => (
            <div
              key={ticket}
              className={`rounded-2xl border px-3 py-4 text-center ${idx === 0 ? "border-secondary bg-secondary text-primary-deep" : "border-white/15 bg-white/10 text-white"}`}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] opacity-75">Laharana</p>
              <p className="mt-1 text-base font-extrabold tracking-tight">{ticket}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-blue-50">
          <ListOrdered className="h-4 w-4 shrink-0 text-secondary" aria-hidden />
          <span>Mahazo laharana ianao, dia araho ny anjaranao.</span>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/15 pt-5">
          {[
            { icon: Smartphone, label: "Finday" },
            { icon: Droplets, label: "Filaharana" },
            { icon: ShieldCheck, label: "Voamarina" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2 text-xs font-semibold text-blue-50">
              <Icon className="h-4 w-4 text-secondary" aria-hidden />
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
