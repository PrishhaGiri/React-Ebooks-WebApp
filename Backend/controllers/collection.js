import Book from "../models/book.js";
import SavedBook from "../models/savedBook.js";
import User from "../models/user.js";
import { createCollectionService, CollectionError } from "../utils/savedCollections.js";

const service = createCollectionService({
  repository: {
    list: filter => SavedBook.find(filter, { _id: 0, bookId: 1 }).sort({ createdAt: -1, bookId: 1 }).lean(),
    async add(filter) {
      try {
        // Compound unique index makes simultaneous adds idempotent.
        await SavedBook.updateOne(filter, { $setOnInsert: { ...filter } }, { upsert: true, runValidators: true });
      } catch (error) {
        if (error?.code !== 11000 || !(await SavedBook.exists(filter))) throw error;
      }
    },
    remove: filter => SavedBook.deleteOne(filter),
  },
  bookExists: (id, freeOnly) => Book.exists({ id, ...(freeOnly ? { isFree: true } : {}) }),
});

function handler(action) {
  return async function(req,res) {
    try {
      const userId = req.user.userId;
      if (!(await User.exists({ _id: userId }))) throw new CollectionError(401, "Account not found. Please sign in again.");
      const result = await service[action](userId, req.params.kind, req.params.bookId);
      res.set("Cache-Control", "private, no-store");
      return res.status(200).json(result);
    } catch (error) {
      res.set("Cache-Control","private, no-store");
      if (error instanceof CollectionError) return res.status(error.status).json({ message: error.message });
      console.error("Saved collection request failed:",error?.name);
      return res.status(500).json({ message: "Unable to update your saved collection. Try again." });
    }
  };
}

export const listSaved=handler("list");
export const addSaved=handler("add");
export const removeSaved=handler("remove");
