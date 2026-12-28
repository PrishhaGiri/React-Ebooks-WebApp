import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/user.js";
import { migratePasswords } from "../utils/migratePasswords.js";

dotenv.config();
const args = process.argv.slice(2);
if (args.some(arg => arg !== "--apply")) {
  console.error("Usage: node scripts/migrate-passwords.js [--apply]");
  process.exit(1);
}
const apply = args.includes("--apply");
try {
  if (!process.env.MONGO_URI) throw new Error("Missing MongoDB configuration.");
  await mongoose.connect(process.env.MONGO_URI, { autoIndex: false, autoCreate: false });
  console.log(apply ? "Password migration (apply mode)." : "Password migration preview (no database changes).");
  const collection = mongoose.connection.db.collection(User.collection.name);
  const result = await migratePasswords(collection, { apply });
  console.log("Legacy records found:", result.pending);
  console.log("Records migrated:", result.migrated);
  console.log("Records needing manual review:", result.skipped + result.conflicts);
  if (apply) {
    const remaining = await collection.countDocuments({ password: { $exists: true } });
    console.log("Plaintext password fields remaining:", remaining);
    if (remaining !== 0) {
      console.error("Migration incomplete. Do not start the server; ask for help without sending credentials.");
      process.exitCode = 1;
    } else console.log("Migration complete. Existing valid account passwords are unchanged for sign-in.");
  } else if (result.skipped) {
    console.error("Some records cannot be migrated safely. Ask for help before applying.");
    process.exitCode = 1;
  } else console.log("Preview complete. Re-run with --apply to migrate.");
} catch (error) {
  console.error("Migration failed:", error?.name, "Check database access. No credentials were printed.");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect().catch(() => {});
}
