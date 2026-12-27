import { createServer } from "node:http";
import { loadEnvConfig } from "@next/env";

async function main() {
  loadEnvConfig(process.cwd());
  const next = (await import("next")).default;
  const { env } = await import("@/lib/env");
  const { log } = await import("@/lib/logger");
  const { attachRealtime } = await import("@/server/realtime");

  const dev = env.NODE_ENV !== "production";
  const realtimeOnly = env.REALTIME_ONLY;
  const port = Number.parseInt(realtimeOnly ? process.env.REALTIME_PORT || String(env.REALTIME_PORT) : process.env.PORT || "3000", 10);

  let handleNext: ReturnType<ReturnType<typeof next>["getRequestHandler"]> | undefined;
  if (!realtimeOnly) {
    const app = next({ dev });
    await app.prepare();
    handleNext = app.getRequestHandler();
  }

  const httpServer = createServer((request, response) => {
    if (handleNext) {
      handleNext(request, response).catch((error) => {
        log("error", "next_request_failed", { message: error instanceof Error ? error.message : "unknown" });
        if (!response.headersSent) response.statusCode = 500;
        if (!response.writableEnded) response.end("Internal Server Error");
      });
      return;
    }
    if (request.url === "/health") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ ok: true, service: "realtime" }));
      return;
    }
    response.writeHead(404);
    response.end("Not found");
  });

  await attachRealtime(httpServer);
  httpServer.listen(port, () => {
    log("info", realtimeOnly ? "realtime_server_ready" : "server_ready", { port, dev, realtimeOnly });
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
