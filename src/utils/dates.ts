import { DateTime } from "luxon";
import { AppError } from "./errors.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function assertDateString(value: string, field: string): string {
  if (!DATE_RE.test(value)) {
    throw new AppError(400, `${field} must be YYYY-MM-DD`, "INVALID_DATE");
  }
  const parsed = DateTime.fromISO(value, { zone: "utc" });
  if (!parsed.isValid) {
    throw new AppError(400, `${field} is not a valid date`, "INVALID_DATE");
  }
  return value;
}

export function eachDateInclusive(startDate: string, endDate: string): string[] {
  const start = DateTime.fromISO(startDate, { zone: "utc" }).startOf("day");
  const end = DateTime.fromISO(endDate, { zone: "utc" }).startOf("day");
  if (end < start) {
    throw new AppError(400, "endDate must be on or after startDate", "INVALID_RANGE");
  }
  const days = end.diff(start, "days").days;
  if (days > 30) {
    throw new AppError(400, "Calendar range cannot exceed 31 days", "RANGE_TOO_LONG");
  }
  const result: string[] = [];
  for (let i = 0; i <= days; i += 1) {
    result.push(start.plus({ days: i }).toISODate()!);
  }
  return result;
}

export function todayInTimezone(timezone: string): string {
  const now = DateTime.now().setZone(timezone);
  if (!now.isValid) {
    throw new AppError(400, "Invalid timezone", "INVALID_TIMEZONE");
  }
  return now.toISODate()!;
}

export function canUnlockDoor(
  unlockDate: string,
  timezone: string,
  today = todayInTimezone(timezone),
): boolean {
  return today >= unlockDate;
}

export function defaultAdventRange(year = DateTime.now().year): {
  startDate: string;
  endDate: string;
} {
  return {
    startDate: `${year}-12-01`,
    endDate: `${year}-12-24`,
  };
}
