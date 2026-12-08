import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { funnelTemplates, signalTemplates } from "../lib/admin/funnel-templates.ts";

const allTemplates = [...funnelTemplates, ...signalTemplates];

test("provides one bundled template for each of the five game brands", () => {
  assert.deepEqual(funnelTemplates.map(({ brand }) => brand), ["Nex11", "Pulse999", "PulseNow", "SUPP12", "X111"]);
  assert.deepEqual(funnelTemplates.map(({ game }) => game), ["Tower Crash", "Dragon Tiger", "Teen Patti", "Aviator", "SkyRise"]);
});

test("bundles a distinct Aviator signal template for each Android app", () => {
  assert.deepEqual(signalTemplates.map(({ brand }) => brand), ["Nex11", "Pulse999", "PulseNow", "SUPP12"]);
  assert.ok(signalTemplates.every(({ game }) => game === "Aviator Signal"));
  assert.equal(new Set(allTemplates.map(({ id }) => id)).size, allTemplates.length);
});

test("bundled covers are available in the draft and step image workflows", () => {
  const migration = readFileSync(new URL("../supabase/migrations/0007_signal_template_covers.sql", import.meta.url), "utf8");
  const draftCover = new RegExp(migration.match(/p_cover !~ '([^']+)'/)[1]);
  const stepCover = new RegExp(migration.match(/p_url !~ '(\^\/funnel-templates\/[^']+)'/)[1]);

  for (const template of allTemplates) {
    assert.match(template.id, /^[a-z0-9-]{3,34}$/);
    assert.match(template.color, /^#[\da-f]{6}$/);
    assert.ok(existsSync(new URL("../public" + template.cover, import.meta.url)));
    if (template.logo) assert.ok(existsSync(new URL("../public" + template.logo, import.meta.url)));
    assert.match(template.cover, draftCover);
    assert.match(template.cover, stepCover);
  }
});

test("every language has three editable steps and a WhatsApp finish", () => {
  for (const { steps } of allTemplates) {
    assert.equal(steps.en.length, 3);
    assert.equal(steps.ur.length, 3);
    assert.match(steps.en[2].button_label, /WhatsApp/);
    assert.match(steps.ur[2].button_label, /واٹس ایپ/);
    for (const step of [...steps.en, ...steps.ur]) {
      assert.ok(step.title.length <= 200 && step.body.length <= 20000 && step.button_label.length <= 100);
    }
  }
});
