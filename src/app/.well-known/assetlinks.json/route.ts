import { assetLinks } from "@/lib/sling/assetLinks";

export const dynamic = "force-dynamic";

/** Set ANDROID_PACKAGE_NAME and ANDROID_SHA256_FINGERPRINTS (see docs/android.md); until then this is an empty list. */
export function GET() {
  return Response.json(assetLinks(process.env.ANDROID_PACKAGE_NAME, process.env.ANDROID_SHA256_FINGERPRINTS), {
    headers: { "cache-control": "public, max-age=300" },
  });
}
