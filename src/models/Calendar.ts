import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { CALENDAR_STATUSES, CONTENT_TYPES } from "../types/content.js";

const doorSchema = new Schema(
  {
    dayIndex: { type: Number, required: true, min: 1, max: 31 },
    unlockDate: { type: String, required: true },
    contentType: {
      type: String,
      enum: CONTENT_TYPES,
      required: true,
      default: "text",
    },
    payload: {
      text: { type: String, default: "" },
      imageUrl: { type: String, default: "" },
      linkUrl: { type: String, default: "" },
      linkTitle: { type: String, default: "" },
    },
    isOpened: { type: Boolean, default: false },
    openedAt: { type: Date },
  },
  { _id: false },
);

const calendarSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    themeSlug: { type: String, required: true, lowercase: true },
    title: { type: String, required: true, trim: true },
    recipientName: { type: String, required: true, trim: true },
    timezone: { type: String, required: true, default: "America/Mexico_City" },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    status: {
      type: String,
      enum: CALENDAR_STATUSES,
      default: "draft",
      index: true,
    },
    shareSlug: { type: String, unique: true, sparse: true, index: true },
    accessCodeHash: { type: String },
    doors: { type: [doorSchema], default: [] },
  },
  { timestamps: true },
);

export type CalendarDocument = InferSchemaType<typeof calendarSchema> & {
  _id: Types.ObjectId;
};

export const Calendar = model("Calendar", calendarSchema);
