// تحديد المرحلة من اسم الصف كما يرد في ملف أجيال.
const ARABIC_DIGIT_MAP: Record<string, string> = {
  "\u0660": "0",
  "\u0661": "1",
  "\u0662": "2",
  "\u0663": "3",
  "\u0664": "4",
  "\u0665": "5",
  "\u0666": "6",
  "\u0667": "7",
  "\u0668": "8",
  "\u0669": "9",
};

export const normalizeArabicDigits = (value: string): string => {
  return value.replace(/[\u0660-\u0669]/g, (digit) => ARABIC_DIGIT_MAP[digit] ?? digit);
};

// ترتيب الكلمات المفتاحية من الأطول للأقصر لتجنب التطابقات الجزئية
// مثلاً: "ثاني ثانوي" يجب أن يُفحص قبل "ثاني" لتجنب الخلط بين الصف الثاني والثاني ثانوي
const GRADE_KEYWORDS: Array<{ grade: number; keywords: string[] }> = [
  { grade: 12, keywords: ["ثاني ثانوي", "الثاني ثانوي", "ثاني عشر", "الثاني عشر", "الصف الثاني عشر", "صف ثاني ثانوي", "12"] },
  { grade: 11, keywords: ["اول ثانوي", "الاول ثانوي", "حادي عشر", "الحادي عشر", "الصف الحادي عشر", "صف اول ثانوي", "11"] },
  { grade: 10, keywords: ["العاشر", "عاشر", "الصف العاشر", "صف عاشر", "10"] },
  { grade: 9, keywords: ["التاسع", "تاسع", "الصف التاسع", "صف تاسع", "9"] },
  { grade: 8, keywords: ["الثامن", "ثامن", "الصف الثامن", "صف ثامن", "8"] },
  { grade: 7, keywords: ["السابع", "سابع", "الصف السابع", "صف سابع", "7"] },
  { grade: 6, keywords: ["السادس", "سادس", "الصف السادس", "صف سادس", "6"] },
  { grade: 5, keywords: ["الخامس", "خامس", "الصف الخامس", "صف خامس", "5"] },
  { grade: 4, keywords: ["الرابع", "رابع", "الصف الرابع", "صف رابع", "4"] },
  { grade: 3, keywords: ["الثالث", "ثالث", "الصف الثالث", "صف ثالث", "3"] },
  { grade: 2, keywords: ["الثاني", "ثاني", "الصف الثاني", "صف ثاني", "2"] },
  { grade: 1, keywords: ["الاول", "اول", "الصف الاول", "صف اول", "1"] },
  { grade: 0, keywords: ["روضة", "رياض الاطفال", "الروضة", "صف روضة", "kg2", "kg 2", "kg", "kg1", "0"] },
];

export const normalizeClassName = (className: string): string => {
  return className
    .toLowerCase()
    .replace(/[\u0660-\u0669]/g, (digit) => ARABIC_DIGIT_MAP[digit] ?? digit)
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[^a-z0-9\u0600-\u06FF\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

export const extractGradeLevel = (className?: string): number | null => {
  if (!className) return null;
  // «الأول الثانوي» و«أول ثانوي» صف واحد
  const normalized = normalizeClassName(className).replace(/الثانوي/g, "ثانوي");
  if (!normalized) return null;

  // البحث عن الكلمات المفتاحية من الأطول للأقصر لتجنب التطابقات الجزئية
  // مثلاً: "ثاني ثانوي" يجب مطابقته قبل "ثاني" فقط
  for (const { grade, keywords } of GRADE_KEYWORDS) {
    // ترتيب الكلمات المفتاحية حسب الطول (الأطول أولاً)
    const sortedKeywords = keywords.slice().sort((a, b) => b.length - a.length);

    for (const keyword of sortedKeywords) {
      if (normalized.includes(keyword)) {
        return grade;
      }
    }
  }

  // إذا لم نجد تطابق، نحاول استخراج الرقم
  const digitMatch = normalized.match(/\b(1[0-2]|[0-9])\b/);
  if (digitMatch) {
    const parsed = Number.parseInt(digitMatch[1], 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
};

const LOWER_LEVEL_KEYWORDS = [
  "روضه",
  "روضة",
  "رياضالاطفال",
  "رياضالاطفال",
  "kg",
  "كيجي",
  "تمهيدي",
];

const LOWER_ELEMENTARY_KEYWORDS = [
  "الاول",
  "اول",
  "الثاني",
  "ثاني",
  "الثالث",
  "ثالث",
];

export const isLowerLevelClassName = (className?: string): boolean => {
  if (!className) return false;
  const normalized = normalizeClassName(className).replace(/\s+/g, '');
  if (!normalized) return false;

  if (LOWER_LEVEL_KEYWORDS.some((keyword) => normalized.includes(keyword))) {
    return true;
  }

  if (
    LOWER_ELEMENTARY_KEYWORDS.some(
      (keyword) => normalized.includes(keyword) && !normalized.includes('ثانوي'),
    )
  ) {
    return true;
  }

  const digitMatch = normalized.match(/\b(0|1|2|3)\b/);
  if (digitMatch && !normalized.includes('ثانوي')) {
    return true;
  }

  return false;
};
