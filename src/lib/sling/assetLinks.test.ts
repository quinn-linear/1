import assert from "node:assert/strict";
import { test } from "node:test";
import { assetLinks, parseFingerprints } from "./assetLinks.ts";

const A = "14:6D:E9:83:C5:73:06:50:D8:EE:B9:95:2F:34:FC:64:16:A0:83:42:E6:1D:BE:A8:8A:04:96:B2:3F:CF:44:E5";
const B_RAW = "aa11bb22cc33dd44ee55ff6600112233445566778899aabbccddeeff00112233";

test("fingerprints are normalised, deduplicated and validated", () => {
  const b = "AA:11:BB:22:CC:33:DD:44:EE:55:FF:66:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33";
  assert.deepEqual(parseFingerprints(`${A.toLowerCase()}, ${B_RAW}\n${A} nope`), [A, b]);
  assert.deepEqual(parseFingerprints(undefined), []);
  assert.deepEqual(parseFingerprints("12:34"), []);
});

test("the statement names the app and its signing keys", () => {
  assert.deepEqual(assetLinks("com.example.sling", A), [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: "com.example.sling", sha256_cert_fingerprints: [A] },
    },
  ]);
});

test("nothing is published until both the package and a fingerprint are set", () => {
  assert.deepEqual(assetLinks(undefined, A), []);
  assert.deepEqual(assetLinks("sling", A), [], "package names need a dot");
  assert.deepEqual(assetLinks("com.example.sling", ""), []);
});
