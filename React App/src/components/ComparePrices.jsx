import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, Check, ChevronDown, ShoppingCart, Info, Scale } from "lucide-react";
import books from "../data/books";
import { getComparison } from "../data/priceComparisons";
import { CatalogueCover } from "./BookCard";
import { CommercePage, BackLink } from "./CommerceUI";
import { formatCad, useCart } from "../context-api/CartContext";
import "./ComparePrices.css";

const premiumBooks = books.filter(book => !book.isFree && Number.isFinite(book.price) && book.price > 0);
const shortPrice = cents => `$${(cents / 100).toFixed(2)}`;

function ComparisonBook({ book }) {
  const { addToCart, isInCart } = useCart();
  const inCart = isInCart(book.id);
  return (
    <section className="kfa-compare-book" aria-label="Selected e-book">
      <Link className="kfa-compare-cover" to={`/books/${book.id}`} aria-label={`View ${book.title}`}>
        <CatalogueCover book={book} key={book.id} className="w-full" />
      </Link>
      <div className="kfa-compare-book-content">
        <h2>{book.title}</h2>
        <p className="kfa-compare-author">{book.author}</p>
        <p className="kfa-compare-format"><BookOpen size={15} aria-hidden="true" /> Digital e-book · English</p>
        <p className="kfa-compare-price">{formatCad(Math.round(book.price * 100))}</p>
        {inCart ? (
          <Link to="/cart" className="kfa-commerce-primary kfa-commerce-block">
            <Check size={18} aria-hidden="true" /> View Cart
          </Link>
        ) : (
          <button type="button" className="kfa-commerce-primary kfa-commerce-block"
            onClick={() => addToCart(book.id)}>
            <ShoppingCart size={18} aria-hidden="true" /> Add to Cart
          </button>
        )}
        <Link to={`/books/${book.id}`} className="kfa-compare-details">View book details <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

function PriceTable({ comparison }) {
  const { rows, savingsCents, nextBest, lowestPriceCents, ownPriceCents } = comparison;
  return (
    <section className="kfa-compare-table-card" aria-labelledby="price-table-heading">
      <div className="kfa-compare-table-heading">
        <h2 id="price-table-heading">Price comparison</h2>
        <span>Illustrative prices</span>
      </div>
      {nextBest != null ? (
        <>
          <table className="kfa-compare-table">
            <caption className="sr-only">Invented retailer example prices, sorted lowest to highest, in Canadian dollars.</caption>
            <thead><tr><th scope="col">Store</th><th scope="col">Demo price (CAD)</th></tr></thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.id} className={row.own ? "kfa-compare-own-row" : ""}>
                  <th scope="row">
                    <div className="kfa-compare-store-name">
                      {row.own && <BookOpen size={21} aria-hidden="true" />}
                      <div>
                        <span>{row.name}</span>
                        {row.priceCents === lowestPriceCents &&
                          <small className="kfa-compare-best-label">{rows.filter(item => item.priceCents === lowestPriceCents).length > 1 ? "Tied lowest demo price" : "Lowest demo price"}</small>}
                      </div>
                    </div>
                  </th>
                  <td>{shortPrice(row.priceCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {savingsCents > 0 ? (
            <div className="kfa-compare-savings">
              <div className="kfa-compare-savings-icon"><Check size={20} aria-hidden="true" /></div>
              <div><strong>Illustrative savings</strong><p>Compared with the next-lowest example price</p></div>
              <strong className="kfa-compare-savings-amount">{formatCad(savingsCents)}</strong>
            </div>
          ) : (
            <p className="kfa-compare-neutral">{ownPriceCents === nextBest ? "Our example price ties the lowest external example price." : "Another store has a lower example price; no savings are claimed."}</p>
          )}
        </>
      ) : (
        <div className="kfa-compare-no-data">
          <Scale size={28} aria-hidden="true" />
          <p>No comparison examples are available for this title yet.</p>
        </div>
      )}
      <p className="kfa-compare-tax">Example amounts exclude taxes and do not represent offers.</p>
    </section>
  );
}

export default function ComparePrices() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get("book");
  const book = premiumBooks.find(item => String(item.id) === selectedId) || premiumBooks[0];
  const comparison = getComparison(book);

  return (
    <CommercePage>
      <BackLink />
      <div className="kfa-commerce-heading">
        <h1>Compare Prices</h1>
        <p>Explore how e-book prices could differ across stores.</p>
      </div>
      <div className="kfa-compare-select-box">
        <label htmlFor="comparison-book">Choose an e-book</label>
        <div className="kfa-compare-select-wrap">
          <select id="comparison-book" value={book ? String(book.id) : ""} disabled={!premiumBooks.length}
            onChange={event => setSearchParams({ book: event.target.value })}>
            {!premiumBooks.length && <option value="">No premium e-books</option>}
            {premiumBooks.map(item => <option key={item.id} value={String(item.id)}>{item.title} — {item.author}</option>)}
          </select>
          <ChevronDown size={18} aria-hidden="true" />
        </div>
      </div>
      {book && comparison ? (
        <div className="kfa-compare-layout" aria-live="polite">
          <ComparisonBook book={book} />
          <PriceTable comparison={comparison} />
        </div>
      ) : (
        <section className="kfa-commerce-empty">
          <h2>No premium e-books available</h2>
          <Link to="/free-books" className="kfa-commerce-primary">Browse free e-books</Link>
        </section>
      )}
      <aside className="kfa-compare-notice">
        <Info size={18} aria-hidden="true" />
        <div><strong>Portfolio demonstration</strong><p>All prices are invented examples, not live retailer quotes. Store names are included only to illustrate how the feature would work. Digital edition matching and actual availability have not been verified. No charge or book purchase is made.</p></div>
      </aside>
    </CommercePage>
  );
}
