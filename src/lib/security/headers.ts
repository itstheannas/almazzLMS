const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

function supabaseOrigins(): { https: string; wss: string } {
  if (!SUPABASE_URL) {
    return { https: "https://*.supabase.co", wss: "wss://*.supabase.co" };
  }
  const { host } = new URL(SUPABASE_URL);
  return { https: `https://${host}`, wss: `wss://${host}` };
}

export function generateNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export function buildContentSecurityPolicy(nonce: string): string {
  const dev = process.env.NODE_ENV === "development";
  const supabase = supabaseOrigins();

  const directives = [
    `default-src 'self'`,
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'unsafe-inline' https:${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data: ${supabase.https}`,
    `font-src 'self'`,
    `connect-src 'self' ${supabase.https} ${supabase.wss}${dev ? " ws:" : ""}`,
    `media-src 'self'`,
    `worker-src 'self' blob:`,
    `frame-src https://www.youtube-nocookie.com https://drive.google.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ];
  if (!dev) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

export function applySecurityHeaders(headers: Headers, csp: string): void {
  headers.set("Content-Security-Policy", csp);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  );
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  if (process.env.NODE_ENV === "production") {
    headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }
}
