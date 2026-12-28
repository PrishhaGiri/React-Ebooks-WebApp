import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Star } from "lucide-react";
import WishlistButton from "./WishlistButton";

// These styles provide an original fallback when a source has no cover.
const coverThemes = {
  sand: "bg-amber-50 text-amber-950 border-amber-200",
  navy: "bg-slate-800 text-white border-slate-700",
  olive: "bg-stone-200 text-stone-900 border-stone-300",
  rose: "bg-rose-50 text-rose-950 border-rose-200",
  blue: "bg-blue-50 text-blue-950 border-blue-200",
};

// Exported so that BookDetails can reuse the same cover and fallback.
export function CatalogueCover({ book, className = "" }) {
  const [failed, setFailed] = useState(false);
  const url = book.coverUrl || (book.isbn
    ? `https://covers.openlibrary.org/b/isbn/${book.isbn}-L.jpg?default=false`
    : null);

  return (
    <div className={`aspect-[2/3] overflow-hidden rounded-md ${className}`}>
      {url && !failed ? (
        <img
          src={url}
          alt={`${book.title} book cover`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <div className={`flex h-full flex-col items-center justify-center
          gap-3 rounded-md border p-4 text-center
          ${coverThemes[book.coverTheme] || coverThemes.blue}`}>
          <BookOpen size={28} strokeWidth={1.5} aria-hidden="true" />
          <span className="font-display text-base font-bold leading-tight sm:text-lg">
            {book.title}
          </span>
          <span className="text-xs leading-4">{book.author}</span>
        </div>
      )}
    </div>
  );
}

export function formatBookPrice(book) {
  if (book.isFree) return "Free";
  return `CAD $${Number(book.price).toFixed(2)}`;
}

function BookCard({ book }) {
  return (
    <article className="group relative flex h-full min-w-0 flex-col
      rounded-xl border border-gray-200 bg-white p-3 shadow-sm
      transition-all duration-200 hover:border-blue-200 hover:shadow-card">

      <div className="relative mx-auto mb-3 w-full max-w-[150px]">
        <CatalogueCover key={book.id} book={book} className="w-full" />
      </div>

      {book.isFree && (
        <span className="absolute left-2 top-2 rounded-md
          bg-green-100 px-2 py-1 text-[10px] font-bold text-green-800">
          FREE
        </span>
      )}

      <WishlistButton
        book={book}
        iconOnly
        size={17}
        className="absolute right-2 top-2 rounded-full bg-white/95 p-1.5 shadow-sm"
      />

      <h3 className="font-display text-lg font-bold leading-tight
        text-heading">
        {book.title}
      </h3>

      <p className="mt-1 text-xs leading-5 text-body">{book.author}</p>

      <div className="mt-auto pt-2">
        {!book.isFree && book.rating != null && (
          <div className="mb-1 flex flex-wrap items-center gap-1 text-xs text-body">
            <Star size={14} className="fill-amber-400 text-amber-400" aria-hidden="true" />
            <span className="font-semibold text-heading">{book.rating}</span>
            <span>({book.reviews})</span>
          </div>
        )}

        <p className={`mb-2 text-sm font-bold
          ${book.isFree ? "text-success" : "text-heading"}`}>
          {formatBookPrice(book)}
        </p>

        <Link
          to={`/books/${book.id}`}
          aria-label={`${book.isFree ? "Read free" : "Read more about"} ${book.title}`}
          className="inline-flex min-h-10 w-full items-center
            justify-center gap-1.5 rounded-lg bg-primary px-2 py-2
            text-center text-xs font-semibold text-white hover:bg-primaryDark"
        >
          {book.isFree ? "Read Free" : "Read More"}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export default BookCard;
