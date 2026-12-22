import Link from "next/link";
import { cacheLife } from "next/cache";
import { Droplets } from "lucide-react";
import { Logo } from "@/components/brand/logo";

const columns = [
  {
    title: "RANOTSIKA",
    links: [
      { href: "/momba-anay", label: "Momba anay" },
      { href: "/ny-fomba-fiasany", label: "Ny fomba fiasany" },
      { href: "/toerana-fakana-rano", label: "Toerana fakana rano" },
    ],
  },
  {
    title: "Fampiasana",
    links: [
      { href: "/vidiny", label: "Vidiny" },
      { href: "/fanampiana", label: "Fanampiana" },
      { href: "/fanontaniana", label: "Fanontaniana" },
    ],
  },
  {
    title: "Mpampiasa",
    links: [
      { href: "/miditra", label: "Midira" },
      { href: "/misoratra-anarana", label: "Hisoratra anarana" },
      { href: "/app/famandrihanako", label: "Ny famandrihanako" },
    ],
  },
  {
    title: "Fitsipika",
    links: [
      { href: "/politika-ny-tsiambaratelo", label: "Politika ny tsiambaratelo" },
      { href: "/fepetra-fampiasana", label: "Fepetra fampiasana" },
      { href: "/fifandraisana", label: "Fifandraisana" },
    ],
  },
];

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const year = await getCurrentYear();
  return (
    <footer className="border-t bg-primary-deep text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2.6fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-7 text-blue-100">
              Sehatra nomerika malagasy manamora ny famandrihana toerana sy ny fitantanana ny filaharana eny amin’ny toerana fakana rano.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white">
              <Droplets className="h-4 w-4 text-secondary" aria-hidden />
              Mora, Tsotra, Mahomby
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="text-sm font-bold text-white">{column.title}</h3>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-sm leading-6 text-blue-100 hover:text-secondary">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-blue-200 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} RANOTSIKA. Zo rehetra voaaro.</p>
          <p>Ny famandrihana dia serivisy nomerika, tsy fividianana rano.</p>
        </div>
      </div>
    </footer>
  );
}
