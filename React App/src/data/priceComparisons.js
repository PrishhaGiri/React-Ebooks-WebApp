// Invented example prices for the portfolio demo, in CAD cents.
// These are NOT collected from retailers, are NOT verified offers, and do
// not imply any retailer relationship, current availability or matching edition.
// Replace this adapter with authorized, edition-matched price feeds for launch.

const retailers = [
  { id: "kindle", name: "Amazon Kindle" },
  { id: "kobo", name: "Kobo" },
  { id: "google", name: "Google Play Books" },
];

const examplePrices = {
  1: { kindle: 1899, kobo: 1799, google: 1999 },
  2: { kindle: 2199, kobo: 1999, google: 2099 },
  3: { kindle: 1999, kobo: 1899, google: 2199 },
  4: { kindle: 1599, kobo: 1499, google: 1699 },
  5: { kindle: 1599, kobo: 1699, google: 1499 },
};

export function getComparison(book) {
  if (!book || book.isFree || !Number.isFinite(book.price) || book.price <= 0) {
    return null;
  }
  // Always use the catalogue as the source of truth for our demo cart price.
  const ownPriceCents = Math.round(book.price * 100);
  const examples = examplePrices[book.id];
  const otherOffers = examples ? retailers
    .filter(retailer => Number.isInteger(examples[retailer.id]) && examples[retailer.id] > 0)
    .map(retailer => ({ ...retailer, priceCents: examples[retailer.id] })) : [];
  const rows = [
    { id: "kfa", name: "Knowledge for All", priceCents: ownPriceCents, own: true },
    ...otherOffers,
  ].sort((a, b) => a.priceCents - b.priceCents || Number(Boolean(b.own)) - Number(Boolean(a.own)));
  const nextBest = otherOffers.length ? Math.min(...otherOffers.map(row => row.priceCents)) : null;
  const savingsCents = nextBest == null ? null : Math.max(nextBest - ownPriceCents, 0);
  return { rows, ownPriceCents, nextBest, savingsCents, lowestPriceCents: rows[0].priceCents };
}
