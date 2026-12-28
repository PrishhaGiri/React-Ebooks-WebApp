// Each query is scoped to the authenticated user supplied by the controller.
// Never accept an account ID from a URL, body, or query string.
import { parseBookId, QueryError } from "./catalogue.js";
const libraryIds = new Set([6, 7, 8, 9, 10]);
export class CollectionError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function parseCollectionKind(kind) {
  if (!["wishlist", "library"].includes(kind)) throw new CollectionError(404, "Collection not found.");
  return kind;
}
export function createCollectionService({ repository, bookExists }) {
  const scope = (userId, kind) => {
    if (typeof userId !== "string" || !/^[a-f0-9]{24}$/i.test(userId)) throw new CollectionError(401, "Please sign in.");
    return { userId, kind: parseCollectionKind(kind) };
  };
  const parse = raw => {
    try { return parseBookId(raw); }
    catch (error) {
      if (error instanceof QueryError) throw new CollectionError(400, "Invalid book ID.");
      throw error;
    }
  };
  return {
    async list(userId, kind) {
      const rows = await repository.list(scope(userId, kind));
      return { bookIds: rows.map(row => row.bookId) };
    },
    async add(userId, kind, rawId) {
      const filter = { ...scope(userId, kind), bookId: parse(rawId) };
      if (kind === "library" && !libraryIds.has(filter.bookId)) {
        throw new CollectionError(400, "Only supported free readers can be saved to My Library.");
      }
      if (!(await bookExists(filter.bookId, kind === "library"))) {
        throw new CollectionError(404, "Book not found or unavailable for this collection.");
      }
      await repository.add(filter);
      return { bookId: filter.bookId, saved: true };
    },
    async remove(userId, kind, rawId) {
      const filter = { ...scope(userId, kind), bookId: parse(rawId) };
      await repository.remove(filter);
      return { bookId: filter.bookId, saved: false };
    },
  };
}
