import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";
import User from "./models/user.js";
import userRoutes from "./routes/user.js";
import bookRoutes from "./routes/book.js";
import collectionRoutes from "./routes/collection.js";
import SavedBook from "./models/savedBook.js";
import ReadingProgress from "./models/readingProgress.js";
import readingRoutes from "./routes/reading.js";

import DemoOrder from "./models/demoOrder.js";
import orderRoutes from "./routes/order.js";

import SponsoredRequest from "./models/sponsoredRequest.js";
import sponsoredRoutes from "./routes/sponsored.js";

import AccountPreference from "./models/accountPreference.js";
import NotificationRead from "./models/notificationRead.js";
import settingsRoutes from "./routes/settings.js";
import notificationRoutes from "./routes/notifications.js";

import AdminGrant from "./models/adminGrant.js";
import adminRoutes from "./routes/admin.js";

dotenv.config();
const app = express();
const port = process.env.PORT || 4001;
const origins = (process.env.CLIENT_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",").map(origin => origin.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(cors({ origin: origins }));
app.use(express.json({ limit: "16kb" }));
app.use("/user", userRoutes);
app.use("/books", bookRoutes);
app.use("/collections", collectionRoutes);
app.use("/reading", readingRoutes);
app.use("/orders", orderRoutes);
app.use("/sponsored", sponsoredRoutes);
app.use("/settings", settingsRoutes);
app.use("/notifications", notificationRoutes);
app.use("/admin", adminRoutes);
app.get("/health", (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable" });
});
app.use((_req, res) => res.status(404).json({ message: "Route not found" }));
app.use((err, _req, res, _next) => {
  if (err?.type === "entity.too.large") return res.status(413).json({ message: "Request too large" });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON" });
  console.error("Request failed:", err?.name);
  return res.status(500).json({ message: "Unexpected server error" });
});

try {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing.");
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32) {
    console.error("Set JWT_SECRET to a strong random secret (at least 32 bytes).");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");
  // Wait for the existing unique email index to be ready.
  await User.init();
  await SavedBook.init();
  await ReadingProgress.init();
  await DemoOrder.init();
  await SponsoredRequest.init();
  await AccountPreference.init();
  await NotificationRead.init();
  await AdminGrant.init();
  const legacyCount = await User.collection.countDocuments({ password: { $exists: true } });
  if (legacyCount) {
    console.error("Legacy plaintext password records remain. Stop and run the migration before starting the server.");
    await mongoose.disconnect();
    process.exit(1);
  }
  app.listen(port, () => console.log(`Server is running on port ${port}`));
} catch (error) {
  console.error("Backend startup failed:", error?.name, "Check MongoDB access, configuration and indexes.");
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
}
