import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import Navbar from "./Navbar";
import Hero from "./Hero";
import Card from "./Card";
import Footer from "./Footer";

function Home() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch temporary book data
  useEffect(() => {
    const controller = new AbortController();

    async function fetchBooks() {
      try {
        const response = await fetch(
          "https://jsonplaceholder.typicode.com/posts",
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch books");
        }

        const data = await response.json();

        setBooks(data.slice(0, 6));

      } catch (error) {
        if (error.name !== "AbortError") {
          setError(
            "Unable to load books. Please try again later."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchBooks();

    return () => controller.abort();
  }, []);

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

            {/* MATCH HERO SECTION WIDTH */}

            <div className="mx-auto max-w-[1100px]">

              {/* SECTION HEADING */}

              <div
                className="mb-5 flex items-center
                justify-between gap-4"
              >

                <h2
                  id="featured-books-heading"
                  className="text-2xl font-bold
                  tracking-tight text-heading
                  md:text-[30px]"
                >
                  Featured E-Books
                </h2>

                {/* VIEW ALL BUTTON */}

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

              {/* LOADING STATE */}

              {loading && (
                <div
                  role="status"
                  className="flex items-center
                  justify-center py-12"
                >

                  <div
                    className="h-8 w-8 animate-spin
                    rounded-full border-4
                    border-blue-100
                    border-t-primary"
                  />

                  <span className="ml-3 text-body">
                    Loading books...
                  </span>

                </div>
              )}

              {/* ERROR STATE */}

              {error && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-50
                  p-4 text-center text-sm
                  text-red-600"
                >
                  {error}
                </div>
              )}

              {/* BOOK CARDS */}

              {!loading && !error && books.length > 0 && (

                <div
                  className="grid grid-cols-1
                  gap-5 sm:grid-cols-2
                  lg:grid-cols-3"
                >

                  {books.map((book) => (

                    <Card
                      key={book.id}
                      title={book.title}
                      body={book.body}
                    />

                  ))}

                </div>

              )}

              {/* EMPTY STATE */}

              {!loading && !error && books.length === 0 && (

                <div
                  className="py-12 text-center
                  text-body"
                >
                  No books available at the moment.
                </div>

              )}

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
