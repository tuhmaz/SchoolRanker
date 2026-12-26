import express from "express";
import type { AddressInfo } from "node:net";
import ExcelJS from "exceljs";
import { registerRoutes } from "../server/routes";

export const STUDENT_PREFIX = "طالب تجريبي";

export async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  const { applyBodyParsers } = await import("../server/bodyLimits");
  applyBodyParsers(app);
  const server = await registerRoutes(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const client = (ip = "10.0.0.1") => {
    let cookie = "";
    return async (method: string, url: string, body?: unknown) => {
      const res = await fetch(base + url, {
        method,
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": ip,
          ...(cookie ? { cookie } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie) cookie = setCookie.split(";")[0];
      const buffer = Buffer.from(await res.arrayBuffer());
      const isJson = (res.headers.get("content-type") ?? "").includes("json");
      return { status: res.status, headers: res.headers, buffer, json: isJson ? JSON.parse(buffer.toString()) : null };
    };
  };
  return { base, client, close: () => server.close() };
}

export function makeSchool(className: string, divisions: number, subjects: number, perDivision: number) {
  const divs = Array.from({ length: divisions }, (_, d) => ({
    id: `d${d}`,
    division: String(d + 1),
    subjects: Array.from({ length: subjects }, (_, s) => ({ id: `s${d}-${s}`, name: `مادة ${s + 1}` })),
  }));
  return {
    school: "مدرسة تجريبية",
    classes: [{ className, divisions: divs }],
    students: divs.flatMap((div) =>
      Array.from({ length: perDivision }, (_, k) => ({
        id: `${div.id}-${k}`,
        name: `${STUDENT_PREFIX} ${div.division}-${k + 1}`,
        class: className,
        division: div.division,
      })),
    ),
  };
}

export async function load(source: string | Buffer) {
  const wb = new ExcelJS.Workbook();
  if (typeof source === "string") await wb.xlsx.readFile(source);
  else await wb.xlsx.load(source as any);
  return wb;
}

export function countNames(wb: ExcelJS.Workbook, prefix = STUDENT_PREFIX) {
  let count = 0;
  wb.eachSheet((ws) =>
    ws.eachRow((row) =>
      row.eachCell((cell) => {
        if (!cell.isMerged || cell.master === cell) {
          if (typeof cell.value === "string" && cell.value.startsWith(prefix)) count++;
        }
      }),
    ),
  );
  return count;
}
