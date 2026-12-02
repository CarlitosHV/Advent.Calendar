import { Router } from "express";
import { listThemes } from "../services/themeService.js";

export const themesRouter = Router();

themesRouter.get("/", async (_req, res, next) => {
  try {
    const themes = await listThemes();
    res.json({ themes });
  } catch (error) {
    next(error);
  }
});
