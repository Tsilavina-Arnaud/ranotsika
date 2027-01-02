import { expect, test } from "@playwright/test";
import { io } from "socket.io-client";

const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";

async function login(phone: string, password: string): Promise<string> {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone, password }),
  });
  if (!res.ok) throw new Error(`login failed: ${res.status}`);
  const cookie = res.headers.get("set-cookie")?.split(";")[0];
  if (!cookie) throw new Error("missing session cookie");
  return cookie;
}

function connectSocket(cookie: string) {
  return new Promise<ReturnType<typeof io>>((resolve, reject) => {
    const socket = io(BASE, {
      path: "/socket.io",
      extraHeaders: { cookie },
      transports: ["websocket"],
      reconnection: false,
    });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

test("left sidebar, minimal topbar with theme switch, notifications and chat", async ({ page }) => {
  await page.goto("/miditra");
  await page.getByLabel(/telefaona/i).fill("0320000000");
  await page.getByLabel("Tenimiafina", { exact: true }).fill("User@12345");
  await page.getByRole("button", { name: /miditra/i }).click();
  await expect(page).toHaveURL(/\/app$/);

  const sidebar = page.getByRole("navigation", { name: "Fizarana amin’ny sisiny" });
  const topbar = page.getByRole("banner");
  await expect(sidebar).toBeVisible();
  await expect(topbar.getByRole("button", { name: /fomba maizina|fomba mazava/i })).toBeVisible();
  await expect(topbar.getByRole("button", { name: "Fampandrenesana" })).toBeVisible();
  await expect(topbar.getByRole("link", { name: "Hafatra", exact: true })).toBeVisible();

  await topbar.getByRole("button", { name: "Fampandrenesana" }).click();
  await expect(page.getByText("Jereo ny fampandrenesana rehetra")).toBeVisible();
  await page.keyboard.press("Escape");

  await topbar.getByRole("button", { name: /fomba maizina/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await topbar.getByRole("button", { name: /fomba mazava/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await sidebar.getByRole("link", { name: "Hafatra", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/hafatra$/);
  await expect(page.getByRole("heading", { name: "Hafatra" })).toBeVisible();
});

test("manager searches recipients in the panel with pagination and starts a conversation", async ({ page }) => {
  await page.goto("/miditra");
  await page.getByLabel(/telefaona/i).fill("0330000000");
  await page.getByLabel("Tenimiafina", { exact: true }).fill("Manager@12345");
  await page.getByRole("button", { name: /miditra/i }).click();
  await expect(page).toHaveURL(/\/ovaina-tenimiafina$/);
  await page.getByLabel("Tenimiafina ankehitriny").fill("Manager@12345");
  await page.getByLabel("Tenimiafina vaovao", { exact: true }).fill("Manager@12345");
  await page.getByLabel("Averina ny tenimiafina vaovao").fill("Manager@12345");
  await page.getByRole("button", { name: /manolova tenimiafina/i }).click();
  await expect(page).toHaveURL(/\/mpitantana$/);

  await page.getByRole("navigation", { name: "Fizarana amin’ny sisiny" }).getByRole("link", { name: "Hafatra", exact: true }).click();
  await expect(page).toHaveURL(/\/mpitantana\/hafatra$/);

  const search = page.getByRole("searchbox", { name: "Karohy olona hifandraisana" });
  await expect(search).toBeVisible();
  const rows = page.locator('[aria-label^="Handefa hafatra amin"]');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeLessThanOrEqual(10);
  await expect(page.getByRole("button", { name: "Asehoy bebe kokoa" })).toBeVisible();

  await search.fill("Rakotomalala");
  await expect(page.getByRole("button", { name: "Handefa hafatra amin’i Rakotomalala Hery" })).toBeVisible();
  await expect(rows).toHaveCount(1);
  await page.getByRole("button", { name: "Handefa hafatra amin’i Rakotomalala Hery" }).click();

  await expect(page.getByRole("textbox", { name: "Manorata hafatra" })).toBeVisible();
  await page.getByRole("textbox", { name: "Manorata hafatra" }).fill("Salama, misy fanontaniana?");
  await page.getByRole("button", { name: "Alefaso ny hafatra" }).click();
  await expect(page.getByText("Salama, misy fanontaniana?")).toBeVisible();
});

test("live messaging delivers messages and notifications between user and admin", async () => {
  const userCookie = await login("0320000000", "User@12345");
  const adminCookie = await login("0340000000", "Admin@12345");
  const userSocket = await connectSocket(userCookie);
  const adminSocket = await connectSocket(adminCookie);

  try {
    const createRes = await fetch(`${BASE}/api/conversations`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: userCookie },
      body: JSON.stringify({ type: "SUPPORT" }),
    });
    expect(createRes.status).toBe(201);
    const { id: conversationId } = (await createRes.json()) as { id: string };

    const joinAck = await new Promise<{ ok: boolean }>((resolve) => {
      adminSocket.emit("conversation:join", conversationId, resolve);
      setTimeout(() => resolve({ ok: false }), 3000);
    });
    expect(joinAck.ok).toBe(true);

    const received = new Promise<{ body: string; clientNonce: string | null }>((resolve) => {
      adminSocket.on("message:new", resolve);
      setTimeout(() => resolve({ body: "", clientNonce: null }), 5000);
    });
    const nonce = `e2e-${Date.now()}`;
    const messageRes = await fetch(`${BASE}/api/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: userCookie },
      body: JSON.stringify({ body: "Fitsapana hafatra mivantana", clientNonce: nonce }),
    });
    expect(messageRes.status).toBe(201);
    const payload = await received;
    expect(payload.body).toBe("Fitsapana hafatra mivantana");
    expect(payload.clientNonce).toBe(nonce);
  } finally {
    userSocket.disconnect();
    adminSocket.disconnect();
  }
});
