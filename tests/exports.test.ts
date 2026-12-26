import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { countNames, load, makeSchool, startServer } from "./helpers";

let srv: Awaited<ReturnType<typeof startServer>>;
before(async () => { srv = await startServer(); });
after(() => srv.close());

let ipCounter = 0;
const freshClient = () => srv.client(`10.1.${Math.floor(ipCounter / 250)}.${(ipCounter++ % 250) + 1}`);

const exportBook = async (kind: string, payload: unknown) => {
  const call = freshClient();
  const made = await call("POST", `/api/export/${kind}`, payload);
  assert.equal(made.status, 200, JSON.stringify(made.json));
  const parts = made.json.parts ?? [{ id: made.json.id }];
  const books = [];
  for (const part of parts) {
    const url = kind === "schedule" ? `/api/export/schedule/${part.id}` : `/api/export/${kind}?id=${part.id}`;
    const file = await call("GET", url);
    assert.equal(file.status, 200);
    books.push(await load(file.buffer));
  }
  return { books, body: made.json, names: books.reduce((n, b) => n + countNames(b), 0) };
};

for (const [label, cls, d, s, n] of [
  ["homeroom teacher, 3 divisions x 6 subjects", "الصف الثاني", 3, 6, 40],
  ["two divisions x 6 subjects", "الصف الثاني", 2, 6, 40],
  ["small lower class", "الصف الأول", 1, 6, 30],
  ["upper grades, far over one book", "الصف السابع", 8, 8, 40],
] as const) {
  test(`main gradebook keeps every student: ${label}`, async () => {
    const { names } = await exportBook("main-gradebook", makeSchool(cls, d, s, n));
    assert.equal(names, d * s * n);
  });
}

test("main gradebook that fits stays a single file", async () => {
  const { body } = await exportBook("main-gradebook", makeSchool("الصف السابع", 2, 2, 40));
  assert.equal(body.parts.length, 1);
});

test("main gradebook warns about a division without subjects", async () => {
  const p = makeSchool("الصف السابع", 2, 1, 10);
  p.classes[0].divisions[1].subjects = [];
  const { body, names } = await exportBook("main-gradebook", p);
  assert.equal(names, 10);
  assert.equal(body.warnings.length, 1);
  assert.match(body.warnings[0], /10/);
});

test("main gradebook writes marks and totals", async () => {
  const p: any = makeSchool("الصف السابع", 1, 1, 1);
  p.gradebook = { byGroup: { "الصف السابع|||1|||مادة 1": { gradesByStudentId: { "d0-0": {
    t1Eval1: 18, t1Eval2: 15, t1Eval3: 17, t1Eval4: 35, t2Eval1: 16, t2Eval2: 14, t2Eval3: 18, t2Eval4: 30 } } } } };
  const { books } = await exportBook("main-gradebook", p);
  let found: unknown[] = [];
  books[0].eachSheet((ws) => ws.eachRow((row) => {
    if (String(row.getCell(2).value).startsWith("طالب تجريبي")) {
      found = ["D", "E", "F", "G", "L", "M", "N", "O"].map((c) => row.getCell(c).value);
    }
  }));
  assert.deepEqual(found, [18, 15, 17, 35, 16, 14, 18, 30]);
});

for (const kind of ["main-gradebook", "side-gradebook"]) {
  test(`${kind} refuses a term total above 100 and names the student`, async () => {
    const p: any = makeSchool("الصف السابع", 1, 1, 1);
    const key = kind === "main-gradebook" ? "الصف السابع|||1|||مادة 1" : "الصف السابع|||1";
    p.gradebook = { byGroup: { [key]: { gradesByStudentId: { "d0-0": { t1Eval1: 95, t1Eval2: 95 } } } } };
    const res = await freshClient()("POST", `/api/export/${kind}`, p);
    assert.equal(res.status, 400);
    assert.match(res.json.message, /طالب تجريبي 1-1/);
  });
}

test("side gradebook annual result is the mean of the term totals", async () => {
  const p: any = makeSchool("الصف السابع", 1, 1, 1);
  p.gradebook = { byGroup: { "الصف السابع|||1": { gradesByStudentId: { "d0-0": {
    t1Eval1: 18, t1Eval2: 15, t1Eval3: 17, t1Final: 35, t2Eval1: 16, t2Eval2: 14, t2Eval3: 18, t2Final: 30 } } } } };
  const { books } = await exportBook("side-gradebook", p);
  const row = books[0].worksheets[0].getRow(7);
  assert.deepEqual(["G", "M", "N"].map((c) => row.getCell(c).value), [85, 78, 82]);
});

