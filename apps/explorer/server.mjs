import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { createEventReader, openHostedPool, readSelection } from "./database.mjs";
import { documents, explorer, signIn } from "./views.mjs";

const cookieName = "approveflow_explorer";
const root = "/explorer";
const digest = (value) => createHash("sha256").update(value).digest();
const token = () => randomBytes(32).toString("hex");
const asset = (name) => readFile(new URL(name, import.meta.url));
const privateHeaders = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
};

async function formValue(request) {
  if (!request.headers["content-type"]?.startsWith("application/x-www-form-urlencoded")) return "";
  let body = "";
  request.setEncoding("utf8");
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 4096) return "";
  }
  return new URLSearchParams(body).get("passphrase") ?? "";
}

export function createExplorerServer({ operatorDigest, readEvents, origin, customerOrigin }) {
  const host = new URL(origin).host;
  const cookie = `${cookieName}=`;
  const flags = "Path=/explorer; HttpOnly; SameSite=Strict";
  let session = token();
  let failures = 0;
  let nextAttemptAt = 0;

  function handle(request, response) {
    const send = (status, body = "", type = "text/plain; charset=utf-8", headers = {}) => {
      response.writeHead(status, { ...privateHeaders, "Content-Type": type, ...headers });
      response.end(body);
    };
    const html = (page, status = 200) => send(status, page, "text/html; charset=utf-8");
    const json = (status, data) => send(status, JSON.stringify(data), "application/json; charset=utf-8");
    const redirect = (headers = {}) => send(303, "", undefined, { Location: root, ...headers });

    async function route() {
      if (request.headers.host !== host) return send(403, "Unexpected host.");
      const url = new URL(request.url, origin);
      const path = url.pathname;
      const cookies = (request.headers.cookie ?? "").split(";").map((item) => item.trim());
      const current = cookies.find((item) => item.startsWith(cookie))?.slice(cookie.length);
      const authorized = Boolean(current && timingSafeEqual(digest(current), digest(session)));
      if (request.method === "POST") {
        if (request.headers.origin !== origin) return send(403, "Unexpected origin.");
        if (path === `${root}/session`) {
          if (Date.now() < nextAttemptAt) return html(signIn("Too many attempts. Try again in a minute."), 429);
          const value = await formValue(request);
          if (value.length > 256 || !timingSafeEqual(digest(value), operatorDigest)) {
            if (++failures >= 5) {
              failures = 0;
              nextAttemptAt = Date.now() + 60_000;
            }
            return html(signIn("Explorer passphrase did not match."), 401);
          }
          failures = 0;
          session = token();
          return redirect({ "Set-Cookie": `${cookie}${session}; ${flags}` });
        }
        if (authorized && path === `${root}/sign-out`) {
          session = token();
          return redirect({ "Set-Cookie": `${cookie}; ${flags}; Max-Age=0` });
        }
      }
      if (request.method !== "GET") return send(405, "Method not allowed.");
      if (path === "/") return redirect();
      if (path === `${root}/styles.css`) return send(200, await asset("styles.css"), "text/css; charset=utf-8");
      if (path === root || path === `${root}/`) {
        if (!authorized) return html(signIn());
        const selection = readSelection(url.searchParams);
        if (!selection) return send(400, "Invalid workspace or correlation ID.");
        return html(explorer(url.searchParams.get("tab"), selection, customerOrigin));
      }
      if (!authorized) return json(401, { error: "Sign in to System Explorer." });
      if (path === `${root}/runtime.js`) return send(200, await asset("runtime.js"), "text/javascript; charset=utf-8");
      if (path === `${root}/events`) {
        const selection = readSelection(url.searchParams);
        if (!selection) return json(400, { error: "Invalid workspace or correlation ID." });
        try {
          return json(200, await readEvents(selection));
        } catch {
          return json(503, { error: "Supabase events are unavailable. Try refreshing." });
        }
      }
      const document = documents.get(path.slice(`${root}/docs/`.length));
      if (path.startsWith(`${root}/docs/`) && document) {
        return send(200, await readFile(new URL(`../../${document}`, import.meta.url)));
      }
      return send(404, "Not found.");
    }
    route().catch(() => send(500, "Explorer is unavailable."));
  }
  return createServer({ requestTimeout: 10_000 }, handle);
}

async function main() {
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  const lines = input[Symbol.asyncIterator]();
  const { value: password } = await lines.next();
  const { value: passphrase } = await lines.next();
  input.close();
  if (!password || !passphrase || passphrase.length < 16 || passphrase.length > 256 || passphrase === password) {
    throw new Error("Enter a separate Explorer passphrase of 16–256 characters.");
  }
  const origin = "http://127.0.0.1:3001";
  const customerOrigin = process.env.APPROVEFLOW_EXPLORER_CUSTOMER_ORIGIN ?? "http://127.0.0.1:3337";
  if (!/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(customerOrigin) || customerOrigin === origin) {
    throw new Error("Use a separate loopback Customer App origin.");
  }
  const pool = await openHostedPool(password);
  const readEvents = createEventReader(pool);
  try {
    await readEvents(readSelection(new URLSearchParams()));
    const server = createExplorerServer({ operatorDigest: digest(passphrase), readEvents, origin, customerOrigin });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(3001, "127.0.0.1", resolve);
    });
    console.log(`System Explorer: ${origin}${root}`);
    for (const signal of ["SIGINT", "SIGTERM"]) {
      process.once(signal, () => server.close(() => void pool.end()));
    }
  } catch (error) {
    await pool.end();
    throw error;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((error) => {
    if (error.code === "28P01") console.error("Supabase rejected the database password.");
    else if (error.code === "EADDRINUSE") console.error("Port 3001 is already in use.");
    else console.error("Could not start Explorer. Check the hosted profile, TLS, credentials and local port.");
    process.exitCode = 1;
  });
}
