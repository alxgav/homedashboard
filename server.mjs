import http from "node:http";
import { readFileSync, readdirSync, createReadStream } from "node:fs";
import { resolve, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";

const apiPath = "/webhook/homefinance/v1/transactions";
const address = "192.168.100.56";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

export function createApp({
  root,
  key,
  port,
  upstream = "http://127.0.0.1:5678",
}) {
  if (!key?.trim()) throw Error("Missing HomeFinance server key");
  const files = new Map();
  for (const name of readdirSync(root, { recursive: true })) {
    if (types[extname(name)] && !name.startsWith("."))
      files.set("/" + name, resolve(root, name));
  }
  if (!files.has("/index.html")) throw Error("Run npm run build first");
  return http.createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    const fail = (status) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: status }));
    };
    const ip = req.socket.remoteAddress?.replace(/^::ffff:/, "");
    if (ip !== "127.0.0.1" && !ip?.startsWith("192.168.100.")) return fail(403);
    if (
      ![address, "127.0.0.1", "localhost"].some(
        (host) => req.headers.host === host + ":" + port,
      )
    )
      return fail(403);
    if (req.method !== "GET" && req.method !== "HEAD") return fail(405);
    const path = req.url.split("?")[0];
    if (path === apiPath) {
      if (req.method !== "GET") return fail(405);
      if (
        req.headers.origin &&
        req.headers.origin !== "http://" + req.headers.host
      )
        return fail(403);
      try {
        const response = await fetch(upstream + apiPath, {
          redirect: "error",
          signal: AbortSignal.timeout(30000),
          headers: { "X-HomeFinance-Key": key.trim() },
        });
        if (!response.ok) {
          console.error("n8n status", response.status);
          return fail(502);
        }
        const data = await response.json();
        if (data.currency !== "PLN" || !Array.isArray(data.transactions))
          return fail(502);
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
        });
        res.end(
          JSON.stringify({
            currency: data.currency,
            transactions: data.transactions,
          }),
        );
      } catch (err) {
        console.error("n8n request failed", err.name);
        fail(err.name === "TimeoutError" ? 504 : 502);
      }
      return;
    }
    const file = files.get(path === "/" ? "/index.html" : path);
    if (!file) return fail(404);
    res.setHeader("Content-Type", types[extname(file)]);
    try {
      await pipeline(createReadStream(file), res);
    } catch {
      res.destroy();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const index = process.argv.indexOf("--port");
  const port = Number(
    index === -1 ? process.env.PORT || 8197 : process.argv[index + 1],
  );
  const key =
    process.env.HF_KEY ||
    readFileSync(process.env.HF_KEY_FILE || "/srv/.homefinance-key", "utf8");
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "dist");
  createApp({ root, key, port }).listen(port, "0.0.0.0", () =>
    console.log("HomeFinance listening on", port),
  );
}
