import { hashPassword, verifyPassword, validPasswordHash } from "./password.js";

// Operates on the raw existing users collection; does not change IDs,
// email addresses, names or existing valid hashes.
export async function migratePasswords(collection, { apply = false } = {}) {
  const result = { pending: 0, migrated: 0, skipped: 0, conflicts: 0 };
  const cursor = collection.find({ password: { $exists: true } }, {
    projection: { _id: 1, password: 1, passwordHash: 1 },
  });
  for await (const user of cursor) {
    result.pending++;
    // Never print or export password values.
    if (typeof user.password !== "string" || !user.password.length ||
        Buffer.byteLength(user.password, "utf8") > 4096) {
      result.skipped++;
      continue;
    }
    const hasHash = Object.hasOwn(user, "passwordHash");
    let passwordHash;
    if (hasHash) {
      if (!validPasswordHash(user.passwordHash) ||
          !(await verifyPassword(user.password, user.passwordHash))) {
        result.skipped++;
        continue;
      }
      passwordHash = user.passwordHash;
    }
    if (!apply) continue;
    passwordHash ??= await hashPassword(user.password);
    const filter = {
      _id: user._id,
      password: user.password,
      passwordHash: hasHash ? user.passwordHash : { $exists: false },
    };
    const update = await collection.updateOne(filter, {
      $set: { passwordHash },
      $unset: { password: "" },
    });
    if (update.modifiedCount === 1) result.migrated++;
    else result.conflicts++;
  }
  return result;
}
