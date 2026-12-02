import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authRouter } from "./routes/auth.js";
import { calendarsRouter } from "./routes/calendars.js";
import { publicRouter } from "./routes/public.js";
import { themesRouter } from "./routes/themes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((value) => value.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "advent-calendar-api" });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/themes", themesRouter);
  app.use("/api/calendars", calendarsRouter);
  app.use("/api/public", publicRouter);

  app.use(errorHandler);
  return app;
}
