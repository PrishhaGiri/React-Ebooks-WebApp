import express from "express";
import { rateLimit } from "express-rate-limit";
import { login, signup, getMe } from "../controllers/user.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

// Basic single-process IP throttling for a local portfolio demo.
// A deployed service needs a shared store, verified proxy configuration,
// account-based throttling and further abuse protection.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: "Too many sign-in attempts. Please try again later." },
});
const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many signup attempts. Please try again later." },
});

router.post("/signup", signupLimiter, signup);
router.post("/login", loginLimiter, login);
router.get("/me", authMiddleware, getMe);

export default router;
