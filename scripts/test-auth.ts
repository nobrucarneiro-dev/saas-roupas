/**
 * Auth flow integration test
 * Run: npx ts-node --project tsconfig.scripts.json --transpile-only scripts/test-auth.ts
 * Or:  API_URL=http://localhost:8000 npx ts-node --project tsconfig.scripts.json --transpile-only scripts/test-auth.ts
 */

import * as fs from "fs";
import * as path from "path";
import * as http from "http";
import * as https from "https";
import { URL } from "url";

const BASE_URL = process.env.API_URL ?? "http://localhost:8000";
// Sanctum stateful domain — must match SANCTUM_STATEFUL_DOMAINS in .env
const ORIGIN = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";
const TIMESTAMP = Date.now();
const TEST_EMAIL = `test_${TIMESTAMP}@example.com`;
const TEST_PASSWORD = "Test@1234567";
const TEST_PAYLOAD = {
  name: "Test User",
  email: TEST_EMAIL,
  password: TEST_PASSWORD,
  password_confirmation: TEST_PASSWORD,
  loja_nome: `Loja Teste ${TIMESTAMP}`,
  loja_slug: `loja-teste-${TIMESTAMP}`,
  whatsapp: "11999999999",
  plan: "basic",
};

interface Result {
  ok: boolean;
  label: string;
  detail?: string;
}

interface HttpResponse {
  status: number;
  body: string;
  rawHeaders: string[];
  cookies: string[];
}

// Simple cookie jar
const jar: Record<string, string> = {};

