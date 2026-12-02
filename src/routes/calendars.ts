import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import {
  createCalendar,
  getOwnedCalendar,
  listCalendarsForOwner,
  publishCalendar,
  updateCalendarMeta,
  updateDoor,
} from "../services/calendarService.js";
import { CONTENT_TYPES } from "../types/content.js";
import {
  assertObjectId,
  assertTimezone,
  httpUrlSchema,
} from "../utils/validators.js";

export const calendarsRouter = Router();

calendarsRouter.use(requireAuth);

const createSchema = z.object({
  themeSlug: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/),
  title: z.string().min(1).max(120),
  recipientName: z.string().min(1).max(80),
  timezone: z.string().min(1).max(64).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

const patchSchema = z
  .object({
    title: z.string().min(1).max(120).optional(),
    recipientName: z.string().min(1).max(80).optional(),
    themeSlug: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/).optional(),
    timezone: z.string().min(1).max(64).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

const doorSchema = z.object({
  contentType: z.enum(CONTENT_TYPES),
  payload: z.object({
    text: z.string().max(5000).optional(),
    imageUrl: httpUrlSchema.optional(),
    linkUrl: httpUrlSchema.optional(),
    linkTitle: z.string().max(120).optional(),
  }),
});

calendarsRouter.get("/", async (req, res, next) => {
  try {
    const calendars = await listCalendarsForOwner(req.auth!.userId);
    res.json({ calendars });
  } catch (error) {
    next(error);
  }
});

calendarsRouter.post("/", async (req, res, next) => {
  try {
    const body = createSchema.parse(req.body);
    if (body.timezone) {
      assertTimezone(body.timezone);
    }
    const calendar = await createCalendar({
      ownerId: req.auth!.userId,
      ...body,
    });
    res.status(201).json({ calendar });
  } catch (error) {
    next(error);
  }
});

calendarsRouter.get("/:id", async (req, res, next) => {
  try {
    const calendarId = assertObjectId(req.params.id);
    const calendar = await getOwnedCalendar(calendarId, req.auth!.userId);
    res.json({ calendar });
  } catch (error) {
    next(error);
  }
});

calendarsRouter.patch("/:id", async (req, res, next) => {
  try {
    const calendarId = assertObjectId(req.params.id);
    const body = patchSchema.parse(req.body);
    if (body.timezone) {
      assertTimezone(body.timezone);
    }
    const calendar = await updateCalendarMeta(
      calendarId,
      req.auth!.userId,
      body,
    );
    res.json({ calendar });
  } catch (error) {
    next(error);
  }
});

calendarsRouter.put("/:id/doors/:dayIndex", async (req, res, next) => {
  try {
    const calendarId = assertObjectId(req.params.id);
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
    const body = doorSchema.parse(req.body);
    const door = await updateDoor(
      calendarId,
      req.auth!.userId,
      dayIndex,
      body,
    );
    res.json({ door });
  } catch (error) {
    next(error);
  }
});

calendarsRouter.post("/:id/publish", async (req, res, next) => {
  try {
    const calendarId = assertObjectId(req.params.id);
    const result = await publishCalendar(calendarId, req.auth!.userId);
    res.json(result);
  } catch (error) {
    next(error);
  }
});
