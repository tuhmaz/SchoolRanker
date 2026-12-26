// قواعد جمع العلامات، مشتركة بين الواجهة والخادم.
import { extractGradeLevel, isLowerLevelClassName, normalizeArabicDigits } from "./gradeLevel";

export const TERM_MAX = 100;

type Mark = number | null | undefined;
type StudentMarks = Record<string, unknown>;

const isMark = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

/**
 * هل يحتاج الفصل إلى «التقويم الثالث»؟
 * منذ 2026/2027 للصفوف 4-12: تقويم أول 30 وثانٍ 30 ونهائي 40 (المادة 4 من أسس النجاح).
 * الصفوف 1-3 أربع فترات متساوية، والأعوام السابقة أربعة مكونات لكل الصفوف.
 */
export const needsThirdMark = (className?: string, year?: string): boolean => {
  const grade = extractGradeLevel(className);
  if (grade != null ? grade < 4 : isLowerLevelClassName(className)) return true;
  const years = normalizeArabicDigits(String(year ?? "")).match(/20\d{2}/g);
  return years ? Math.min(...years.map(Number)) < 2026 : false;
};

/** المجموع عند اكتمال العلامات. الترتيب: الأول، الثاني، الثالث، النهائي. */
export const termTotal = (marks: Mark[], thirdMark = true): number | null =>
  marks.length > 0 && marks.every((mark, i) => isMark(mark) || (i === 2 && !thirdMark)) ? partialSum(marks) : null;

export const annualResult = (term1: Mark[], term2: Mark[], thirdMark = true): number | null => {
  const a = termTotal(term1, thirdMark);
  const b = termTotal(term2, thirdMark);
  return a != null && b != null ? Math.round((a + b) / 2) : null;
};

export const partialSum = (marks: unknown[]): number => marks.filter(isMark).reduce((sum, v) => sum + v, 0);

export const term1Marks = (g: StudentMarks) => [g.t1Eval1, g.t1Eval2, g.t1Eval3, g.t1Eval4 ?? g.t1Final];
export const term2Marks = (g: StudentMarks) => [
  g.t2Eval1 ?? g.eval1,
  g.t2Eval2 ?? g.eval2,
  g.t2Eval3 ?? g.eval3,
  g.t2Eval4 ?? g.t2Final ?? g.final,
];

/** يعيد الفصول التي يتجاوز مجموع علاماتها 100، حتى قبل اكتمال التقويمات. */
export const findMarkProblems = (grades: StudentMarks): Array<{ term: 1 | 2; total: number }> =>
  ([1, 2] as const)
    .map((term) => ({ term, total: partialSum(term === 1 ? term1Marks(grades) : term2Marks(grades)) }))
    .filter(({ total }) => total > TERM_MAX);
