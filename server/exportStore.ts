import fs from "fs";
import path from "path";
import type { Response } from "express";

export const EXPORT_TTL_MS = 30 * 60 * 1000;
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const files = new Map<string, string>();

export const registerExport = (id: string, exportPath: string) => {
  files.set(id, exportPath);
};

export const isExportAvailable = (id: string) => {
  const exportPath = files.get(id);
  return Boolean(exportPath && fs.existsSync(exportPath));
};

export const pendingExportCount = () => files.size;

export const sendExport = (res: Response, id: string) => {
  const exportPath = files.get(id);
  if (!exportPath || !isExportAvailable(id)) {
    files.delete(id);
    res.status(404).json({ message: "انتهت صلاحية الملف. أنشئه من جديد." });
    return;
  }
  res.type(XLSX_MIME);
  res.download(exportPath, path.basename(exportPath), (err) => {
    // عند انقطاع التنزيل يبقى الملف متاحًا لمحاولة ثانية، ثم يحذفه التنظيف الدوري.
    if (err) return;
    files.delete(id);
    fs.promises.unlink(exportPath).catch(() => {});
  });
};

/** يحذف ملفات Excel الأقدم من المدة المحددة، ومنها ما بقي من تشغيل سابق للخادم. */
export const purgeExpiredExports = async (dir: string, ttlMs = EXPORT_TTL_MS) => {
  const names = await fs.promises.readdir(dir).catch(() => [] as string[]);
  const cutoff = Date.now() - ttlMs;
  await Promise.all(
    names
      .filter((name) => name.endsWith(".xlsx"))
      .map(async (name) => {
        const file = path.join(dir, name);
        const stat = await fs.promises.stat(file).catch(() => null);
        if (stat && stat.mtimeMs < cutoff) await fs.promises.unlink(file).catch(() => {});
      }),
  );
  Array.from(files.keys()).forEach((id) => { if (!isExportAvailable(id)) files.delete(id); });
};

export const startExportCleanup = (dir: string) => {
  void purgeExpiredExports(dir);
  setInterval(() => void purgeExpiredExports(dir), 5 * 60 * 1000).unref();
};
