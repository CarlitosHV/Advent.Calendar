import type { Types } from "mongoose";
import { Calendar } from "../models/Calendar.js";
import type { ContentType, DoorPayload } from "../types/content.js";
import {
  createAccessCode,
  createShareSlug,
  hashAccessCode,
  verifyAccessCode,
} from "../utils/accessCode.js";
import {
  assertDateString,
  canUnlockDoor,
  defaultAdventRange,
  eachDateInclusive,
  todayInTimezone,
} from "../utils/dates.js";
import { AppError } from "../utils/errors.js";
import { assertTimezone } from "../utils/validators.js";
import { assertThemeExists } from "./themeService.js";

type CreateInput = {
  ownerId: Types.ObjectId | string;
  themeSlug: string;
  title: string;
  recipientName: string;
  timezone?: string;
  startDate?: string;
  endDate?: string;
};

type UpdateDoorInput = {
  contentType: ContentType;
  payload: DoorPayload;
};

function buildDoors(startDate: string, endDate: string) {
  return eachDateInclusive(startDate, endDate).map((unlockDate, index) => ({
    dayIndex: index + 1,
    unlockDate,
    contentType: "text" as const,
    payload: {
      text: "",
      imageUrl: "",
      linkUrl: "",
      linkTitle: "",
    },
    isOpened: false,
  }));
}

export async function createCalendar(input: CreateInput) {
  await assertThemeExists(input.themeSlug);
  const range = defaultAdventRange();
  const startDate = assertDateString(input.startDate ?? range.startDate, "startDate");
  const endDate = assertDateString(input.endDate ?? range.endDate, "endDate");
  const doors = buildDoors(startDate, endDate);
  const timezone = assertTimezone(input.timezone ?? "America/Mexico_City");

  return Calendar.create({
    ownerId: input.ownerId,
    themeSlug: input.themeSlug,
    title: input.title,
    recipientName: input.recipientName,
    timezone,
    startDate,
    endDate,
    status: "draft",
    doors,
  });
}

export async function listCalendarsForOwner(ownerId: string) {
  return Calendar.find({ ownerId })
    .select("-accessCodeHash")
    .sort({ updatedAt: -1 })
    .lean();
}

export async function getOwnedCalendar(calendarId: string, ownerId: string) {
  const calendar = await Calendar.findOne({ _id: calendarId, ownerId }).lean();
  if (!calendar) {
    throw new AppError(404, "Calendar not found", "NOT_FOUND");
  }
  const { accessCodeHash: _hash, ...safe } = calendar;
  return safe;
}

export async function updateCalendarMeta(
  calendarId: string,
  ownerId: string,
  patch: Partial<{
    title: string;
    recipientName: string;
    themeSlug: string;
    timezone: string;
  }>,
) {
  if (patch.themeSlug) {
    await assertThemeExists(patch.themeSlug);
  }
  if (patch.timezone) {
    assertTimezone(patch.timezone);
  }
  const calendar = await Calendar.findOneAndUpdate(
    { _id: calendarId, ownerId },
    { $set: patch },
    { new: true },
  ).lean();
  if (!calendar) {
    throw new AppError(404, "Calendar not found", "NOT_FOUND");
  }
  const { accessCodeHash: _hash, ...safe } = calendar;
  return safe;
}

export async function updateDoor(
  calendarId: string,
  ownerId: string,
  dayIndex: number,
  input: UpdateDoorInput,
) {
  const calendar = await Calendar.findOne({ _id: calendarId, ownerId });
  if (!calendar) {
    throw new AppError(404, "Calendar not found", "NOT_FOUND");
  }
  const door = calendar.doors.find((item) => item.dayIndex === dayIndex);
  if (!door) {
    throw new AppError(404, "Door not found", "DOOR_NOT_FOUND");
  }
  if (door.isOpened && calendar.status === "published") {
    throw new AppError(
      409,
      "Opened doors cannot be edited after publish",
      "DOOR_LOCKED",
    );
  }
  door.contentType = input.contentType;
  door.payload = {
    text: input.payload.text ?? "",
    imageUrl: input.payload.imageUrl ?? "",
    linkUrl: input.payload.linkUrl ?? "",
    linkTitle: input.payload.linkTitle ?? "",
  };
  await calendar.save();
  return {
    dayIndex: door.dayIndex,
    unlockDate: door.unlockDate,
    contentType: door.contentType,
    payload: door.payload,
    isOpened: door.isOpened,
    openedAt: door.openedAt,
  };
}

