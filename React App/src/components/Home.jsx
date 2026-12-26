import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import Navbar from "./Navbar";
import Hero from "./Hero";
import Footer from "./Footer";
import FeaturedBookCard from "./FeaturedBookCard";

import books from "../data/books";

function Home() {

  // Select featured books only

  const featuredBooks = books
    .filter((book) => book.featured)
    .slice(0, 5);

  return (
    <div className="flex min-h-screen flex-col bg-white">

      {/* NAVIGATION BAR */}

      <Navbar />

      <main className="flex-1">

        {/* HERO SECTION */}

        <Hero />

        {/* FEATURED E-BOOKS SECTION */}

        <section
          className="bg-white pb-10 pt-7"
          aria-labelledby="featured-books-heading"
        >

          <div className="page-container">

            <div className="mx-auto max-w-[1100px]">

              {/* SECTION HEADER */}

              <div
                className="mb-5 flex items-center
                justify-between gap-4"
              >

                <h2
  id="featured-books-heading"
  className="font-display text-2xl
  font-bold leading-tight
  tracking-tight text-heading
  md:text-[30px]"
>
  Featured E-Books
</h2>

                {/* VIEW ALL */}

                <Link
                  to="/course"
                  className="inline-flex shrink-0
                  items-center gap-1
                  text-sm font-semibold
                  text-primary transition-colors
                  hover:text-primaryDark
                  md:text-base"
                >

                  View All

                  <ArrowRight
                    size={18}
                    strokeWidth={2}
                    aria-hidden="true"
                  />

                </Link>

              </div>

              {/* FEATURED BOOK CARDS */}

              {featuredBooks.length > 0 ? (

                <div
                  className="grid grid-cols-1
                  items-stretch gap-3
                  sm:grid-cols-2
                  md:grid-cols-3
                  lg:grid-cols-4
                  xl:grid-cols-5"
                >

                  {featuredBooks.map((book) => (

                    <FeaturedBookCard
                      key={book.id}
                      book={book}
                    />

                  ))}

                </div>

              ) : (

                <div
                  className="py-12 text-center
                  text-body"
                >
                  No featured books available.
                </div>

              )}

              {/* DEMO INFORMATION */}

              <p
                className="mt-4 text-center
                text-xs text-gray-500"
              >
                Demo catalogue · Prices in CAD.
                Prices, ratings and review counts
                are illustrative.
              </p>

            </div>

          </div>

        </section>

      </main>

      {/* FOOTER */}

      <Footer />

    </div>
  );
}

export default Home;