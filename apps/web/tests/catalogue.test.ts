import { test } from "node:test";
import assert from "node:assert/strict";
import {
  plans,
  classifyPlanChange,
  canAddResource,
} from "../src/lib/entitlements/catalogue.ts";
test("Catalogue tier prices, ranks and caps match the baseline", () => {
  assert.deepEqual(
    plans.map((p) => [p.rank, p.price, p.projects, p.guests, p.storageGB]),
    [
      [1, 39000, 10, 3, 5],
      [2, 79000, 50, 20, 50],
      [3, 149000, null, 100, 500],
    ],
  );
});
for (const from of plans)
  for (const to of plans) {
    test(`BR-CHANGE-01: ${from.name} to ${to.name}`, () => {
      const expected =
        to.rank > from.rank
          ? "UPGRADE"
          : to.rank < from.rank
            ? "DOWNGRADE"
            : "NO_CHANGE";
      assert.equal(classifyPlanChange(from, to), expected);
    });
  }
test("Quota preview: existing over-limit usage cannot increase; data not altered", () => {
  assert.equal(canAddResource(18, 1, 10), false);
  assert.equal(canAddResource(9, 1, 10), true);
  assert.equal(canAddResource(50, 1, null), true);
  assert.equal(canAddResource(0, -1, 10), false);
  assert.equal(canAddResource(NaN, 1, 10), false);
});
test("Feature distinctions match the catalogue", () => {
  assert.deepEqual(
    plans.map((p) => [
      p.timeline,
      p.approval,
      p.webhooks,
      p.customRoles,
      p.api,
    ]),
    [
      [false, false, false, false, "None"],
      [true, true, false, false, "Read only"],
      [true, true, true, true, "Read and write"],
    ],
  );
});
