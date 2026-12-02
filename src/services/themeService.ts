import { Theme } from "../models/Theme.js";
import { THEME_SEED } from "../seeds/themes.js";
import { AppError } from "../utils/errors.js";

export async function seedThemes(): Promise<void> {
  for (const theme of THEME_SEED) {
    await Theme.updateOne({ slug: theme.slug }, { $set: theme }, { upsert: true });
  }
}

export async function listThemes() {
  return Theme.find().sort({ name: 1 }).lean();
}

export async function assertThemeExists(slug: string): Promise<void> {
  const theme = await Theme.findOne({ slug }).lean();
  if (!theme) {
    throw new AppError(400, `Unknown theme: ${slug}`, "UNKNOWN_THEME");
  }
}
