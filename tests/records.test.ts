import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { makeSchool, startServer } from "./helpers";

let srv: Awaited<ReturnType<typeof startServer>>;
before(async () => { srv = await startServer(); });
after(() => srv.close());

test("saving the class list keeps marks and attendance that were already saved", async () => {
  const call = srv.client("10.8.0.1");
  await call("POST", "/api/auth/register", { username: "keeper", password: "Test-1234", name: "معلم", schoolName: "مدرسة" });
  const { classes, students } = makeSchool("الصف السابع", 1, 1, 2);
  assert.equal((await call("PUT", "/api/dashboard/records", { classes, students, town: "إربد" })).status, 200);
  await call("PUT", "/api/dashboard/main-gradebook", { className: "الصف السابع", division: "1", subject: "مادة 1", gradesByStudentId: { "d0-0": { t1Eval1: 18 } } });
  await call("PUT", "/api/dashboard/attendance", { divisionId: "d0", attendanceByDate: { "2026-10-05": [{ studentId: "d0-0", status: "absent" }] } });
  assert.equal((await call("PUT", "/api/dashboard/records", { classes, students })).status, 200);

  const main = (await call("GET", "/api/dashboard/main-gradebook")).json.mainGradebook;
  assert.equal(main?.byGroup["الصف السابع|||1|||مادة 1"].gradesByStudentId["d0-0"].t1Eval1, 18);
  const att = (await call("GET", "/api/dashboard/attendance?divisionId=d0")).json.attendanceByDate;
  assert.equal(att["2026-10-05"][0].status, "absent");
  assert.equal((await call("GET", "/api/dashboard/records")).json.record.data.town, undefined);
});
