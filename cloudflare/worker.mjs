const originHost = "rocafa-origin.studioxuan.qzz.io";

const cspPolicy = [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "worker-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "media-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": cspPolicy,
};

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD", ...securityHeaders },
      });
    }

    const upstream = new URL(request.url);
    const isFavicon = upstream.pathname === "/favicon.ico";
    const isVersionedAsset =
      upstream.pathname.startsWith("/assets/") && upstream.searchParams.has("v");

    if (isFavicon) {
      upstream.pathname = "/assets/materials/brand/header-logo.ico";
    }
    upstream.protocol = "https:";
    upstream.host = originHost;

    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.delete("cookie");
    headers.delete("authorization");

    const upstreamResponse = await fetch(upstream, {
      method: request.method,
      headers,
      redirect: "manual",
    });

    const responseHeaders = new Headers(upstreamResponse.headers);
    if (upstreamResponse.status === 200 && isVersionedAsset) {
      responseHeaders.set("Cache-Control", "public, max-age=31536000, immutable");
    }
    for (const [key, value] of Object.entries(securityHeaders)) {
      if (!responseHeaders.has(key)) {
        responseHeaders.set(key, value);
      }
    }

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders,
    });
  },
};
