import assert from "node:assert/strict";
import test from "node:test";
import { reorderSteps } from "../lib/admin/order.ts";

const steps = Object.freeze(["a", "b", "c", "d"].map((id) => Object.freeze({ id })));

test("moves a step in both directions without mutating the saved order", () => {
  assert.deepEqual(reorderSteps(steps, "a", "d").map(({ id }) => id), ["b", "c", "d", "a"]);
  assert.deepEqual(reorderSteps(steps, "d", "b").map(({ id }) => id), ["a", "d", "b", "c"]);
  assert.deepEqual(steps.map(({ id }) => id), ["a", "b", "c", "d"]);
});
test("leaves no-op and stale drag targets alone", () => {
  assert.equal(reorderSteps(steps, "b", "b"), steps);
  assert.equal(reorderSteps(steps, "missing", "b"), steps);
  assert.equal(reorderSteps(steps, "b", "missing"), steps);
});
