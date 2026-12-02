import { Router } from "express";
import { z } from "zod";
import {
  getPublicCalendar,
  openPublicDoor,
} from "../services/calendarService.js";

export const publicRouter = Router();

const accessSchema = z.object({
  accessCode: z.string().min(4).max(32),
});

publicRouter.get("/:slug", async (req, res, next) => {
  try {
    const accessCode =
      (typeof req.query.accessCode === "string" && req.query.accessCode) ||
      (typeof req.headers["x-access-code"] === "string" &&
        req.headers["x-access-code"]) ||
      "";
    const body = accessSchema.parse({ accessCode });
    const calendar = await getPublicCalendar(req.params.slug, body.accessCode);
    res.json({ calendar });
  } catch (error) {
    next(error);
  }
});

publicRouter.post("/:slug/doors/:dayIndex/open", async (req, res, next) => {
  try {
    const dayIndex = Number(req.params.dayIndex);
    if (!Number.isInteger(dayIndex) || dayIndex < 1) {
      res.status(400).json({
        error: {
          code: "INVALID_DAY",
          message: "dayIndex must be a positive integer",
        },
      });
      return;
    }
    const body = accessSchema.parse(req.body);
    const door = await openPublicDoor(
      req.params.slug,
      body.accessCode,
      dayIndex,
    );
    res.json({ door });
  } catch (error) {
    next(error);
  }
});
