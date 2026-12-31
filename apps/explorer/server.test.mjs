import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:net";
import { test } from "node:test";
import { createEventReader, readSelection, workspaces } from "./database.mjs";
import { createExplorerServer } from "./server.mjs";

const passphrase = "automated single-use test passphrase";
const correlation = "300c0792-529f-4355-a367-521b382e859f";

test("Explorer requires its own operator session and rejects out-of-scope reads", async (t) => {
  const portProbe = createServer();
  await new Promise((resolve) => portProbe.listen(0, "127.0.0.1", resolve));
  const { port } = portProbe.address();
  await new Promise((resolve) => portProbe.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const reads = [];
  const server = createExplorerServer({
    operatorDigest: createHash("sha256").update(passphrase).digest(),
    readEvents: async (scope) => {
      reads.push(scope);
      return { correlation: scope.correlation, runs: [], events: [] };
    },
    origin,
    customerOrigin: "http://127.0.0.1:3337",
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const get = (path, headers) => fetch(origin + path, { headers, redirect: "manual" });
  const post = (path, headers = {}, value = passphrase) => fetch(origin + path, {
    method: "POST", headers: { Origin: origin, ...headers }, redirect: "manual",
    body: new URLSearchParams({ passphrase: value }),
  });
  const eventsPath = `/explorer/events?correlation=${correlation}`;
  assert.equal((await get(eventsPath, { Cookie: "approveflow_billing_session=customer" })).status, 401);
  assert.equal((await get("/explorer/docs/evidence")).status, 401);
  assert.equal((await post("/explorer/session", { Origin: "http://127.0.0.1:3337" })).status, 403);
  assert.equal((await post("/explorer/session", {}, "incorrect")).status, 401);
  assert.deepEqual(reads, []);

  const session = await post("/explorer/session");
  assert.equal(session.status, 303);
  const cookie = session.headers.get("set-cookie");
  assert.match(cookie, /Path=\/explorer; HttpOnly; SameSite=Strict/);
  const headers = { Cookie: cookie.split(";")[0] };
  assert.equal((await get("/explorer/events?workspace=unapproved-tenant", headers)).status, 400);
  assert.equal((await get("/explorer/events?correlation=invalid", headers)).status, 400);
  assert.deepEqual(reads, []);

  const response = await get(eventsPath, headers);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).correlation, correlation);
  assert.deepEqual(reads, [{ workspace: workspaces.keys().next().value, correlation }]);
  assert.equal((await post("/explorer/sign-out", headers)).status, 303);
  assert.equal((await get(eventsPath, headers)).status, 401);
});

test("Event reader scopes the run and history to one workspace in a read-only transaction", async () => {
  const queries = [];
  const client = {
    async query(sql, values = []) {
      queries.push({ sql, values });
      if (sql.includes("group by")) return { rows: [{ correlation_id: correlation }] };
      return { rows: [] };
    },
    release() { queries.push({ sql: "release" }); },
  };
  const reader = createEventReader({ connect: async () => client });
  const selection = readSelection(new URLSearchParams());
  assert.equal((await reader(selection)).correlation, correlation);
  assert.match(queries[0].sql, /repeatable read read only/);
  const scoped = queries.filter(({ sql }) => sql.includes("subscription_event"));
  assert.equal(scoped.length, 2);
  for (const { sql, values } of scoped) {
    assert.match(sql, /w\.slug = \$1/);
    assert.equal(values[0], selection.workspace);
  }
  assert.equal(scoped[1].values[2], correlation);
  assert.deepEqual(queries.slice(-2).map(({ sql }) => sql), ["rollback", "release"]);
});
