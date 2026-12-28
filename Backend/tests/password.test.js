import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, validPasswordHash, DUMMY_HASH } from "../utils/password.js";
import { migratePasswords } from "../utils/migratePasswords.js";

test("scrypt uses independently salted hashes and verifies exact passwords", async () => {
  const password = "synthetic-long-passphrase-123";
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.ok(validPasswordHash(first));
  assert.notEqual(first, second);
  assert.ok(!first.includes(password));
  assert.ok(await verifyPassword(password, first));
  assert.equal(await verifyPassword(password + "!", first), false);
  assert.equal(await verifyPassword(password, "not-a-hash"), false);
  assert.equal(await verifyPassword(password, DUMMY_HASH), false);
});

function fakeCollection(documents) {
  return {
    find() {
      return (async function* () {
        for (const doc of documents.filter(value => Object.hasOwn(value, "password"))) {
          yield { ...doc };
        }
      })();
    },
    async updateOne(filter, update) {
      const doc = documents.find(value => value._id === filter._id &&
        value.password === filter.password &&
        (filter.passwordHash?.$exists === false ? !Object.hasOwn(value, "passwordHash") : value.passwordHash === filter.passwordHash));
      if (!doc) return { modifiedCount: 0 };
      Object.assign(doc, update.$set);
      for (const key of Object.keys(update.$unset)) delete doc[key];
      return { modifiedCount: 1 };
    },
  };
}

test("migration dry run changes nothing; apply removes plaintext, keeps identity and old password usable", async () => {
  const docs = [{ _id: "synthetic-id", name: "Test", email: "test@example.invalid", password: "oldpwd" }];
  const collection = fakeCollection(docs);
  assert.deepEqual(await migratePasswords(collection), { pending: 1, migrated: 0, skipped: 0, conflicts: 0 });
  assert.equal(docs[0].password, "oldpwd");
  assert.deepEqual(await migratePasswords(collection, { apply: true }), { pending: 1, migrated: 1, skipped: 0, conflicts: 0 });
  assert.equal(Object.hasOwn(docs[0], "password"), false);
  assert.equal(docs[0]._id, "synthetic-id");
  assert.equal(docs[0].name, "Test");
  assert.equal(docs[0].email, "test@example.invalid");
  assert.ok(await verifyPassword("oldpwd", docs[0].passwordHash));
  assert.deepEqual(await migratePasswords(collection, { apply: true }), { pending: 0, migrated: 0, skipped: 0, conflicts: 0 });
});

test("migration retains valid hashes, skips malformed/conflicting records", async () => {
  const hash = await hashPassword("oldpwd");
  const docs = [
    { _id: "already", password: "oldpwd", passwordHash: hash },
    { _id: "conflict", password: "different", passwordHash: hash },
    { _id: "missing", password: null },
  ];
  assert.deepEqual(await migratePasswords(fakeCollection(docs), { apply: true }), {
    pending: 3, migrated: 1, skipped: 2, conflicts: 0,
  });
  assert.equal(docs[0].passwordHash, hash);
  assert.equal(Object.hasOwn(docs[0], "password"), false);
  assert.equal(docs[1].password, "different");
  assert.equal(docs[2].password, null);
});

test("migration never clobbers a changed account", async () => {
  const docs = [{ _id: "race", password: "oldpwd" }];
  const collection = fakeCollection(docs);
  const update = collection.updateOne;
  collection.updateOne = async (...args) => {
    docs[0].password = "newpwd";
    return update(...args);
  };
  assert.deepEqual(await migratePasswords(collection, { apply: true }), { pending: 1, migrated: 0, skipped: 0, conflicts: 1 });
  assert.equal(docs[0].password, "newpwd");
});
