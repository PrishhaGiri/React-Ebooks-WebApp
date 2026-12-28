import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
// OWASP scrypt configuration for a memory-constrained single-server demo.
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const keyLength = 32;
const prefix = "scrypt-v1";
const hashPattern = /^scrypt-v1\$[0-9a-f]{32}\$[0-9a-f]{64}$/;
export function validPasswordHash(value) {
  return typeof value === "string" && hashPattern.test(value);
}
export async function hashPassword(password) {
  if (typeof password !== "string") throw new TypeError("Expected a password string.");
  const salt = randomBytes(16);
  const key = await derive(password, salt, keyLength, options);
  return `${prefix}$${salt.toString("hex")}$${key.toString("hex")}`;
}
export async function verifyPassword(password, stored) {
  if (typeof password !== "string" || !validPasswordHash(stored)) return false;
  const [, salt, hash] = stored.split("$");
  const key = await derive(password, Buffer.from(salt, "hex"), keyLength, options);
  return timingSafeEqual(key, Buffer.from(hash, "hex"));
}
// Avoid an obvious timing distinction between a missing account and a wrong password.
export const DUMMY_HASH = "scrypt-v1$00000000000000000000000000000000$0000000000000000000000000000000000000000000000000000000000000000";