function parseCookies(setCookieHeaders: string[]): void {
  for (const header of setCookieHeaders) {
    const [pair] = header.split(";");
    const idx = pair.indexOf("=");
    if (idx > 0) {
      jar[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
  }
}

function cookieHeader(): string {
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

function request(
  method: string,
  url: string,
  extraHeaders: Record<string, string> = {},
  body?: string
): Promise<HttpResponse> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const lib = parsed.protocol === "https:" ? https : http;
    const cookieStr = cookieHeader();
    const headers: Record<string, string> = {
      Accept: "application/json",
      Origin: ORIGIN,
      Referer: ORIGIN + "/",
      ...(cookieStr ? { Cookie: cookieStr } : {}),
      ...extraHeaders,
    };
    if (body) headers["Content-Type"] = "application/json";

    const opts = {
      hostname: parsed.hostname,
      port: parseInt(parsed.port) || (parsed.protocol === "https:" ? 443 : 80),
      path: parsed.pathname + parsed.search,
      method,
      headers,
    };

    const req = lib.request(opts, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        const setCookies: string[] = [];
        for (let i = 0; i < (res.rawHeaders?.length ?? 0); i += 2) {
          if (res.rawHeaders[i].toLowerCase() === "set-cookie") {
            setCookies.push(res.rawHeaders[i + 1]);
          }
        }
        parseCookies(setCookies);
        resolve({
          status: res.statusCode ?? 0,
          body: data,
          rawHeaders: res.rawHeaders ?? [],
          cookies: setCookies,
        });
      });
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

function printResults(results: Result[]): void {
  console.log("\n" + "─".repeat(60));
  for (const r of results) {
    const icon = r.ok ? "✓" : "✗";
    console.log(`  ${icon}  ${r.label}`);
    if (r.detail) console.log(`       ${r.detail}`);
  }
  const passed = results.filter((r) => r.ok).length;
  console.log("─".repeat(60));
  console.log(`  ${passed}/${results.length} passed\n`);
}

async function run(): Promise<void> {
  const results: Result[] = [];

  // ── Establish session (Sanctum SPA flow) ──────────────────────────────────────
  const csrfRes = await request("GET", `${BASE_URL}/sanctum/csrf-cookie`);
  const xsrfToken = jar["XSRF-TOKEN"]
    ? decodeURIComponent(jar["XSRF-TOKEN"])
    : "";

  // ── 2.1 Register ─────────────────────────────────────────────────────────────
  {
    const res = await request(
      "POST",
      `${BASE_URL}/api/auth/cadastro`,
      { "X-XSRF-TOKEN": xsrfToken },
      JSON.stringify(TEST_PAYLOAD)
    );
    const body = JSON.parse(res.body || "{}");
    const ok = res.status === 201;
    results.push({
      ok,
      label: "2.1 POST /api/auth/cadastro → 201",
      detail: ok
        ? `user_id=${body.user?.id}`
        : `status=${res.status} ${res.body.slice(0, 200)}`,
    });
    if (!ok) {
      printResults(results);
      process.exit(1);
    }
  }

  // ── 2.2 Login ─────────────────────────────────────────────────────────────────
  {
    // Re-read XSRF-TOKEN — session regenerates after cadastro
    const currentXsrf = jar["XSRF-TOKEN"]
      ? decodeURIComponent(jar["XSRF-TOKEN"])
      : xsrfToken;

    const res = await request(
      "POST",
      `${BASE_URL}/api/auth/login`,
      { "X-XSRF-TOKEN": currentXsrf },
      JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD })
    );
    const body = JSON.parse(res.body || "{}");
    const cookieStr = res.cookies.join(" ");

    results.push({
      ok: res.status === 200,
      label: "2.2a POST /api/auth/login → 200",
      detail:
        res.status !== 200
          ? `status=${res.status} ${res.body.slice(0, 100)}`
          : undefined,
    });

    results.push({
      ok: cookieStr.toLowerCase().includes("httponly"),
      label: "2.2b Set-Cookie has HttpOnly flag",
      detail: !cookieStr.toLowerCase().includes("httponly")
        ? `Cookies: ${cookieStr.slice(0, 200) || "(none)"}`
        : `samesite=${cookieStr.match(/samesite=(\w+)/i)?.[1]}`,
    });

    results.push({
      ok: /samesite=/i.test(cookieStr),
      label: "2.2c Set-Cookie has SameSite flag",
      detail: !/samesite=/i.test(cookieStr)
        ? `Cookies: ${cookieStr.slice(0, 200) || "(none)"}`
        : `secure=${/\bsecure\b/i.test(cookieStr)} (expected false in dev)`,
    });
  }

  // ── 2.3 Authenticated request ─────────────────────────────────────────────────
  {
    const res = await request("GET", `${BASE_URL}/api/auth/me`);
    const body = JSON.parse(res.body || "{}");
    const ok = res.status === 200 && !!body.user;

    results.push({
      ok,
      label: "2.3 GET /api/auth/me with cookie → 200 + user data",
      detail: ok
        ? `role=${body.user?.role}, email=${body.user?.email}`
        : `status=${res.status} ${res.body.slice(0, 200)}`,
    });
  }

  // ── 2.4 Cookie config audit ────────────────────────────────────────────────────
  console.log("\n── 2.4 Cookie config audit (.env) ─────────────────────────────");
  const envPath = path.join(__dirname, "..", ".env");
  const envVars: Record<string, string> = {};
  if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, "utf8")
      .split("\n")
      .filter((l) => l.includes("=") && !l.startsWith("#"))
      .forEach((l) => {
        const idx = l.indexOf("=");
        envVars[l.slice(0, idx).trim()] = l
          .slice(idx + 1)
          .trim()
          .replace(/^["']|["']$/g, "");
      });
  }

  results.push(
    {
      ok: envVars["SESSION_HTTP_ONLY"] === "true",
      label: "Dev SESSION_HTTP_ONLY=true",
      detail: `found: ${envVars["SESSION_HTTP_ONLY"] ?? "(not set)"}`,
    },
    {
      ok: envVars["SESSION_SECURE_COOKIE"] === "false",
      label: "Dev SESSION_SECURE_COOKIE=false (correct for http://localhost)",
      detail: `found: ${envVars["SESSION_SECURE_COOKIE"] ?? "(not set)"}`,
    },
    {
      ok: envVars["SESSION_SAME_SITE"] === "lax",
      label: "Dev SESSION_SAME_SITE=lax",
      detail: `found: ${envVars["SESSION_SAME_SITE"] ?? "(not set)"}`,
    },
    {
      ok: envVars["CORS_ALLOWED_ORIGINS"] !== "*",
      label: "Dev CORS_ALLOWED_ORIGINS is not wildcard (*)",
      detail: `found: ${envVars["CORS_ALLOWED_ORIGINS"] ?? "(not set)"}`,
    }
  );

  printResults(results);
  process.exit(results.some((r) => !r.ok) ? 1 : 0);
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
