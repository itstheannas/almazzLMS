import "server-only";
import { headers } from "next/headers";

export async function getCanonicalOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    return new URL(configured).origin;
  }
  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  const protocol = headerList.get("x-forwarded-proto") ?? "https";
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) {
    throw new Error("Unresolvable request host; set NEXT_PUBLIC_SITE_URL");
  }
  return `${protocol}://${host}`;
}
