export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://careeros-cv.vercel.app"
).replace(/\/+$/, "");

export function siteUrl(path = "/"): string {
  return new URL(path, `${SITE_URL}/`).toString();
}
