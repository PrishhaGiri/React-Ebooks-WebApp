import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Search,
  ArrowRight,
  HandHeart,
} from "lucide-react";

import heroImage from "../assets/hero-books.webp";

function Hero() {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  function handleSearch(event) {
    event.preventDefault();

    const query = searchQuery.trim();

    navigate(
      query
        ? `/course?q=${encodeURIComponent(query)}`
        : "/course"
    );
  }

  return (
    <section className="overflow-hidden bg-white">

      <div className="page-container">

        {/* CENTERED HERO CONTAINER */}

        <div
          className="mx-auto grid max-w-[1100px]
          grid-cols-1 items-center
          gap-8 py-6
          lg:grid-cols-2 lg:gap-8
          lg:pt-5 lg:pb-5"
        >

          {/* LEFT SECTION */}

          <div
            className="mx-auto w-full max-w-[500px]
            text-center lg:text-left"
          >

            {/* MAIN HEADLINE */}

            <h1
              className="font-display text-[32px]
              font-bold italic leading-[1.12]
              tracking-tight text-heading
              sm:text-[36px]
              lg:text-[38px]
              xl:text-[40px]"
            >

              <span className="block">
                Read More.
              </span>

              <span className="block">
                Invest in Yourself.
              </span>

              <span className="block text-primary">
                Grow Beyond Limits.
              </span>

            </h1>

            {/* DESCRIPTION */}

            <p
              className="mx-auto mt-4
              text-[15px] leading-6 text-body
              lg:mx-0 lg:text-[16px]"
            >
              Discover books that inspire, educate, and
              transform your life. Explore free e-books,
              compare prices, and make knowledge
              accessible to everyone.
            </p>

            {/* FUNCTIONAL SEARCH BAR */}

            <form
              role="search"
              onSubmit={handleSearch}
              className="mt-5 flex w-full
              items-center gap-2
              rounded-xl border border-gray-200
              bg-white p-1 shadow-sm
              focus-within:border-primary
              focus-within:ring-2
              focus-within:ring-blue-100"
            >

              <Search
                size={21}
                strokeWidth={2}
                className="ml-3 shrink-0 text-heading"
                aria-hidden="true"
              />

              <input
                type="search"
                placeholder="Search by title, author or keyword"
                aria-label="Search books"
                value={searchQuery}
                onChange={(e) =>
                  setSearchQuery(e.target.value)
                }
                className="min-w-0 flex-1
                bg-transparent px-1 py-2
                text-sm text-heading
                placeholder:text-gray-500
                focus:outline-none
                focus-visible:ring-0"
              />

              <button
                type="submit"
                className="rounded-lg bg-primary
                px-5 py-2.5 text-sm font-semibold
                text-white sm:px-7
                transition-colors hover:bg-primaryDark"
              >
                Search
              </button>

            </form>

            {/* ACTION BUTTONS */}

            <div
              className="mt-4 flex flex-col
              items-stretch justify-center gap-4
              sm:flex-row sm:items-center
              lg:justify-start"
            >

              {/* EXPLORE BOOKS */}

              <Link
                to="/course"
                className="inline-flex items-center
                justify-center gap-2 rounded-xl
                bg-primary px-6 py-3
                text-sm font-semibold text-white
                transition-all duration-200
                hover:bg-primaryDark
                hover:shadow-md"
              >

                Explore Books

                <ArrowRight
                  size={18}
                  strokeWidth={2}
                  aria-hidden="true"
                />

              </Link>

              {/* FUNCTIONAL SPONSORED ACCESS */}

              <Link
                to="/sponsored-access"
                className="inline-flex items-center
                justify-center gap-2 rounded-xl
                border border-gold bg-white
                px-5 py-3 text-sm font-semibold
                text-[#A16B0A]
                transition-all duration-200
                hover:bg-amber-50"
              >

                <HandHeart
                  size={21}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                Get Sponsored Access

              </Link>

            </div>

          </div>

          {/* RIGHT SECTION - HERO IMAGE */}

          <div
            className="relative flex w-full
            items-center justify-center"
          >

            <img
              src={heroImage}
              alt="Vintage books beside pink peonies
              and a cup of coffee on a wooden desk"
              fetchPriority="high"
              width="1536"
              height="1024"
              className="hero-blend h-auto w-full
              max-w-[540px] object-contain"
            />

          </div>

        </div>

      </div>

    </section>
  );
}

export default Hero;