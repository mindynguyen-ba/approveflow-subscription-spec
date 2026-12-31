import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  accessToken,
  adminPool,
  demoAccount,
  localSupabase,
  seedWorkspace,
} from "./local-billing-fixtures.mjs";

process.loadEnvFile(new URL("../.env.local", import.meta.url));
const email = process.env.APPROVEFLOW_LOCAL_OWNER_EMAIL;
const password = process.env.APPROVEFLOW_LOCAL_OWNER_PASSWORD;
assert.ok(email?.endsWith("@example.com") && password, "Configure the existing local demo Owner.");

const local = await localSupabase();
const owner = await accessToken(local, { email, password });
const [member, guest] = await Promise.all([
  demoAccount(local, "release-1-review-member"),
  demoAccount(local, "release-1-review-guest"),
]);
const pool = adminPool(local);
try {
  const slug = "uat-release-1-review-" + randomBytes(4).toString("hex");
  const fixture = await seedWorkspace(pool, slug, [
    { id: owner.id, role: "OWNER" },
    { id: member.id, role: "MEMBER" },
    { id: guest.id, role: "GUEST" },
  ]);
  const { rows: [snapshot] } = await pool.query(`
    select s.current_plan_id plan, s.status, s.billing_cycle_start_at cycle_start,
      s.billing_cycle_end_at cycle_end, u.active_projects, u.guest_approvers, u.storage_gb,
      (select count(*)::int from public.workspace_membership
        where workspace_id = s.workspace_id and active and role <> 'GUEST') billable_members,
      (select count(*)::int from public.workspace_membership
        where workspace_id = s.workspace_id and active and role = 'GUEST') guest_memberships,
      (select count(*)::int from public.subscription_change_request
        where subscription_id = s.subscription_id) change_requests
    from public.subscription s join public.usage_snapshot u using (workspace_id)
    where s.subscription_id = $1
  `, [fixture.subscription_id]);
  assert.equal(snapshot.plan, "TIER_BASIC");
  assert.equal(snapshot.status, "ACTIVE");
  assert.ok(snapshot.cycle_start < new Date() && snapshot.cycle_end > new Date());
  assert.equal(snapshot.billable_members, 2);
  assert.equal(snapshot.guest_memberships, 1);
  assert.equal(snapshot.change_requests, 0);
  assert.equal(snapshot.active_projects, 18);
  assert.equal(snapshot.guest_approvers, 8);
  assert.equal(Number(snapshot.storage_gb), 21);
  console.log(JSON.stringify({ ...fixture, ...snapshot }, null, 2));
} finally {
  await pool.end();
}