export async function publishCalendar(calendarId: string, ownerId: string) {
  const calendar = await Calendar.findOne({ _id: calendarId, ownerId });
  if (!calendar) {
    throw new AppError(404, "Calendar not found", "NOT_FOUND");
  }
  if (calendar.status === "published" && calendar.shareSlug) {
    return {
      calendar: sanitizeOwnerCalendar(calendar.toObject()),
      accessCode: null as string | null,
      reused: true,
    };
  }

  const emptyDoors = calendar.doors.filter((door) => {
    const payload = door.payload;
    if (door.contentType === "text") return !payload?.text?.trim();
    if (door.contentType === "image") return !payload?.imageUrl?.trim();
    if (door.contentType === "link") return !payload?.linkUrl?.trim();
    return true;
  });
  if (emptyDoors.length === calendar.doors.length) {
    throw new AppError(
      400,
      "Add content to at least one door before publishing",
      "EMPTY_CALENDAR",
    );
  }

  const accessCode = createAccessCode();
  calendar.status = "published";
  calendar.shareSlug = calendar.shareSlug ?? createShareSlug();
  calendar.accessCodeHash = await hashAccessCode(accessCode);
  await calendar.save();

  return {
    calendar: sanitizeOwnerCalendar(calendar.toObject()),
    accessCode,
    reused: false,
  };
}

function sanitizeOwnerCalendar(calendar: Record<string, unknown>) {
  const { accessCodeHash: _hash, ...safe } = calendar;
  return safe;
}

export async function getPublicCalendar(shareSlug: string, accessCode: string) {
  const calendar = await Calendar.findOne({
    shareSlug,
    status: "published",
  });
  if (!calendar || !calendar.accessCodeHash) {
    throw new AppError(404, "Calendar not found", "NOT_FOUND");
  }
  const ok = await verifyAccessCode(accessCode, calendar.accessCodeHash);
  if (!ok) {
    throw new AppError(403, "Invalid access code", "FORBIDDEN");
  }

  const today = todayInTimezone(calendar.timezone);
  const doors = calendar.doors.map((door) => {
    const unlocked = canUnlockDoor(door.unlockDate, calendar.timezone, today);
    if (door.isOpened) {
      return {
        dayIndex: door.dayIndex,
        unlockDate: door.unlockDate,
        state: "opened" as const,
        contentType: door.contentType,
        payload: door.payload,
        openedAt: door.openedAt,
      };
    }
    if (unlocked) {
      return {
        dayIndex: door.dayIndex,
        unlockDate: door.unlockDate,
        state: "available" as const,
      };
    }
    return {
      dayIndex: door.dayIndex,
      unlockDate: door.unlockDate,
      state: "locked" as const,
    };
  });

  return {
    title: calendar.title,
    recipientName: calendar.recipientName,
    themeSlug: calendar.themeSlug,
    timezone: calendar.timezone,
    startDate: calendar.startDate,
    endDate: calendar.endDate,
    today,
    doors,
  };
}

export async function openPublicDoor(
  shareSlug: string,
  accessCode: string,
  dayIndex: number,
) {
  const calendar = await Calendar.findOne({
    shareSlug,
    status: "published",
  });
  if (!calendar || !calendar.accessCodeHash) {
    throw new AppError(404, "Calendar not found", "NOT_FOUND");
  }
  const ok = await verifyAccessCode(accessCode, calendar.accessCodeHash);
  if (!ok) {
    throw new AppError(403, "Invalid access code", "FORBIDDEN");
  }

  const door = calendar.doors.find((item) => item.dayIndex === dayIndex);
  if (!door) {
    throw new AppError(404, "Door not found", "DOOR_NOT_FOUND");
  }

  const today = todayInTimezone(calendar.timezone);
  if (!canUnlockDoor(door.unlockDate, calendar.timezone, today)) {
    throw new AppError(403, "This door is still locked", "STILL_LOCKED");
  }

  if (!door.isOpened) {
    door.isOpened = true;
    door.openedAt = new Date();
    await calendar.save();
  }

  return {
    dayIndex: door.dayIndex,
    unlockDate: door.unlockDate,
    contentType: door.contentType,
    payload: door.payload,
    openedAt: door.openedAt,
  };
}
