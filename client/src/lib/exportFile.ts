export type ExportPart = { id: string; filename: string };
export type ExportResult = ExportPart & { parts?: ExportPart[]; warnings?: string[] };

const readError = async (res: Response, fallback: string) => {
  const body = await res.json().catch(() => null);
  return typeof body?.message === "string" && body.message ? body.message : fallback;
};

export async function requestExport(kind: string, body: string): Promise<ExportResult> {
  const res = await fetch(`/api/export/${kind}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
  if (!res.ok) throw new Error(await readError(res, "تعذر إنشاء الملف"));
  const data = await res.json();
  if (!data?.id) throw new Error("الاستجابة غير صالحة");
  return data;
}

/** ينزّل الملف، أو كل أجزائه إذا قُسّم الدفتر إلى أكثر من ملف. */
export async function downloadExport(kind: string, result: ExportResult) {
  for (const part of result.parts ?? [result]) {
    const res = await fetch(`/api/export/${kind}?id=${encodeURIComponent(part.id)}`);
    if (!res.ok) throw new Error(await readError(res, "فشل تحميل الملف"));
    const url = URL.createObjectURL(await res.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = part.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // مهلة قصيرة: بعض المتصفحات تتجاهل التنزيل الثاني إذا تلا الأول مباشرة.
    await new Promise((resolve) => setTimeout(resolve, 400));
    URL.revokeObjectURL(url);
  }
}

export const describeExport = (result: ExportResult) =>
  (result.parts?.length ?? 1) > 1
    ? `الدفتر أكبر من سعة القالب، فقُسّم إلى ${result.parts!.length} ملفات`
    : `تم تجهيز الملف: ${result.filename}`;
