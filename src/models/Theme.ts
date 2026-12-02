import { Schema, model, type InferSchemaType, type Types } from "mongoose";

const themeSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    tokens: {
      background: { type: String, required: true },
      foreground: { type: String, required: true },
      accent: { type: String, required: true },
      doorClosed: { type: String, required: true },
      doorOpen: { type: String, required: true },
      fontDisplay: { type: String, required: true },
      fontBody: { type: String, required: true },
    },
    defaultCopy: {
      greeting: { type: String, required: true },
      openCta: { type: String, required: true },
      lockedHint: { type: String, required: true },
    },
    suggestedContent: { type: [String], default: [] },
  },
  { timestamps: true },
);

export type ThemeDocument = InferSchemaType<typeof themeSchema> & {
  _id: Types.ObjectId;
};

export const Theme = model("Theme", themeSchema);
