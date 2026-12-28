"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { Droplets, ListOrdered, ShieldCheck, Smartphone } from "lucide-react";

export function AuthShowcase() {
  const pathname = usePathname();
  const isRegister = pathname?.includes("misoratra-anarana");
  const imageSrc = isRegister ? "/images/auth-register.jpeg" : "/images/auth-login.jpeg";
  const imageAlt = isRegister ? "Fisoratana anarana ao amin’ny RANOTSIKA" : "Fidirana ao amin’ny RANOTSIKA";

  return (
    <div className="relative w-full max-w-md">
      <div className="hover-lift overflow-hidden rounded-[24px] border border-white/15 bg-white/[0.07] backdrop-blur-[2px]">
        <div className="relative h-56">
          <Image src={imageSrc} alt={imageAlt} fill sizes="420px" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-deep/80 via-primary-deep/10 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4">
            <p className="text-sm font-bold text-white">Famandrihana mora sy haingana</p>
            <p className="text-xs text-blue-100">Araho ny laharanao avy amin’ny findainao</p>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-blue-50">
            <ListOrdered className="h-4 w-4 shrink-0 text-secondary" aria-hidden />
            <span>Mahazo laharana ianao, dia araho ny anjaranao.</span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-4">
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
    </div>
  );
}
