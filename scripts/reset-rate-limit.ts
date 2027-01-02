import { resetRateLimits } from "../src/lib/rate-limit";

async function main() {
  const [action, ip, phone] = process.argv.slice(2);
  if (action !== "login" && action !== "register") {
    throw new Error("Usage: tsx scripts/reset-rate-limit.ts <login|register> [ip] [phone]");
  }
  if (!ip && !phone) {
    throw new Error("Provide at least an IP or a phone number to reset targeted counters.");
  }
  const deleted = await resetRateLimits(action, { ip, phone });
  console.log(`Reset ${deleted} rate-limit key(s) for ${action}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "reset failed");
  process.exit(1);
});
