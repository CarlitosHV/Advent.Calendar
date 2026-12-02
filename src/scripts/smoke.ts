import { MongoMemoryServer } from "mongodb-memory-server";
import request from "./smokeRequest.js";

async function run() {
  process.env.JWT_SECRET = "smoke-test-secret-key-32chars-min";
  process.env.JWT_EXPIRES_IN = "1d";
  process.env.CORS_ORIGIN = "http://localhost:5173";
  process.env.NODE_ENV = "test";
  process.env.PORT = "4000";
  process.env.TRUST_PROXY = "false";

  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri();

  const { connectDb, disconnectDb } = await import("../db/connect.js");
  const { createApp } = await import("../app.js");
  const { seedThemes } = await import("../services/themeService.js");

  await connectDb();
  await seedThemes();
  const app = createApp();

  const register = await request(app).post("/api/auth/register", {
    email: "creador@example.com",
    password: "password1234",
    name: "Carlitos",
  });
  assert(register.status === 201, `register failed: ${register.status}`);
  const token = register.body.token as string;

  const themes = await request(app).get("/api/themes");
  assert(themes.status === 200, "themes failed");
  assert(themes.body.themes.length >= 4, "expected seeded themes");

  const created = await request(app).post(
    "/api/calendars",
    {
      themeSlug: "friendship",
      title: "Para Ana",
      recipientName: "Ana",
      startDate: "2026-12-01",
      endDate: "2026-12-03",
    },
    token,
  );
  assert(created.status === 201, `create calendar failed: ${created.status}`);
  const calendarId = created.body.calendar._id as string;

  const door = await request(app).put(
    `/api/calendars/${calendarId}/doors/1`,
    {
      contentType: "text",
      payload: { text: "Hola Ana, día 1" },
    },
    token,
  );
  assert(door.status === 200, `update door failed: ${door.status}`);

  const published = await request(app).post(
    `/api/calendars/${calendarId}/publish`,
    {},
    token,
  );
  assert(published.status === 200, `publish failed: ${published.status}`);
  const slug = published.body.calendar.shareSlug as string;
  const accessCode = published.body.accessCode as string;
  assert(Boolean(slug && accessCode), "missing share credentials");

  const publicView = await request(app).get(
    `/api/public/${slug}?accessCode=${accessCode}`,
  );
  assert(publicView.status === 200, `public view failed: ${publicView.status}`);

  const lockedFuture = publicView.body.calendar.doors.find(
    (d: { state: string; dayIndex: number }) => d.dayIndex === 3,
  );
  assert(
    !lockedFuture || lockedFuture.state === "locked" || lockedFuture.state === "available",
    "unexpected day 3 state",
  );

  const opened = await request(app).post(`/api/public/${slug}/doors/1/open`, {
    accessCode,
  });
  assert(opened.status === 200, `open door failed: ${opened.status} ${JSON.stringify(opened.body)}`);
  assert(opened.body.door.payload.text === "Hola Ana, día 1", "opened payload missing");

  const spoilerCheck = await request(app).get(
    `/api/public/${slug}?accessCode=${accessCode}`,
  );
  const day3 = spoilerCheck.body.calendar.doors.find(
    (d: { dayIndex: number }) => d.dayIndex === 3,
  );
  assert(!day3?.payload, "locked door leaked payload");

  console.log("Smoke test passed");
  await disconnectDb();
  await mongo.stop();
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
