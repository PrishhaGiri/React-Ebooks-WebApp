import thinkethLicense from "./reader/as-a-man-thinketh-license.txt?url";
import odsPdf from "./reader/open-data-structures-java.pdf?url";

// Lightweight catalogue records. The full classic texts are loaded only
// when a visitor opens their reader, not on every catalogue/detail page.
const readerBooks = {
  6: { bookId: 6, title: "As a Man Thinketh", kind: "text", load: () => import("./reader/as-a-man-thinketh.json").then(m => ({ ...m.default, licenseUrl: thinkethLicense })) },
  7: { bookId: 7, title: "Meditations", kind: "text", load: () => import("./reader/meditations.json").then(m => m.default) },
  8: { bookId: 8, title: "The Art of War", kind: "text", load: () => import("./reader/art-of-war.json").then(m => m.default) },
  9: { bookId: 9, title: "Pride and Prejudice", kind: "text", load: () => import("./reader/pride-prejudice.json").then(m => m.default) },
  10: {
    bookId: 10, kind: "pdf", title: "Open Data Structures", author: "Pat Morin",
    edition: "In Java · Edition 0.1G",
    pdfUrl: odsPdf, sourceUrl: "https://opendatastructures.org/",
    licenseUrl: "https://creativecommons.org/licenses/by/2.5/ca/",
  },
};

export function getReaderBook(id) {
  return Object.hasOwn(readerBooks, String(id)) ? readerBooks[String(id)] : null;
}