const named = (n: number, classId = "c1") =>
  Array.from({ length: n }, (_, k) => ({ id: `a${k}`, firstName: `طالب تجريبي ${k + 1}`, fatherName: "أب", grandName: "جد", familyName: "عائلة", classId }));

test("side gradebook and performance log list every student", async () => {
  const p = makeSchool("الصف السابع", 2, 2, 45);
  assert.equal((await exportBook("side-gradebook", p)).names, 180);
  assert.equal((await exportBook("performance", p)).names, 180);
});

test("attendance lists every student for each month and marks the absence", async () => {
  const { names, books } = await exportBook("attendance", {
    year: "2026", month: 10, months: [10, 11], classes: [{ id: "c1", name: "السابع أ" }], students: named(45),
    attendance: [{ studentId: "a0", date: "2026-10-05", status: "absent" }],
  });
  assert.equal(names, 90);
  let marks = 0;
  books[0].eachSheet((ws) => ws.eachRow((r) => r.eachCell((c) => { if (c.value === "✗") marks++; })));
  assert.equal(marks, 1);
});

test("schedule lists every student in both terms", async () => {
  assert.equal((await exportBook("schedule", { students: named(45), absences: [] })).names, 90);
});

test("certificate makes one sheet per student", async () => {
  const { body } = await exportBook("certificate", {
    info: { schoolName: "م", academicYear: "2026/2027", grade: "السابع", division: "أ" },
    students: [1, 2, 3].map((i) => ({ id: String(i), name: `طالب تجريبي ${i}`, subjects: [{ name: "العلوم", first: 85, second: 78, average: 82, maxScore: 100, minScore: 50 }] })),
  });
  assert.equal(body.count, 3);
});

test("lesson attendance and performance cover are produced", async () => {
  const s = [{ id: "1", name: "طالب تجريبي 1" }];
  await exportBook("lesson-attendance", { className: "السابع", students: s, lessons: [{ name: "الأولى", absentStudentIds: ["1"] }] });
  await exportBook("performance-cover", makeSchool("الصف السابع", 1, 1, 1));
});

for (const [kind, payload] of [
  ["attendance", { month: 10, classes: [{ id: "c1", name: "x" }], students: [{ id: "1", name: "wrong shape", class: "x" }], attendance: [] }],
  ["attendance", { month: 10, classes: [], students: named(1), attendance: [] }],
  ["schedule", { students: [{ id: "1", name: "wrong shape" }], absences: [] }],
  ["schedule", { students: [] }],
  ["main-gradebook", { classes: [], students: [] }],
  ["side-gradebook", { classes: makeSchool("الصف السابع", 1, 1, 1).classes, students: [] }],
  ["performance", {}],
  ["certificate", {}],
  ["lesson-attendance", { students: [] }],
] as const) {
  test(`${kind} answers 400 to an incomplete request: ${JSON.stringify(payload).slice(0, 50)}`, async () => {
    const res = await freshClient()("POST", `/api/export/${kind}`, payload);
    assert.equal(res.status, 400);
    assert.ok(res.json.message);
  });
}

test("a downloaded export is removed from disk", async () => {
  const call = freshClient();
  const made = await call("POST", "/api/export/performance", makeSchool("الصف السابع", 1, 1, 1));
  const file = path.resolve("exports", made.json.filename);
  assert.ok(fs.existsSync(file));
  await call("GET", `/api/export/performance?id=${made.json.id}`);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(fs.existsSync(file), false);
});

for (const kind of ["main-gradebook", "side-gradebook"]) {
  test(`${kind} totals a 30/30/40 term for grade 7 in 2026/2027`, async () => {
    const p: any = { ...makeSchool("الصف السابع", 1, 1, 1), year: "2026/2027" };
    const key = kind === "main-gradebook" ? "الصف السابع|||1|||مادة 1" : "الصف السابع|||1";
    p.gradebook = { byGroup: { [key]: { gradesByStudentId: { "d0-0": {
      t1Eval1: 27, t1Eval2: 25, t1Eval4: 33, t1Final: 33, t2Eval1: 25, t2Eval2: 23, t2Eval4: 30, t2Final: 30 } } } } };
    const { books } = await exportBook(kind, p);
    const cols = kind === "main-gradebook" ? ["H", "P", "Q"] : ["G", "M", "N"];
    let found: unknown[] = [];
    books[0].eachSheet((ws) => ws.eachRow((row) => {
      if (String(row.getCell(2).value).startsWith("طالب تجريبي")) {
        found = cols.map((c) => { const v: any = row.getCell(c).value; return v && typeof v === "object" ? v.result : v; });
      }
    }));
    assert.deepEqual(found, [85, 78, 82]);
  });
}
