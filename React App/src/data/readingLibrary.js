import books from "./books";
import { textReaderIndex, pdfReaderPageCount } from "./readerIndex";

// The existing readers store checkpoints locally. We read those same keys;
// this does not rewrite/delete a visitor's bookmarks or reading settings.
export const libraryBooks = books.filter(book => book.isFree &&
  (Object.hasOwn(textReaderIndex, String(book.id)) || Object.hasOwn(pdfReaderPageCount, String(book.id))));
const eligibleIds = new Set(libraryBooks.map(book => String(book.id)));
const clamp = (number, min, max) => Math.min(max, Math.max(min, number));

function safeStoredObject(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function validSavedIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter(item => typeof item === "string" || typeof item === "number").map(String))]
    .filter(id => eligibleIds.has(id));
}

export function getReadingSnapshot(bookId, records = null) {
  const id = String(bookId);
  if (!eligibleIds.has(id)) return null;
  if (Object.hasOwn(pdfReaderPageCount, id)) {
    const stored = records === null ? safeStoredObject(`kfa-pdf-reader-v1-${id}`) : records[id]?.state;
    if (!stored || !Number.isInteger(stored.page)) return null;
    const count = pdfReaderPageCount[id];
    const page = clamp(stored.page, 1, count);
    const bookmarks = Array.isArray(stored.bookmarks)
      ? new Set(stored.bookmarks.filter(value => Number.isInteger(value) && value >= 1 && value <= count)).size : 0;
    return { positionLabel: `PDF page ${page} of ${count}`, progress: Math.round((page - 1) / Math.max(1, count - 1) * 100), bookmarks };
  }
  const chapters = textReaderIndex[id];
  const stored = records === null ? safeStoredObject(`kfa-reader-v1-${id}`) : records[id]?.state;
  if (!stored || !Number.isInteger(stored.chapter) || !Number.isInteger(stored.block)) return null;
  const chapter = clamp(stored.chapter, 0, chapters.length - 1);
  const block = clamp(stored.block, 0, chapters[chapter].blocks - 1);
  const total = chapters.reduce((sum, item) => sum + item.blocks, 0);
  const before = chapters.slice(0, chapter).reduce((sum, item) => sum + item.blocks, 0);
  const bookmarks = stored.bookmarks && typeof stored.bookmarks === "object" && !Array.isArray(stored.bookmarks)
    ? Object.entries(stored.bookmarks).filter(([key,value]) => {
        const i = Number(key);
        return Number.isInteger(i) && i >= 0 && i < chapters.length && Number.isInteger(value) && value >= 0 && value < chapters[i].blocks;
      }).length : 0;
  return {
    positionLabel: chapters[chapter].title,
    progress: clamp(Math.round((before + block) / Math.max(1, total - 1) * 100), 0, 100),
    bookmarks,
  };
}

export function getLibraryEntries(savedIds, records = null) {
  const saved = new Set(validSavedIds(savedIds));
  return libraryBooks.map(book => ({
    book, saved: saved.has(String(book.id)), reading: getReadingSnapshot(book.id, records),
  })).filter(entry => entry.saved || entry.reading);
}
