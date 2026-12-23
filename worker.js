// CivilBook v4.10 Cloudflare Worker — 전체 사이트 서버단 PIN 잠금 + 세션 쿠키 기반 양방향 자동동기화 프록시(/api/sync) + 정적 자산 보호 서빙
// Cloudflare Worker Secrets 설정:
//   - GAS_SYNC_URL : civil-pe-sync.gs 웹앱 배포 URL (필수 — SYNC_PIN 미설정 시 이 URL로 PIN 검증)
//   - SYNC_PIN     : (권장) Worker 엣지 단계에서 즉시 검증할 PIN (설정 시 로그인·동기화가 더 빠름)
//   - AUTH_SECRET  : (선택) 세션 쿠키 HMAC 서명용 비밀키 (미설정 시 SYNC_PIN/GAS_SYNC_URL에서 자동 파생)

const AUTH_COOKIE_NAME = "civil_pe_auth";
const SESSION_TTL_REMEMBER = 60 * 60 * 24 * 30; // 30일
const SESSION_TTL_SHORT = 60 * 60 * 12;         // 12시간 (브라우저 세션)

const SEC_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
};

function buildCorsHeaders(origin, reqOrigin) {
  const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || "");
  const isSame = origin && origin === reqOrigin;
  const allowOrigin = (isSame || isLocal) ? origin : reqOrigin;
  return {
    ...SEC_HEADERS,
    "Access-Control-Allow-Origin": allowOrigin,
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Sync-Pin",
  };
}

function timingSafeEq(a, b) {
  const sa = String(a || ""), sb = String(b || "");
  const maxLen = Math.max(sa.length, sb.length);
  let diff = sa.length ^ sb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function getSigningSecret(env) {
  const raw = (env && (env.AUTH_SECRET || env.SYNC_PIN || env.GAS_SYNC_URL))
    ? String(env.AUTH_SECRET || env.SYNC_PIN || env.GAS_SYNC_URL).trim()
    : "";
  return raw ? `civilbook-v47-auth:${raw}` : "";
}

function toBase64Url(bytes) {
  let bin = "";
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function signPayload(payload, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return toBase64Url(sig);
}

async function deriveAesKey(secret) {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function createSessionToken(env, ttlSec, pin) {
  const secret = getSigningSecret(env);
  if (!secret) return "";
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const key = await deriveAesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify({ exp, pin: String(pin || "").trim() }));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return `v2.${toBase64Url(iv)}.${toBase64Url(cipher)}`;
}

function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  cookieHeader.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) map[k] = v;
    }
  });
  return map;
}

async function getSessionInfo(request, env) {
  const secret = getSigningSecret(env);
  if (!secret) return { authenticated: false, pin: "" };
  const cookies = parseCookies(request.headers.get("Cookie") || "");
  const token = cookies[AUTH_COOKIE_NAME];
  if (!token) return { authenticated: false, pin: "" };

  const parts = token.split(".");
  if (parts.length !== 3) return { authenticated: false, pin: "" };

  if (parts[0] === "v2") {
    try {
      const key = await deriveAesKey(secret);
      const iv = fromBase64Url(parts[1]);
      const cipher = fromBase64Url(parts[2]);
      const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
      const data = JSON.parse(new TextDecoder().decode(plainBuf));
      const exp = parseInt(data && data.exp, 10);
      if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
        return { authenticated: false, pin: "" };
      }
      return { authenticated: true, pin: String((data && data.pin) || "").trim() };
    } catch (_) {
      return { authenticated: false, pin: "" };
    }
  }

  if (parts[0] === "v1") {
    const exp = parseInt(parts[1], 10);
    if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
      return { authenticated: false, pin: "" };
    }
    const expectedSig = await signPayload(`${parts[0]}.${parts[1]}`, secret);
    if (timingSafeEq(parts[2], expectedSig)) {
      return { authenticated: true, pin: "" };
    }
  }
  return { authenticated: false, pin: "" };
}

async function verifySessionCookie(request, env) {
  const info = await getSessionInfo(request, env);
  return info.authenticated;
}

