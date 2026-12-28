import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  CalendarDays,
  Building2,
  Layers,
  Languages,
  Tag,
  Globe,
  Star,
  ShoppingCart,
  Scale,
  HandHeart,
  Lightbulb,
  Check,
  Headphones,
  ExternalLink,
} from "lucide-react";

import Navbar from "./Navbar";
import Footer from "./Footer";
import FeaturedBookCard from "./FeaturedBookCard";
import BookCard, { CatalogueCover } from "./BookCard";
import books from "../data/books";
import { getReaderBook } from "../data/readerBooks";
import { useCart } from "../context-api/CartContext";
import { useAuth } from "../context-api/AuthContext";
import { useLibrary } from "../context-api/LibraryContext";
import WishlistButton, { WishlistFeedback } from "./WishlistButton";

// Use the shared cover component for free books and premium titles.
function BookCover({ book }) {
  return (
    <div className="mx-auto w-full max-w-[220px] md:mx-0">
      <CatalogueCover key={book.id} book={book} className="w-full shadow-card" />
    </div>
  );
}

function BookSpecifications({ book }) {
  const rows = [
    { icon: BookOpen, label: "ISBN", value: book.isbn },
    { icon: CalendarDays, label: "Publication Year", value: book.publishedYear },
    { icon: Building2, label: "Publisher", value: book.publisher },
    { icon: Layers, label: "Format", value: book.format },
    { icon: Languages, label: "Language", value: book.language },
    { icon: Tag, label: "Category", value: book.category },
  ];

  return (
    <aside
      aria-labelledby="specifications-heading"
      className="rounded-xl border border-slate-200 bg-slate-50 p-5
        md:col-span-2 xl:col-span-1"
    >
      <h2
        id="specifications-heading"
        className="mb-3 font-display text-xl font-bold"
      >
        Book Specifications
      </h2>

      <dl>
        {rows.filter(row => !book.isFree || row.value != null).map(({ icon: Icon, label, value }) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)]
              items-center gap-2 border-b border-slate-200 py-3
              text-[13px] last:border-b-0"
          >
            <dt className="flex items-center gap-2 text-gray-700">
              <Icon size={19} strokeWidth={1.7} className="shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </dt>
            <dd className="min-w-0 break-words font-medium text-heading">
              {value ?? "Not available"}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-2 text-[11px] leading-4 text-slate-500">
        {book.isFree ? "See the original source for edition and usage details." : "Reference-edition details are provisional."}
      </p>
    </aside>
  );
}

