import { io } from "next/cache";
import { getSession } from "@/lib/auth";
import { SiteHeaderClient } from "./site-header-client";

const spaces = {
  SUPER_ADMIN: { href: "/admin", label: "Tontonana mpitantana ambony" },
  MANAGER: { href: "/mpitantana", label: "Tontonana tompon'andraikitra" },
  USER: { href: "/app", label: "Tontonana mpampiasa" },
} as const;

export default async function SiteHeader() {
  await io();
  const session = await getSession();
  return <SiteHeaderClient space={session ? spaces[session.role] : null} />;
}
