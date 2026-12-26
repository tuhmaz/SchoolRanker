import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { adsAllowedOn } from "../client/src/lib/adPolicy";

test("ads run on content pages only", () => {
  for (const p of ["/", "/about", "/privacy", "/instructions", "/tutorials", "/templates"]) assert.equal(adsAllowedOn(p), true, p);
  for (const p of ["/settings", "/teacher-agial", "/main-gradebook", "/side-gradebook", "/attendance", "/lesson-attendance", "/performance", "/schedule", "/gradebook-analyzer", "/dashboard", "/dashboard/records", "/login", "/register"])
    assert.equal(adsAllowedOn(p), false, p);
});

test("the ad script is not loaded for every page from index.html", () => {
  assert.doesNotMatch(fs.readFileSync("client/index.html", "utf8"), /adsbygoogle\.js/);
});
