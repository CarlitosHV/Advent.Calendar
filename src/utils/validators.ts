import { Types } from "mongoose";
import { DateTime } from "luxon";
import { z } from "zod";
import { AppError } from "./errors.js";

const SAFE_URL_RE = /^https?:\/\//i;

export const passwordSchema = z
  .string()
  .min(10)
  .max(128)
  .regex(/[A-Za-z]/, "Password must include a letter")
  .regex(/[0-9]/, "Password must include a number");

export const httpUrlSchema = z
  .string()
  .max(2048)
  .refine(
    (value) => value === "" || (SAFE_URL_RE.test(value) && z.url().safeParse(value).success),
    { message: "URL must use http or https" },
  );

export function assertObjectId(value: string, field = "id"): string {
  if (!Types.ObjectId.isValid(value)) {
    throw new AppError(400, `${field} is invalid`, "INVALID_ID");
  }
  return value;
}

export function assertTimezone(timezone: string): string {
  const probe = DateTime.now().setZone(timezone);
  if (!probe.isValid) {
    throw new AppError(400, "Invalid timezone", "INVALID_TIMEZONE");
  }
  return timezone;
}

export function assertShareSlug(slug: string): string {
  if (!/^[a-z0-9]{8,32}$/.test(slug)) {
    throw new AppError(400, "Invalid share slug", "INVALID_SLUG");
  }
  return slug;
}
