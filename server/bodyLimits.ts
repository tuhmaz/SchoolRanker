import express, { type Express } from "express";

// سنة كاملة من الحضور لمدرسة من 700 طالب تقارب 12 ميجابايت.
export const applyBodyParsers = (app: Express) => {
  app.use("/api/auth", express.json({ limit: "20kb" }));
  app.use(express.json({ limit: "15mb" }));
};
