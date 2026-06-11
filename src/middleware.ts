import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import {
  applySecurityHeaders,
  buildContentSecurityPolicy,
  generateNonce,
} from "@/lib/security/headers";

export async function middleware(request: NextRequest) {
  const nonce = generateNonce();
  const csp = buildContentSecurityPolicy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  const response = await updateSession(request, requestHeaders);
  applySecurityHeaders(response.headers, csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?)$).*)",
  ],
};

