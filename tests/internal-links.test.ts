import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const APP_DIR = join(process.cwd(), "src", "app");

function routeSegments(): Set<string> {
  const segments = new Set<string>();
  function walk(d: string, prefix: string) {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, entry.name);
      if (entry.isDirectory()) {
        if (entry.name.startsWith("(") && entry.name.endsWith(")")) {
          walk(full, prefix);
          continue;
        }
        const name = entry.name.replace(/^\[.*\]$/, "*");
        walk(full, `${prefix}/${name}`);
      } else if (entry.name === "page.tsx" || entry.name === "route.ts") {
        segments.add(prefix || "/");
      }
    }
  }
  walk(APP_DIR, "");
  return segments;
}

const ROUTES = routeSegments();

function normalizeTarget(href: string): string | null {
  if (!href) return null;
  if (href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) return null;
  if (href.startsWith("#")) return null;
  let path = href.split("?")[0].split("#")[0];
  if (!path.startsWith("/")) return null;
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path;
}

function matchesRoute(target: string): boolean {
  if (ROUTES.has(target)) return true;
  const parts = target.split("/");
  for (let i = parts.length - 1; i >= 1; i--) {
    const candidate = [...parts.slice(0, i), "*"].join("/");
    if (ROUTES.has(candidate)) return true;
  }
  return false;
}

describe("internal links", () => {
  it("every internal link targets an existing route", () => {
    const broken: string[] = [];
    const seen = new Set<string>();

    function scan(dir: string) {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          scan(full);
        } else if (entry.name.endsWith(".tsx")) {
          const content = readFileSync(full, "utf8");
          const regex = /(?:href|src)=["']([^"']+)["']/g;
          let match: RegExpExecArray | null;
          while ((match = regex.exec(content)) !== null) {
            const target = normalizeTarget(match[1]);
            if (!target || seen.has(target)) continue;
            seen.add(target);
            if (!matchesRoute(target)) broken.push(target);
          }
        }
      }
    }
    scan(APP_DIR);

    const allowed = ["/offline.html", "/manifest.webmanifest", "/favicon.ico"];
    const unexpected = broken.filter((b) => !allowed.includes(b));
    expect(unexpected).toEqual([]);
  });
});
