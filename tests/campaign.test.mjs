import assert from "node:assert/strict";
import test from "node:test";
import { campaignUrl, campaignValue, escapeAttribute } from "../lib/admin/share.ts";
import { readUtmParams, withUtmParams } from "../lib/funnel/attribution.ts";

test("creates normalized tags and preserves click identifiers and the hash", () => {
  assert.equal(campaignValue("  Summer ~~ Launch!  "), "summer-~~-launch");
  const url = new URL(campaignUrl("https://ads.example/f/sample?fbclid=AbC&lang=ur#start", {
    utm_source: "Face Book", utm_term: "Fresh Leads", utm_campaign: "July Launch",
  }));
  assert.equal(url.searchParams.get("fbclid"), "AbC");
  assert.equal(url.searchParams.get("lang"), "ur");
  assert.equal(url.searchParams.get("utm_source"), "face-book");
  assert.equal(url.searchParams.get("utm_term"), "fresh-leads");
  assert.equal(url.hash, "#start");
});
test("rejects unusable URLs and removes cleared campaign tags", () => {
  assert.equal(campaignUrl("javascript:alert(1)", {}), "");
  assert.equal(campaignUrl("https://person:password@example.com", {}), "");
  assert.equal(campaignUrl("https://ads.example/?utm_source=old", {}), "https://ads.example/");
  assert.equal(escapeAttribute('x" & <y>'), "x&quot; &amp; &lt;y&gt;");
});
test("carries campaign tags through routes without changing identifier casing", () => {
  const fields = { utm_source: ["one", "two"], utm_term: "Cold Leads", fbclid: "Ab-123" };
  assert.deepEqual(readUtmParams(fields), { utm_source: "one", utm_term: "Cold Leads" });
  assert.equal(withUtmParams("/f/example/2", fields), "/f/example/2?utm_source=one&utm_term=Cold+Leads&fbclid=Ab-123");
});
