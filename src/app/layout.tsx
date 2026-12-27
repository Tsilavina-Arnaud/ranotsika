import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import { OfflineBanner } from "@/components/pwa/offline-banner";
import { ServiceWorkerRegistrar } from "@/components/pwa/service-worker-registrar";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "RANOTSIKA — Mora, Tsotra, Mahomby",
    template: "%s | RANOTSIKA",
  },
  description:
    "RANOTSIKA : mamandrika toerana amin'ny filaharana, araho ny anjaranao ary ialao ny fiandrasana lava eny amin'ny toerana fakana rano.",
  applicationName: "RANOTSIKA",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "RANOTSIKA", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0755C9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="mg" className={`${inter.variable} h-full`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('ranotsika-theme');if(t!=='light'&&t!=='dark')t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;}catch(e){}})();",
          }}
        />
      </head>
      <body className="min-h-full bg-background text-foreground antialiased" suppressHydrationWarning>
        <OfflineBanner />
        {children}
        <Toaster />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