function FreeBookActions({ book }) {
  const reader = getReaderBook(book.id);
  const readerAvailable = Boolean(reader);
  const { token } = useAuth();
  const library = useLibrary();
  const { isSaved, toggleSaved, isBusy } = library;
  const saved = isSaved(book.id);
  return (
    <div className="mt-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {readerAvailable ? (
          <Link
            to={`/books/${book.id}/read`}
            className="inline-flex min-h-11 items-center justify-center gap-2
              rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold
              text-white hover:bg-primaryDark"
          >
            <BookOpen size={19} aria-hidden="true" />
            Read Free
          </Link>
        ) : (
          <a
            href={book.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2
              rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold
              text-white hover:bg-primaryDark"
          >
            <BookOpen size={19} aria-hidden="true" />
            Read Free <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}

        {book.audioUrl && (
          <a
            href={book.audioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2
              rounded-lg border border-gold bg-white px-3 py-2.5 text-sm
              font-semibold text-[#89631D] hover:bg-amber-50"
          >
            <Headphones size={19} aria-hidden="true" />
            Listen to Audiobook <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <WishlistButton book={book} size={18}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold" />
      </div>
      <WishlistFeedback book={book} />
      {token && readerAvailable && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            aria-pressed={saved}
            disabled={isBusy(book.id)}
            onClick={() => toggleSaved(book.id)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-primary hover:bg-blue-50"
          >
            <Bookmark size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
            {saved ? "Saved to My Library" : "Add to My Library"}
          </button>
          {saved && <Link to="/my-library" className="text-sm font-medium text-primary hover:underline">View My Library <span aria-hidden="true">→</span></Link>}
          {!library.ready && !library.loading && <button type="button" onClick={library.retry} className="text-xs text-primary underline">Retry library sync</button>}
        </div>
      )}
      <p className="mt-3 text-xs leading-5 text-gray-600">
        {reader?.kind === "pdf" ? "Read the original textbook directly in Knowledge for All." : readerAvailable ? "Read and listen directly in Knowledge for All." : `Read at ${book.sourceName}.`}
        {book.audioUrl
          ? " Audiobook provided by LibriVox volunteers (opens the original source in a new tab)."
          : " This technical textbook does not have narration."}
      </p>
      {book.audioNote && (
        <p className="mt-1 text-xs leading-5 text-gray-500">{book.audioNote}</p>
      )}
      {book.license && (
        <p className="mt-1 text-xs leading-5 text-gray-500">{book.license}</p>
      )}
      {book.audioUrl && (
        <p className="mt-1 text-xs leading-5 text-gray-500">
          Check the edition and copyright requirements for your country before downloading or redistributing.
        </p>
      )}
    </div>
  );
}

function BookActions({ book }) {
  const { addToCart, isInCart } = useCart();
  const inCart = isInCart(book.id);
  const base =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg " +
    "border px-3 py-2.5 text-sm font-semibold disabled:!opacity-75 " +
    "disabled:cursor-not-allowed";

  return (
    <>
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {inCart ? (
          <Link to="/cart" className={`${base} border-primary bg-primary text-white hover:bg-primaryDark`}>
            <Check size={19} aria-hidden="true" />
            View Cart
          </Link>
        ) : (
          <button type="button" onClick={() => addToCart(book.id)}
            className={`${base} border-primary bg-primary text-white hover:bg-primaryDark`}>
            <ShoppingCart size={19} aria-hidden="true" />
            Add to Cart
          </button>
        )}

        <WishlistButton book={book} className={`${base} border-slate-300 bg-white`} />

        <Link
          to={`/compare?book=${encodeURIComponent(book.id)}`}
          className={`${base} border-blue-200 bg-blue-50 text-primaryDark hover:bg-blue-100`}
        >
          <Scale size={19} aria-hidden="true" />
          Compare Prices
        </Link>

        <Link
          to={`/sponsored-access?book=${encodeURIComponent(book.id)}`}
          className={`${base} border-gold bg-white text-[#89631D] hover:bg-amber-50`}
        >
          <HandHeart size={19} aria-hidden="true" />
          Get Sponsored Access
        </Link>
      </div>

      <WishlistFeedback book={book} />
      <p className="mt-2 text-xs leading-5 text-gray-500" role="status">
        {inCart ? "Added to your cart. " : ""}Sponsored access is a portfolio demonstration.
      </p>
    </>
  );
}

function BookInformation({ book }) {
  const [activeTab, setActiveTab] = useState("description");

  const tabs = [
    { id: "description", label: "Description" },
    { id: "reviews", label: "Reviews" },
    { id: "author", label: "About the Author" },
  ];

  return (
    <section
      aria-label="More information about this book"
      className="mt-8 rounded-xl border border-slate-200 bg-white
        px-4 shadow-sm sm:px-6"
    >
      <div
        className="flex flex-wrap gap-x-5 gap-y-1 border-b
          border-slate-200 sm:gap-x-8"
        role="group"
        aria-label="Book information sections"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={activeTab === tab.id}
            aria-controls="book-information"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 px-1 py-3 text-left text-sm
              font-semibold sm:text-base
              ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-gray-600 hover:text-primary"
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div id="book-information" className="py-4" aria-live="polite">
        {activeTab === "description" && (
          <div className="grid items-center gap-5 lg:grid-cols-[1.4fr_1fr]">
            <p className="text-sm leading-7 text-gray-700 sm:text-[15px]">
              {book.description}
            </p>

            <div className="rounded-xl border border-amber-100 bg-[#FFFAF0] p-4">
              <h3 className="mb-2 flex items-center gap-2 font-semibold">
                <Lightbulb
                  size={20}
                  className="shrink-0 text-gold"
                  aria-hidden="true"
                />
                Key Takeaways
              </h3>
              <ul className="space-y-2">
                {book.takeaways.map((takeaway) => (
                  <li key={takeaway} className="flex gap-2 text-sm text-gray-700">
                    <Check
                      size={17}
                      strokeWidth={2.5}
                      className="mt-0.5 shrink-0 text-[#89631D]"
                      aria-hidden="true"
                    />
                    <span>{takeaway}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === "reviews" && (
          <div className="space-y-2 text-sm text-body">
            {!book.isFree && book.rating != null && (
              <div className="flex items-center gap-2">
                <Star size={20} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                <span className="text-lg font-bold text-heading">{book.rating} / 5</span>
                <span>({book.reviews} — illustrative)</span>
              </div>
            )}
            <p>{book.isFree ? "No verified reader reviews have been collected yet."
              : "Ratings and review counts are demo data. No verified reader reviews have been collected yet."}</p>
          </div>
        )}

        {activeTab === "author" && (
          <div>
            <h3 className="mb-2 font-display text-xl font-bold">{book.author}</h3>
            <p className="text-sm leading-7 text-gray-700 sm:text-[15px]">
              {book.authorBio}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function BookDetailsContent({ book }) {
  const relatedBooks = books
    .filter((item) => item.id !== book.id && item.isFree === book.isFree)
    .slice(0, 4);

  const price = book.price.toLocaleString("en-CA", {
    style: "currency",
    currency: "CAD",
  });

  return (
    <>
      {/* Cover, book overview and specifications */}
      <div
        className="grid items-start gap-6
          md:grid-cols-[minmax(0,200px)_minmax(0,1fr)]
          xl:grid-cols-[minmax(0,205px)_minmax(0,1fr)_minmax(0,310px)]"
      >
        <BookCover book={book} />

        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold leading-tight
            tracking-tight text-heading md:text-[34px]">
            {book.title}
          </h1>

          <p className="mt-2 text-sm text-gray-700 sm:text-base">
            by <span className="font-medium text-primary">{book.author}</span>
          </p>

          <span className="mt-3 inline-block rounded-full bg-blue-100
            px-3 py-1 text-xs font-medium text-primaryDark">
            {book.category}
          </span>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2
            text-sm text-gray-700">
            {!book.isFree && book.rating != null && (
              <span className="inline-flex items-center gap-1.5">
                <Star size={19} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                <strong className="text-heading">{book.rating}</strong>
                <span>({book.reviews} demo reviews)</span>
              </span>
            )}
            {book.pages != null && (
              <span className="inline-flex items-center gap-1.5">
                <BookOpen size={19} strokeWidth={1.7} aria-hidden="true" />
                {book.pages} pages
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Globe size={18} strokeWidth={1.7} aria-hidden="true" />
              {book.language}
            </span>
          </div>

          {book.isFree ? (
            <>
              <p className="mt-4 text-[28px] font-bold text-success">Free</p>
              <FreeBookActions book={book} />
            </>
          ) : (
            <>
              <p className="mt-4 text-[28px] font-bold text-heading">
                {price} <span className="text-lg">CAD</span>
              </p>
              <p className="text-xs text-gray-500">Demo price · No real charges</p>
              <BookActions book={book} />
            </>
          )}
        </div>

        <BookSpecifications book={book} />
      </div>

      <BookInformation book={book} />

      {/* Related books use the already-built horizontal card component. */}
      {relatedBooks.length > 0 && (
        <section className="mt-8" aria-labelledby="related-books-heading">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2
              id="related-books-heading"
              className="font-display text-2xl font-bold tracking-tight md:text-[28px]"
            >
              You May Also Like
            </h2>
            <Link to={book.isFree ? "/free-books" : "/course"}
              className="inline-flex shrink-0 items-center gap-1 text-sm
                font-semibold text-primary hover:text-primaryDark">
              View All <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-3
            sm:grid-cols-2 lg:grid-cols-4">
            {relatedBooks.map((relatedBook) => (
              book.isFree
                ? <BookCard key={relatedBook.id} book={relatedBook} />
                : <FeaturedBookCard key={relatedBook.id} book={relatedBook} />
            ))}
          </div>

          <p className="mt-3 text-center text-xs text-gray-500">
            {book.isFree ? "Free books can be read directly in Knowledge for All."
              : "Demo catalogue · Prices, ratings and review counts are illustrative."}
          </p>
        </section>
      )}
    </>
  );
}

function BookDetails() {
  const { id } = useParams();

  const book = books.find((item) => String(item.id) === id);

  // Return to the top when a visitor selects another book.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [id]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="page-container flex-1 pb-10 pt-5">
        <div className="mx-auto max-w-[1100px]">
          <Link
            to="/"
            className="mb-5 inline-flex items-center gap-2 text-sm
              font-semibold text-primary hover:text-primaryDark"
          >
            <ArrowLeft size={18} aria-hidden="true" /> Back to Home
          </Link>

          {book ? (
            // Key resets the selected tab and cover error when the route changes.
            <BookDetailsContent key={book.id} book={book} />
          ) : (
            <section className="rounded-xl border border-gray-200
              bg-slate-50 px-6 py-14 text-center">
              <BookOpen size={40} className="mx-auto mb-4 text-primary" aria-hidden="true" />
              <h1 className="font-display text-3xl font-bold">Book not found</h1>
              <p className="mt-3 text-sm text-body">
                This book is not currently in our catalogue.
              </p>
              <Link to="/course" className="btn-primary mt-5">
                Explore Books <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default BookDetails;
