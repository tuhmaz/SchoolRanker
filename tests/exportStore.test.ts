import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { purgeExpiredExports } from "../server/exportStore";

test("purge deletes old workbooks and keeps fresh ones and other files", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "exports-"));
  const old = new Date(Date.now() - 60 * 60 * 1000);
  for (const f of ["old.xlsx", "fresh.xlsx", "old.txt"]) await fs.writeFile(path.join(dir, f), "x");
  await fs.utimes(path.join(dir, "old.xlsx"), old, old);
  await fs.utimes(path.join(dir, "old.txt"), old, old);
  await purgeExpiredExports(dir, 30 * 60 * 1000);
  assert.deepEqual((await fs.readdir(dir)).sort(), ["fresh.xlsx", "old.txt"]);
});

test("purge tolerates a missing directory", async () => {
  await purgeExpiredExports("/tmp/does-not-exist-exports", 1000);
});