async function verifyPin(pin, env) {
  const cleanPin = String(pin || "").trim();
  if (!cleanPin) return { ok: false, status: 400, error: "PIN 번호를 입력해 주세요." };

  const edgePin = (env && env.SYNC_PIN) ? String(env.SYNC_PIN).trim() : "";
  if (edgePin) {
    if (timingSafeEq(cleanPin, edgePin)) {
      return { ok: true };
    }
    return { ok: false, status: 401, error: "PIN 번호가 일치하지 않습니다." };
  }

  const targetBase = (env && env.GAS_SYNC_URL) ? String(env.GAS_SYNC_URL).trim() : "";
  if (!targetBase) {
    return {
      ok: false,
      status: 503,
      error: "Cloudflare Worker Secrets에 SYNC_PIN 또는 GAS_SYNC_URL이 설정되지 않았습니다.",
    };
  }

  try {
    const qs = new URLSearchParams({ action: "ping", pin: cleanPin });
    const sep = targetBase.includes("?") ? "&" : "?";
    const upstream = await fetch(`${targetBase}${sep}${qs.toString()}`, {
      method: "GET",
      redirect: "follow",
      headers: { "Accept": "application/json" },
    });
    const text = await upstream.text();
    let parsed = null;
    try { parsed = JSON.parse(text); } catch (_) {}
    if (upstream.ok && parsed && parsed.ok === true) {
      return { ok: true };
    }
    return {
      ok: false,
      status: 401,
      error: (parsed && parsed.error) || "PIN 번호가 일치하지 않습니다.",
    };
  } catch (err) {
    return { ok: false, status: 502, error: "PIN 인증 서버 연결 오류: " + String(err) };
  }
}

function isBlockedInternalPath(pathname) {
  return (
    /\.(gs|py|toml|env|yml|yaml|sh|bak|zip|md|sql|log|key|pem|ini)$/i.test(pathname) ||
    /^\/(worker\.js|wrangler\.jsonc?|cloudflare\/|apps-script\/|\.git\/|\.github\/|\.assetsignore|\.nojekyll)/i.test(pathname)
  );
}

function isHtmlNavigationRequest(request, pathname) {
  if (/\.(js|css|json|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|map|pdf|txt|xml)$/i.test(pathname)) {
    return false;
  }
  const accept = (request.headers.get("Accept") || "").toLowerCase();
  const mode = (request.headers.get("Sec-Fetch-Mode") || "").toLowerCase();
  return mode === "navigate" || accept.includes("text/html") || pathname === "/" || pathname.endsWith(".html");
}

