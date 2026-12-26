// الإعلانات في صفحات المحتوى فقط. أي صفحة جديدة تبقى بلا إعلانات حتى تُضاف هنا.
const CONTENT_PAGES = new Set(["/", "/about", "/privacy", "/instructions", "/tutorials", "/templates"]);

export const AD_SCRIPT_ID = "adsense-sdk";

export const adsAllowedOn = (path: string) => CONTENT_PAGES.has(path);
