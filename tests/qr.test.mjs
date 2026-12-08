import assert from "node:assert/strict";
import test from "node:test";
import { qrSvg } from "../lib/admin/qr.ts";

test("creates QR matrices with a quiet zone and room for long campaign URLs", () => {
  const short = qrSvg("https://example.com");
  assert.match(short, /viewBox="0 0 33 33"/);
  assert.match(short, /M4 4h1v1h-1z/);
  assert.match(short, /M28 4h1v1h-1z/);
  assert.notEqual(qrSvg("https://example.net"), short);
  const long = qrSvg("https://example.com/?utm_campaign=" + "a".repeat(1800));
  assert.ok(long.length > short.length);
  assert.equal(qrSvg("x".repeat(3000)), "");
});
