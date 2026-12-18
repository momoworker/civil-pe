// CivilBook Cloudflare Worker — MOMOFORT 동일 방식 행망 우회 구글 드라이브 동기화 프록시 (/api/sync) + 정적 자산 서빙
// Cloudflare Worker Secrets 필수 설정:
//   - GAS_SYNC_URL : civil-pe-sync.gs 웹앱 배포 URL (https://script.google.com/macros/s/.../exec)
//   - SYNC_PIN     : (선택) Worker 엣지 단계에서도 1차 검증할 PIN (미설정 시 GAS Script Properties에서 검증)

const SEC_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};

function buildCorsHeaders(origin, reqOrigin) {
  const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || "");
  const isGhPages = /^https:\/\/momoworker\.github\.io$/i.test(origin || "");
  const isSame = origin && origin === reqOrigin;
  const allowOrigin = (isSame || isLocal || isGhPages) ? origin : reqOrigin;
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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const CORS_HEADERS = buildCorsHeaders(request.headers.get("Origin") || "", url.origin);

    // 1. 행망 우회 구글 드라이브 PIN 동기화 프록시 (/api/sync)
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
          const pin = (request.headers.get("X-Sync-Pin") || "").trim();
          if (!pin) {
            return new Response(
              JSON.stringify({ ok: false, error: "PIN이 필요합니다." }),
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
          const bodyPin = headerPin || (parsedBody && parsedBody.pin ? String(parsedBody.pin).trim() : "");
          if (!bodyPin) {
            return new Response(
              JSON.stringify({ ok: false, error: "PIN이 필요합니다." }),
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

    // 2. 정적 자산 서빙 (내부 스크립트·문서 파일 노출 차단)
    if (env && env.ASSETS) {
      if (
        /\.(gs|py|toml|env|yml|yaml|sh|bak|zip|md|sql|log|key|pem|ini)$/i.test(url.pathname) ||
        /^\/(worker\.js|wrangler\.jsonc?|cloudflare\/|apps-script\/|\.git\/|\.github\/)/i.test(url.pathname)
      ) {
        return new Response("Not Found", {
          status: 404,
          headers: { ...SEC_HEADERS, "Cache-Control": "public, max-age=3600" },
        });
      }

      const assetResp = await env.ASSETS.fetch(request);
      const hdrs = new Headers(assetResp.headers);
      Object.entries(SEC_HEADERS).forEach(([k, v]) => {
        if (!hdrs.has(k)) hdrs.set(k, v);
      });
      return new Response(assetResp.body, {
        status: assetResp.status,
        statusText: assetResp.statusText,
        headers: hdrs,
      });
    }

    return new Response("Not Found", { status: 404, headers: SEC_HEADERS });
  },
};