function buildCookieHeader(token, isHttps, remember) {
  const attrs = [
    `${AUTH_COOKIE_NAME}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (isHttps) attrs.push("Secure");
  if (remember) attrs.push(`Max-Age=${SESSION_TTL_REMEMBER}`);
  return attrs.join("; ");
}

function buildClearCookieHeader(isHttps) {
  const attrs = [
    `${AUTH_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

function escapeHtmlAttr(str) {
  return String(str || "/")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderLockPage(nextPath) {
  const safeNext = (typeof nextPath === "string" && nextPath.startsWith("/") && !nextPath.startsWith("//"))
    ? nextPath
    : "/";
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow, noarchive" />
  <title>CivilBook · PIN 잠금</title>
  <style>
    :root {
      --bg: #f6f4ef;
      --card: #ffffff;
      --ink: #1e242b;
      --muted: #5c6672;
      --border: #e4dfd5;
      --accent: #b8532a;
      --accent-dark: #943f1d;
      --danger: #c0392b;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #14171c;
        --card: #1d222a;
        --ink: #eef1f5;
        --muted: #9aa5b4;
        --border: #2e3642;
        --accent: #e07a52;
        --accent-dark: #c9643d;
        --danger: #f07167;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: 20px;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
    }
    .gate-card {
      width: 100%;
      max-width: 400px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 32px 26px 28px;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.08);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 18px;
    }
    .mark {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: var(--accent);
      color: #fff;
      font-weight: 800;
      font-size: 0.88rem;
      display: grid;
      place-items: center;
      letter-spacing: 0.02em;
    }
    .brand-title {
      font-size: 1.05rem;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .brand-sub {
      font-size: 0.78rem;
      color: var(--muted);
    }
    h1 {
      margin: 0 0 8px;
      font-size: 1.32rem;
      letter-spacing: -0.02em;
    }
    p.desc {
      margin: 0 0 22px;
      font-size: 0.9rem;
      line-height: 1.55;
      color: var(--muted);
    }
    label.field-label {
      display: block;
      font-size: 0.82rem;
      font-weight: 700;
      margin-bottom: 6px;
    }
    input[type="password"] {
      width: 100%;
      height: 48px;
      padding: 0 14px;
      font-size: 1.15rem;
      letter-spacing: 0.25em;
      text-align: center;
      border-radius: 11px;
      border: 1.5px solid var(--border);
      background: transparent;
      color: var(--ink);
      outline: none;
      transition: border-color 0.15s ease;
    }
    input[type="password"]:focus {
      border-color: var(--accent);
    }
    .remember-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 14px 0 18px;
      font-size: 0.85rem;
      color: var(--muted);
      cursor: pointer;
      user-select: none;
    }
    .remember-row input {
      width: 16px;
      height: 16px;
      accent-color: var(--accent);
    }
    button[type="submit"] {
      width: 100%;
      height: 48px;
      border: 0;
      border-radius: 11px;
      background: var(--accent);
      color: #fff;
      font-size: 0.96rem;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.15s ease, opacity 0.15s ease;
    }
    button[type="submit"]:hover { background: var(--accent-dark); }
    button[type="submit"]:disabled { opacity: 0.6; cursor: wait; }
    .err {
      min-height: 20px;
      margin: 12px 0 0;
      font-size: 0.84rem;
      color: var(--danger);
      text-align: center;
      font-weight: 600;
    }
    .foot {
      margin-top: 18px;
      padding-top: 14px;
      border-top: 1px solid var(--border);
      font-size: 0.76rem;
      color: var(--muted);
      text-align: center;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <main class="gate-card">
    <div class="brand">
      <div class="mark">PE</div>
      <div>
        <div class="brand-title">토목시공기술사 · CivilBook</div>
        <div class="brand-sub">비공개 개인 학습 아카이브</div>
      </div>
    </div>
    <h1>PIN 번호를 입력해 주세요</h1>
    <p class="desc">모든 학습 페이지와 기출·수기답안 데이터는 서버 단에서 잠겨 있습니다. 인증 후 바로 열람할 수 있습니다.</p>
    <form id="pin-form" data-next="${escapeHtmlAttr(safeNext)}" autocomplete="off">
      <label class="field-label" for="pin-input">접속 PIN</label>
      <input id="pin-input" type="password" inputmode="numeric" autocomplete="current-password" placeholder="••••" required autofocus />
      <label class="remember-row">
        <input id="pin-remember" type="checkbox" checked />
        <span>이 기기에서 30일간 잠금 해제 유지</span>
      </label>
      <button id="pin-btn" type="submit">잠금 해제</button>
      <div id="pin-err" class="err" role="alert"></div>
    </form>
    <div class="foot">Cloudflare Worker Edge PIN Gate · 무단 수집·크롤링 차단</div>
  </main>
  <script>
    (function () {
      const form = document.getElementById('pin-form');
      const input = document.getElementById('pin-input');
      const rem = document.getElementById('pin-remember');
      const btn = document.getElementById('pin-btn');
      const err = document.getElementById('pin-err');

      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const pin = (input.value || '').trim();
        if (!pin) {
          err.textContent = 'PIN 번호를 입력해 주세요.';
          input.focus();
          return;
        }
        btn.disabled = true;
        btn.textContent = '인증 확인 중...';
        err.textContent = '';
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin: pin, remember: !!rem.checked }),
            credentials: 'same-origin',
            cache: 'no-store',
          });
          const data = await res.json().catch(function () { return {}; });
          if (res.ok && data.ok) {
            const next = form.getAttribute('data-next') || '/';
            location.replace(next);
            return;
          }
          err.textContent = data.error || 'PIN 번호가 일치하지 않습니다.';
          input.value = '';
          input.focus();
        } catch (_) {
          err.textContent = '인증 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.';
        } finally {
          btn.disabled = false;
          btn.textContent = '잠금 해제';
        }
      });
    })();
  </script>
