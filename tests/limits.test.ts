import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { makeSchool, startServer } from "./helpers";

let srv: Awaited<ReturnType<typeof startServer>>;
before(async () => { srv = await startServer(); });
after(() => srv.close());
const account = (u: string) => ({ username: u, password: "Test-1234", name: "معلم", schoolName: "مدرسة" });

test("registration stops after 20 accounts an hour from one address", async () => {
  const statuses: number[] = [];
  for (let i = 0; i < 21; i++) statuses.push((await srv.client("10.9.0.1")("POST", "/api/auth/register", account(`bulk${i}`))).status);
  assert.deepEqual(statuses, [...Array(20).fill(200), 429]);
  assert.equal((await srv.client("10.9.0.2")("POST", "/api/auth/register", account("other"))).status, 200);
});

test("exports stop after 60 in ten minutes from one address", async () => {
  const call = srv.client("10.9.0.3");
  let last = 0;
  for (let i = 0; i < 61; i++) last = (await call("POST", "/api/export/performance", {})).status;
  assert.equal(last, 429);
});

test("oversized requests are refused, a full year of attendance is not", async () => {
  const call = srv.client("10.9.0.4");
  assert.equal((await call("POST", "/api/auth/login", { username: "a".repeat(30_000), password: "x" })).status, 413);
  assert.equal((await call("POST", "/api/export/performance", { x: "a".repeat(16 * 1024 * 1024) })).status, 413);
  const p = { ...makeSchool("الصف السابع", 1, 1, 1), pad: "a".repeat(12 * 1024 * 1024) };
  assert.equal((await call("POST", "/api/export/performance", p)).status, 200);
});
