import { connectDb, disconnectDb } from "../db/connect.js";
import { seedThemes } from "../services/themeService.js";

async function main() {
  await connectDb();
  await seedThemes();
  console.log("Themes seeded");
  await disconnectDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
