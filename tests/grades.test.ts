import test from "node:test";
import assert from "node:assert/strict";
import { annualResult, findMarkProblems, termTotal } from "../shared/grades";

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
