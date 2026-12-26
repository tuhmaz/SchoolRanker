import test, { before } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { DbStorage, type IStorage } from "../server/storage";
import { DbSessionStore } from "../server/sessionStore";

let db: any;
let storage: IStorage;
let userId: string;
before(async () => {
  const pg = new PGlite();
  await pg.exec(`
    create table schools (id varchar primary key default gen_random_uuid(), name text not null unique, created_at timestamptz not null default now());
    create table users (id varchar primary key default gen_random_uuid(), username text not null unique, password_hash text not null, name text not null,
      role text not null default 'teacher', school_id varchar not null references schools(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
    create table teacher_records (user_id varchar primary key references users(id) on delete cascade, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
  `);
  db = drizzle(pg);
  storage = new DbStorage(db);
  userId = (await storage.createUser({ username: "t", password: "Test-1234", name: "n", role: "teacher", schoolName: "s" })).id;
});

test("simultaneous saves from several devices all survive in the database", async () => {
  await Promise.all(Array.from({ length: 6 }, (_, i) =>
    storage.updateTeacherRecords(userId, (data) => ({ ...data, [`k${i}`]: i }) as any)));
  const saved = (await storage.getTeacherRecords(userId))!.data as any;
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => saved[`k${i}`]), [0, 1, 2, 3, 4, 5]);
});

const p = <T>(fn: (cb: (e: any, v?: T) => void) => void) => new Promise<T | undefined>((ok, no) => fn((e, v) => (e ? no(e) : ok(v))));
const sess = (ms: number, uid = "u1"): any => ({ userId: uid, cookie: { originalMaxAge: ms, expires: new Date(Date.now() + ms).toISOString() } });

test("a login session survives a server restart", async () => {
  const first = new DbSessionStore(db);
  await first.ensureTable();
  await p((cb) => first.set("sid1", sess(60_000), cb));
  const afterRestart = new DbSessionStore(db);
  await afterRestart.ensureTable();
  assert.equal((await p<any>((cb) => afterRestart.get("sid1", cb)))?.userId, "u1");
});

test("sessions expire, are pruned, and can be destroyed", async () => {
  const store = new DbSessionStore(db);
  await p((cb) => store.set("gone", sess(-1000), cb));
  assert.equal(await p((cb) => store.get("gone", cb)), null);
  await store.prune();
  await p((cb) => store.set("bye", sess(60_000), cb));
  await p((cb) => store.destroy("bye", cb));
  assert.equal(await p((cb) => store.get("bye", cb)), null);
});

test("touch extends a session that is close to expiring", async () => {
  const store = new DbSessionStore(db);
  await p((cb) => store.set("t", sess(300), cb));
  await p((cb) => store.touch("t", sess(7 * 24 * 3600_000), cb));
  await new Promise((r) => setTimeout(r, 400));
  assert.equal((await p<any>((cb) => store.get("t", cb)))?.userId, "u1");
});
