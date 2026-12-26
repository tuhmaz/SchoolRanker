// قواعد جمع العلامات، مشتركة بين الواجهة والخادم.
// المعادلات مطابقة لقالب mark_s.xlsx: المجموع يحتاج التقويمات الأربعة، والسنوي متوسط الفصلين.
export const TERM_MAX = 100;

type Mark = number | null | undefined;
type StudentMarks = Record<string, unknown>;

const isMark = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

export const termTotal = (marks: Mark[]): number | null =>
  marks.length > 0 && marks.every(isMark) ? (marks as number[]).reduce((sum, v) => sum + v, 0) : null;

export const annualResult = (term1: Mark[], term2: Mark[]): number | null => {
  const a = termTotal(term1);
  const b = termTotal(term2);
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
