import React, { useState } from "react";
import { Link } from "react-router-dom";

import {
  Star,
  Heart,
  BookOpen,
  ArrowRight,
} from "lucide-react";

function FeaturedBookCard({ book }) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [imageError, setImageError] = useState(false);

  const coverImage =
    `https://covers.openlibrary.org/b/isbn/${book.isbn}-L.jpg?default=false`;

  return (
    <article
      className="group relative flex h-full
      rounded-xl border border-gray-200
      bg-white p-2.5 shadow-sm
      transition-all duration-300
      hover:-translate-y-1
      hover:border-blue-100
      hover:shadow-lg"
    >

      {/* BOOK INFORMATION */}

      <div className="flex w-full gap-2.5">

        {/* BOOK COVER AND WISHLIST */}

        <div
          className="flex w-[44%] shrink-0
          flex-col items-center gap-1"
        >

          {/* WISHLIST BUTTON */}

          <button
            type="button"
            onClick={() =>
              setIsWishlisted((previous) => !previous)
            }
            aria-label={
              isWishlisted
                ? `Remove ${book.title} from wishlist`
                : `Add ${book.title} to wishlist`
            }
            aria-pressed={isWishlisted}
            className="flex h-6 w-6
            self-end items-center
            justify-center rounded-full
            transition-colors
            hover:bg-red-50"
          >

            <Heart
              size={16}
              strokeWidth={1.8}
              className={
                isWishlisted
                  ? "fill-red-500 text-red-500"
                  : "text-gray-400 hover:text-red-500"
              }
            />

          </button>

          {/* BOOK IMAGE */}

          {!imageError ? (

            <img
              src={coverImage}
              alt={`${book.title} book cover`}
              loading="lazy"
              onError={() => setImageError(true)}
              className="aspect-[2/3] w-full
              rounded-md object-contain
              shadow-sm transition-transform
              duration-300
              group-hover:scale-[1.04]"
            />

          ) : (

            <div
              className="flex aspect-[2/3]
              w-full flex-col items-center
              justify-center rounded-md
              bg-blue-50 p-2 text-center"
            >

              <BookOpen
                size={26}
                className="mb-2 text-primary"
              />

              <span
                className="text-xs font-semibold
                text-heading"
              >
                {book.title}
              </span>

            </div>

          )}

        </div>

        {/* BOOK DETAILS */}

        <div
          className="flex min-w-0 flex-1
          flex-col"
        >

          {/* BOOK TITLE */}

          <h3
            className="min-h-[50px]
            font-display text-[14px]
            font-bold italic
            leading-[1.2] text-heading
            break-normal"
          >
            {book.title}
          </h3>

          {/* AUTHOR */}

          <p
            className="mt-1 min-h-[32px]
            text-[11px] leading-[15px]
            text-gray-600"
          >
            {book.author}
          </p>

          {/* RATING */}

          <div className="mt-auto pt-1.5">

            <div
              className="flex flex-wrap
              items-center gap-1"
            >

              <Star
                size={13}
                className="shrink-0
                fill-yellow-400 text-yellow-400"
                aria-hidden="true"
              />

              <span
                className="text-[11px]
                font-semibold text-heading"
              >
                {book.rating}
              </span>

              <span
                className="text-[10px]
                text-gray-500"
              >
                ({book.reviews})
              </span>

            </div>

            {/* BOOK PRICE */}

            <p
              className="mb-2 mt-1.5
              text-[15px] font-bold
              text-heading"
            >
              ${book.price.toFixed(2)}
            </p>

            {/* READ MORE BUTTON */}

            <Link
              to={`/books/${book.id}`}
              aria-label={`Read more about ${book.title}`}
              className="flex w-full
              items-center justify-center
              gap-1 rounded-lg
              bg-primary px-1 py-2
              text-[11px] font-semibold
              text-white transition-all
              duration-200
              hover:bg-primaryDark"
            >

              Read More

              <ArrowRight
                size={12}
                strokeWidth={2}
                aria-hidden="true"
              />

            </Link>

          </div>

        </div>

      </div>

    </article>
  );
}

export default FeaturedBookCard;