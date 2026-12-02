import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import {
  authRateLimit,
  globalRateLimit,
  publicAccessRateLimit,
} from "./middleware/rateLimit.js";
import { authRouter } from "./routes/auth.js";
import { calendarsRouter } from "./routes/calendars.js";
import { publicRouter } from "./routes/public.js";
import { themesRouter } from "./routes/themes.js";

function redactAccessCode(url: string): string {
  return url.replace(/([?&]accessCode=)[^&]*/gi, "$1[REDACTED]");
}

export function createApp() {
  const app = express();

  if (env.TRUST_PROXY) {
    app.set("trust proxy", 1);
  }

  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((value) => value.trim()),
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Access-Code"],
    }),
  );
  app.use(express.json({ limit: "200kb" }));
  app.use(globalRateLimit);

  morgan.token("safe-url", (req) => {
    const expressReq = req as express.Request;
    return redactAccessCode(expressReq.originalUrl || expressReq.url || "");
  });
  app.use(
    morgan(
      env.NODE_ENV === "production"
        ? ':remote-addr - :remote-user [:date[clf]] ":method :safe-url HTTP/:http-version" :status :res[content-length]'
        : ":method :safe-url :status :response-time ms",
      {
        skip: () => env.NODE_ENV === "test",
      },
    ),
  );

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "advent-calendar-api" });
  });

  app.use("/api/auth", authRateLimit, authRouter);
  app.use("/api/themes", themesRouter);
  app.use("/api/calendars", calendarsRouter);
  app.use("/api/public", publicAccessRateLimit, publicRouter);

  app.use(errorHandler);
  return app;
}
