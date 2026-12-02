import { Router } from "express";
import { z } from "zod";
import {
  getPublicCalendar,
  openPublicDoor,
} from "../services/calendarService.js";
import { assertShareSlug } from "../utils/validators.js";

export const publicRouter = Router();

const accessSchema = z.object({
  accessCode: z
    .string()
    .min(4)
    .max(32)
    .regex(/^[A-Za-z0-9]+$/, "Invalid access code format"),
});

function readAccessCode(req: {
  query: Record<string, unknown>;
  headers: Record<string, unknown>;
  body?: unknown;
}): string {
  const fromHeader =
    typeof req.headers["x-access-code"] === "string"
      ? req.headers["x-access-code"]
      : "";
  const fromQuery =
    typeof req.query.accessCode === "string" ? req.query.accessCode : "";
  const fromBody =
    req.body &&
    typeof req.body === "object" &&
    "accessCode" in req.body &&
    typeof (req.body as { accessCode?: unknown }).accessCode === "string"
      ? (req.body as { accessCode: string }).accessCode
      : "";
  return fromHeader || fromBody || fromQuery;
}

publicRouter.get("/:slug", async (req, res, next) => {
  try {
    const slug = assertShareSlug(req.params.slug);
    const body = accessSchema.parse({ accessCode: readAccessCode(req) });
    const calendar = await getPublicCalendar(slug, body.accessCode);
    res.setHeader("Cache-Control", "no-store");
    res.json({ calendar });
  } catch (error) {
    next(error);
  }
});

publicRouter.post("/:slug/doors/:dayIndex/open", async (req, res, next) => {
  try {
    const slug = assertShareSlug(req.params.slug);
    const dayIndex = Number(req.params.dayIndex);
    if (!Number.isInteger(dayIndex) || dayIndex < 1 || dayIndex > 31) {
      res.status(400).json({
        error: {
          code: "INVALID_DAY",
          message: "dayIndex must be an integer between 1 and 31",
        },
      });
      return;
    }
    const body = accessSchema.parse({ accessCode: readAccessCode(req) });
    const door = await openPublicDoor(slug, body.accessCode, dayIndex);
    res.setHeader("Cache-Control", "no-store");
    res.json({ door });
  } catch (error) {
    next(error);
  }
});
