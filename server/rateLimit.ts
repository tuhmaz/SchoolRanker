import type { RequestHandler } from "express";

/** حد لعدد الطلبات لكل عنوان IP ضمن نافذة زمنية. العداد في الذاكرة لكل عملية خادم. */
export const rateLimit = (max: number, windowMs: number, message: string): RequestHandler => {
  const hits = new Map<string, { count: number; resetAt: number }>();
  setInterval(() => {
    const now = Date.now();
    hits.forEach((entry, key) => { if (entry.resetAt <= now) hits.delete(key); });
  }, windowMs).unref();

  return (req, res, next) => {
    const key = req.ip ?? "unknown";
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      res.status(429).json({ message });
      return;
    }
    next();
  };
};
