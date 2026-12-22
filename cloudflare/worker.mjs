const originHost = "rocafa-origin.studioxuan.qzz.io";
const canonicalHost = "rocafa.2027.studioxuan.qzz.io";
const legacyHost = "rocafa.2026.studioxuan.qzz.io";

const securityHeaders = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD", ...securityHeaders },
      });
    }

    const incoming = new URL(request.url);
    if (incoming.host === legacyHost) {
      const target = new URL(request.url);
      target.protocol = "https:";
      target.host = canonicalHost;
      return new Response(null, {
        status: 301,
        headers: {
          Location: target.toString(),
          "Cache-Control": "public, max-age=3600",
          ...securityHeaders,
        },
      });
    }

    const upstream = new URL(request.url);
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
