/**
 * Digital Asset Links for the Android app: this file at /.well-known/assetlinks.json is
 * how Android checks that the app and this site belong together, so the app opens
 * full screen instead of showing a browser address bar.
 */
const PACKAGE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export interface AssetLinkStatement {
  relation: string[];
  target: { namespace: "android_app"; package_name: string; sha256_cert_fingerprints: string[] };
}

/** Accepts SHA-256 fingerprints separated by commas, spaces or new lines, with or without colons. */
export function parseFingerprints(raw: string | undefined): string[] {
  if (!raw) return [];
  const out: string[] = [];
  for (const part of raw.split(/[\s,;]+/)) {
    let fp = part.trim().toUpperCase();
    if (/^[0-9A-F]{64}$/.test(fp)) fp = fp.match(/../g)!.join(":");
    if (FINGERPRINT.test(fp) && !out.includes(fp)) out.push(fp);
  }
  return out;
}

export function assetLinks(packageName: string | undefined, fingerprints: string | undefined): AssetLinkStatement[] {
  const pkg = packageName?.trim() ?? "";
  const fps = parseFingerprints(fingerprints);
  if (!PACKAGE.test(pkg) || fps.length === 0) return [];
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: fps },
    },
  ];
}
