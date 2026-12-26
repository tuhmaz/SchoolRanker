import test from "node:test";
import assert from "node:assert/strict";
import { annualResult, findMarkProblems, needsThirdMark, termTotal } from "../shared/grades";

test("term total needs all four marks", () => {
  assert.equal(termTotal([18, 15, 17, 35]), 85);
  assert.equal(termTotal([18, 15, null, 35]), null);
});

test("annual result is the rounded mean of the two term totals", () => {
  assert.equal(annualResult([18, 15, 17, 35], [16, 14, 18, 30]), 82);
  assert.equal(annualResult([18, 15, 17, 35], [16, null, 18, 30]), null);
});

test("marks that add up to more than 100 in a term are reported", () => {
  assert.deepEqual(findMarkProblems({ t1Eval1: 95, t1Eval2: 95, t1Eval3: 95, t1Eval4: 95 }), [{ term: 1, total: 380 }]);
  assert.deepEqual(findMarkProblems({ t2Eval1: 20, t2Eval2: 20, t2Eval3: 20, t2Final: 41 }), [{ term: 2, total: 101 }]);
  assert.deepEqual(findMarkProblems({ t1Eval1: 20, t1Eval2: 20, t1Eval3: 20, t1Eval4: 40 }), []);
});

test("from 2026/2027 grades 4-12 have two assessments and a final, grades 1-3 keep four periods", () => {
  for (const c of ["الصف الرابع", "الصف السابع", "الصف العاشر", "الأول ثانوي", "الثاني الثانوي العلمي"]) {
    assert.equal(needsThirdMark(c, "2026/2027"), false, c);
    assert.equal(needsThirdMark(c, "2025/2026"), true, c);
  }
  for (const c of ["الصف الأول", "الصف الثاني", "الصف الثالث"]) assert.equal(needsThirdMark(c, "2026/2027"), true, c);
  assert.equal(needsThirdMark("الصف السابع", ""), false);
  assert.equal(needsThirdMark("الصف السابع", "٢٠٢٥/٢٠٢٦"), true);
});

test("a term is complete without the third assessment only where it is not used", () => {
  assert.equal(termTotal([27, 25, null, 33], false), 85);
  assert.equal(termTotal([27, 25, null, 33], true), null);
  assert.equal(termTotal([27, null, null, 33], false), null);
  assert.equal(annualResult([27, 25, null, 33], [25, 23, null, 30], false), 82);
});
