import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { createApp } from "../server.mjs";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("static site and restricted n8n proxy", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "hf-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, "index.html"), "HomeFinance");
  const path = "/webhook/homefinance/v1/transactions";
  let headers;
  const backend = http.createServer((req, res) => {
    headers = req.headers;
    res.end(
      JSON.stringify({ currency: "PLN", transactions: [], extra: "private" }),
    );
  });
  const serve = async (server) => {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());
    return "http://127.0.0.1:" + server.address().port;
  };
  const upstream = await serve(backend);
  const app = createApp({ root, key: "dummy", port: 8197, upstream });
  const base = await serve(app);
  const request = (p, opts = {}) =>
    new Promise((resolve, reject) => {
      http
        .get(
          base + p,
          { ...opts, headers: { host: "localhost:8197", ...opts.headers } },
          (res) => {
            let body = "";
            res.on("data", (d) => (body += d));
            res.on("end", () => resolve([res.statusCode, body]));
          },
        )
        .on("error", reject);
    });
  assert.deepEqual(await request("/"), [200, "HomeFinance"]);
  for (const p of ["/server.mjs", "/.env", "/../package.json", path + "/other"])
    assert.equal((await request(p))[0], 404);
  assert.equal(
    (await request(path, { headers: { origin: "https://example.org" } }))[0],
    403,
  );
  assert.equal(
    (await request(path, { headers: { host: "example.org" } }))[0],
    403,
  );
  const [status, body] = await request(path, {
    headers: { cookie: "private", "x-homefinance-key": "fake" },
  });
  assert.equal(status, 200);
  assert.deepEqual(JSON.parse(body), { currency: "PLN", transactions: [] });
  assert.equal(headers.cookie, undefined);
  assert.equal(headers["x-homefinance-key"], "dummy");
  assert(!body.includes("dummy"));
});
