export const CONTENT_TYPES = ["text", "image", "link"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CALENDAR_STATUSES = ["draft", "published", "archived"] as const;
export type CalendarStatus = (typeof CALENDAR_STATUSES)[number];

export type DoorPayload = {
  text?: string;
  imageUrl?: string;
  linkUrl?: string;
  linkTitle?: string;
};