</body>
</html>`;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const isHttps = url.protocol === "https:";
    const CORS_HEADERS = buildCorsHeaders(request.headers.get("Origin") || "", url.origin);

    // 0. 검색엔진·크롤러 차단 (/robots.txt)
    if (url.pathname === "/robots.txt") {
      return new Response("User-agent: *\nDisallow: /\n", {
        status: 200,
        headers: { ...SEC_HEADERS, "Content-Type": "text/plain;charset=utf-8", "Cache-Control": "public, max-age=3600" },
      });
    }

    // 1. 사이트 잠금 해제 / 상태 / 로그아웃 API (/api/auth/*)
    if (url.pathname === "/api/auth/login") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }
      if (request.method !== "POST") {
        return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
          status: 405,
          headers: { ...SEC_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" },
        });
      }

      let body = {};
      try { body = await request.json(); } catch (_) {}
      const pin = String(body.pin || "").trim();
      const remember = body.remember !== false;

      const check = await verifyPin(pin, env);
      if (!check.ok) {
        await new Promise((r) => setTimeout(r, 450));
        return new Response(JSON.stringify({ ok: false, error: check.error }), {
          status: check.status || 401,
          headers: { ...SEC_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" },
        });
      }

      const ttl = remember ? SESSION_TTL_REMEMBER : SESSION_TTL_SHORT;
      const token = await createSessionToken(env, ttl, pin);
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          ...SEC_HEADERS,
          "Content-Type": "application/json;charset=utf-8",
          "Cache-Control": "no-store",
          "Set-Cookie": buildCookieHeader(token, isHttps, remember),
        },
      });
    }

    if (url.pathname === "/api/auth/logout") {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          ...SEC_HEADERS,
          "Content-Type": "application/json;charset=utf-8",
          "Cache-Control": "no-store",
          "Set-Cookie": buildClearCookieHeader(isHttps),
        },
      });
    }

    if (url.pathname === "/api/auth/status") {
      const authenticated = await verifySessionCookie(request, env);
      return new Response(JSON.stringify({ ok: true, authenticated }), {
        status: 200,
        headers: { ...SEC_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    // 2. 행망 우회 구글 드라이브 PIN 동기화 프록시 (/api/sync)
    if (url.pathname === "/api/sync") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }

      const targetBase = (env && env.GAS_SYNC_URL) ? String(env.GAS_SYNC_URL).trim() : "";
      if (!targetBase) {
        return new Response(
          JSON.stringify({ ok: false, error: "Cloudflare Worker Secrets에 GAS_SYNC_URL이 설정되지 않았습니다." }),
          { status: 503, headers: { ...CORS_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" } }
        );
      }

      const edgePin = (env && env.SYNC_PIN) ? String(env.SYNC_PIN).trim() : "";

      try {
        let upstreamResp;

        if (request.method === "GET") {
          if (url.searchParams.has("pin")) {
            return new Response(
              JSON.stringify({ ok: false, error: "보안 정책상 PIN은 URL 쿼리(?pin=)로 전달할 수 없습니다. X-Sync-Pin 헤더를 사용해 주세요." }),
              { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" } }
            );
          }
          const session = await getSessionInfo(request, env);
          const headerPin = (request.headers.get("X-Sync-Pin") || "").trim();
          const pin = headerPin || (session.authenticated ? (edgePin || session.pin) : "");
          if (!pin) {
            return new Response(
              JSON.stringify({ ok: false, error: "PIN 인증이 필요합니다." }),
              { status: 401, headers: { ...CORS_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" } }
            );
          }
          if (edgePin && !timingSafeEq(pin, edgePin)) {
            return new Response(
              JSON.stringify({ ok: false, error: "PIN 번호가 일치하지 않습니다." }),
              { status: 401, headers: { ...CORS_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" } }
            );
          }

          const qs = new URLSearchParams();
          qs.set("pin", pin);
          const action = (url.searchParams.get("action") || "load").trim();
          const kind = (url.searchParams.get("kind") || "study").trim();
          qs.set("action", action);
          qs.set("kind", kind);

          const sep = targetBase.includes("?") ? "&" : "?";
          upstreamResp = await fetch(`${targetBase}${sep}${qs.toString()}`, {
            method: "GET",
            redirect: "follow",
            headers: { "Accept": "application/json" },
          });
        } else if (request.method === "POST") {
          const rawBody = await request.text();
          let headerPin = (request.headers.get("X-Sync-Pin") || "").trim();
          let parsedBody = null;
          if (rawBody) {
            try { parsedBody = JSON.parse(rawBody); } catch (_) {}
          }
          const session = await getSessionInfo(request, env);
          const explicitPin = headerPin || (parsedBody && parsedBody.pin ? String(parsedBody.pin).trim() : "");
          const bodyPin = explicitPin || (session.authenticated ? (edgePin || session.pin) : "");
          if (!bodyPin) {
            return new Response(
              JSON.stringify({ ok: false, error: "PIN 인증이 필요합니다." }),
              { status: 401, headers: { ...CORS_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" } }
            );
          }
          if (edgePin && !timingSafeEq(bodyPin, edgePin)) {
            return new Response(
              JSON.stringify({ ok: false, error: "PIN 번호가 일치하지 않습니다." }),
              { status: 401, headers: { ...CORS_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" } }
            );
          }

          let forwardBody = rawBody;
          if (parsedBody && !parsedBody.pin) {
            parsedBody.pin = bodyPin;
            forwardBody = JSON.stringify(parsedBody);
          }

          upstreamResp = await fetch(targetBase, {
            method: "POST",
            redirect: "follow",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: forwardBody,
          });
        } else {
          return new Response(
            JSON.stringify({ ok: false, error: "Method not allowed" }),
            { status: 405, headers: { ...CORS_HEADERS, "Content-Type": "application/json;charset=utf-8" } }
          );
        }

        const text = await upstreamResp.text();
        let outStatus = upstreamResp.status;
        try {
          const parsed = JSON.parse(text);
          if (parsed && parsed.ok === false && /pin|인증|권한|일치/i.test(String(parsed.error || ""))) {
            outStatus = 401;
          }
        } catch (_) {}

        return new Response(text, {
          status: outStatus,
          headers: {
            ...CORS_HEADERS,
            "Content-Type": "application/json;charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ ok: false, error: "프록시 오류: " + String(err) }),
          { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json;charset=utf-8", "Cache-Control": "no-store" } }
        );
      }
    }

    // 3. 내부 스크립트·설정·백업 파일 무조건 차단
    if (isBlockedInternalPath(url.pathname)) {
      return new Response("Not Found", {
        status: 404,
        headers: { ...SEC_HEADERS, "Cache-Control": "no-store" },
      });
    }

    // 4. 전체 사이트 서버단 PIN 인증 게이트 (HTML + /data/* + /assets/* 모두 보호)
    const isAuthenticated = await verifySessionCookie(request, env);
    if (!isAuthenticated) {
      if (isHtmlNavigationRequest(request, url.pathname)) {
        const nextPath = url.pathname + url.search;
        return new Response(renderLockPage(nextPath), {
          status: 401,
          headers: {
            ...SEC_HEADERS,
            "Content-Type": "text/html;charset=utf-8",
            "Cache-Control": "no-store, private",
          },
        });
      }
      return new Response(
        JSON.stringify({ ok: false, error: "PIN 인증이 필요합니다." }),
        {
          status: 401,
          headers: {
            ...SEC_HEADERS,
            "Content-Type": "application/json;charset=utf-8",
            "Cache-Control": "no-store, private",
          },
        }
      );
    }

    // 5. 인증 완료된 사용자에게만 정적 자산 서빙
    if (env && env.ASSETS) {
      const assetResp = await env.ASSETS.fetch(request);
      const hdrs = new Headers(assetResp.headers);
      Object.entries(SEC_HEADERS).forEach(([k, v]) => {
        if (!hdrs.has(k)) hdrs.set(k, v);
      });
      // 개인 학습 자료가 공용 프록시/CDN에 캐시되지 않도록 private, no-store 적용
      hdrs.set("Cache-Control", "private, no-store");
      return new Response(assetResp.body, {
        status: assetResp.status,
        statusText: assetResp.statusText,
        headers: hdrs,
      });
    }

    return new Response("Not Found", { status: 404, headers: SEC_HEADERS });
  },
};
