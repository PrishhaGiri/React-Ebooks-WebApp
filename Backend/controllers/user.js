import User from "../models/user.js";
import jwt from "jsonwebtoken";
import { hashPassword, verifyPassword, DUMMY_HASH, validPasswordHash } from "../utils/password.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validEmail = value => typeof value === "string" && value.length <= 254 && emailPattern.test(value);
const publicUser = user => ({ _id: user._id, name: user.name, email: user.email });
const validPasswordInput = value => typeof value === "string" && value.length > 0 && Buffer.byteLength(value, "utf8") <= 4096;
const invalidCredentials = res => res.status(401).json({ message: "Invalid Credentials" });

export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
        !validEmail(email) || !validPasswordInput(password) || password.length < 8 || password.length > 256) {
      return res.status(400).json({
        message: "Enter a valid name and email, and a password between 8 and 256 characters.",
      });
    }
    const existingUser = await User.exists({ email });
    if (existingUser) return res.status(409).json({ message: "Unable to register this account. Try signing in." });
    const passwordHash = await hashPassword(password);
    const user = await User.create({ name: name.trim(), email, passwordHash });
    return res.status(201).json({ message: "User signup successful", user: publicUser(user) });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: "Unable to register this account. Try signing in." });
    console.error("Signup failed:", error?.name);
    return res.status(500).json({ message: "Unable to create account. Try again later." });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (!validEmail(email) || !validPasswordInput(password)) return invalidCredentials(res);

    const user = await User.findOne({ email }).select("name email +passwordHash");
    const stored = user && validPasswordHash(user.passwordHash);
    const matched = await verifyPassword(password, stored ? user.passwordHash : DUMMY_HASH);
    if (!stored || !matched) return invalidCredentials(res);

    const token = jwt.sign({ userId: String(user._id) }, process.env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: "2h",
      issuer: "knowledge-for-all",
      audience: "knowledge-for-all-web",
    });
    return res.status(200).json({ success: true, message: "Login successful", token });
  } catch (error) {
    console.error("Login failed:", error?.name);
    return res.status(500).json({ message: "Unable to sign in. Try again later." });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("name email").lean();
    if (!user) return res.status(401).json({ message: "Account not found. Please sign in again." });
    return res.status(200).json({ user: publicUser(user) });
  } catch (error) {
    console.error("Profile lookup failed:", error?.name);
    return res.status(500).json({ message: "Unable to load account." });
  }
};
