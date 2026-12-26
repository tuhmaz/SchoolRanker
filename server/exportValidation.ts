import { findMarkProblems } from "@shared/grades";

/** خطأ في بيانات الطلب نفسه، يُعاد للمستخدم بالحالة 400 مع رسالته. */
export class ExportInputError extends Error {}

const NO_STUDENTS = "لا توجد بيانات طلبة في الطلب";
const text = (value: unknown) => (value == null ? "" : String(value).trim());
const isList = (value: unknown): value is any[] => Array.isArray(value) && value.length > 0;

const splitNameOf = (s: any) => text(s?.fullName) || [s?.firstName, s?.fatherName, s?.grandName, s?.familyName].map(text).join("").trim();

const requireNames = (students: any[], nameOf: (s: any) => string) => {
  const missing = students.filter((s) => !nameOf(s)).length;
  if (missing > 0) throw new ExportInputError(`${missing} من الطلبة بلا اسم في الطلب`);
};

const requireClassesAndStudents = (body: any) => {
  if (!isList(body?.classes)) throw new ExportInputError("لا توجد صفوف في الطلب");
  if (!isList(body?.students)) throw new ExportInputError(NO_STUDENTS);
  requireNames(body.students, (s) => text(s?.name));
};

const requireValidMarks = (body: any) => {
  const names = new Map<string, string>(body.students.map((s: any) => [text(s?.id), text(s?.name)]));
  const problems: string[] = [];
  for (const [key, group] of Object.entries<any>(body.gradebook?.byGroup ?? {})) {
    for (const [studentId, grades] of Object.entries<any>(group?.gradesByStudentId ?? {})) {
      const name = names.get(studentId);
      if (!name || !grades) continue;
      for (const { term, total } of findMarkProblems(grades)) {
        const [className, division, subject] = key.split("|||");
        const place = [className, division, subject].filter(Boolean).join(" - ");
        problems.push(`${name} (${place}): مجموع الفصل ${term === 1 ? "الأول" : "الثاني"} ${total}`);
      }
    }
  }
  if (problems.length > 0) {
    const more = problems.length > 5 ? ` و${problems.length - 5} غيرها` : "";
    throw new ExportInputError(`علامات يتجاوز مجموعها 100: ${problems.slice(0, 5).join("، ")}${more}`);
  }
};

export type ExportKind =
  | "main-gradebook" | "side-gradebook" | "performance" | "performance-cover"
  | "attendance" | "lesson-attendance" | "certificate" | "schedule";

const validators: Record<ExportKind, (body: any) => void> = {
  "main-gradebook": (b) => { requireClassesAndStudents(b); requireValidMarks(b); },
  "side-gradebook": (b) => { requireClassesAndStudents(b); requireValidMarks(b); },
  performance: requireClassesAndStudents,
  "performance-cover": () => {},
  attendance: (b) => {
    if (!isList(b?.classes)) throw new ExportInputError("لا توجد شعب في الطلب");
    if (!isList(b?.students)) throw new ExportInputError(NO_STUDENTS);
    requireNames(b.students, splitNameOf);
    const classIds = new Set(b.classes.map((c: any) => c?.id));
    const orphans = b.students.filter((s: any) => !classIds.has(s?.classId)).length;
    if (orphans > 0) throw new ExportInputError(`${orphans} من الطلبة غير مرتبطين بشعبة في الطلب`);
  },
  "lesson-attendance": (b) => {
    if (!text(b?.className)) throw new ExportInputError("يجب تحديد اسم الصف");
    if (!isList(b?.students)) throw new ExportInputError(NO_STUDENTS);
  },
  certificate: (b) => { if (!isList(b?.students)) throw new ExportInputError(NO_STUDENTS); },
  schedule: (b) => {
    if (!isList(b?.students)) throw new ExportInputError(NO_STUDENTS);
    requireNames(b.students, splitNameOf);
  },
};

export const validateExport = (kind: ExportKind, body: unknown) => {
  if (!body || typeof body !== "object") throw new ExportInputError("الطلب فارغ");
  validators[kind](body);
};
