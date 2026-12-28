import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, BookOpen, X } from "lucide-react";

import Navbar from "./Navbar";
import Footer from "./Footer";
import BookCard from "./BookCard";
import books, { catalogueSource } from "../data/books";

const categories = [...new Set(books.map((book) => book.category))].sort();
const types = [
  { value: "all", label: "All Books", count: books.length },
  { value: "free", label: "Free E-Books", count: books.filter(b => b.isFree).length },
  { value: "premium", label: "Premium E-Books", count: books.filter(b => !b.isFree).length },
];

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
  { value: "title", label: "Title: A to Z" },
];

function Course({ freeOnly = false }) {
  const [params, setParams] = useSearchParams();

  const query = params.get("q") || "";
  const [searchText, setSearchText] = useState(query);

  const requestedType = params.get("type");
  const type = freeOnly
    ? "free"
    : types.some(item => item.value === requestedType) ? requestedType : "all";

  const requestedCategory = params.get("category");
  const category = categories.includes(requestedCategory) ? requestedCategory : "all";

  const requestedSort = params.get("sort");
  const sort = sortOptions.some(item => item.value === requestedSort)
    ? requestedSort : "featured";

  useEffect(() => setSearchText(query), [query]);

  function updateParam(key, value, defaultValue = "") {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (!value || value === defaultValue) next.delete(key);
      else next.set(key, value);
      return next;
    }, { replace: true });
  }

  function handleSearch(event) {
    event.preventDefault();
    updateParam("q", searchText.trim());
  }

  function clearFilters() {
    setSearchText("");
    setParams({}, { replace: true });
  }

  const keywords = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const visibleBooks = books.filter(book => {
    const searchableText = [
      book.title, book.author, book.category, book.description,
    ].join(" ").toLowerCase();

    const matchesQuery = keywords.every(keyword => searchableText.includes(keyword));
    const matchesCategory = category === "all" || book.category === category;
    const matchesType = type === "all" ||
      (type === "free" ? book.isFree : !book.isFree);

    return matchesQuery && matchesCategory && matchesType;
  });

  if (sort === "price-low") visibleBooks.sort((a, b) => a.price - b.price);
  if (sort === "price-high") visibleBooks.sort((a, b) => b.price - a.price);
  if (sort === "rating") visibleBooks.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
  if (sort === "title") visibleBooks.sort((a, b) => a.title.localeCompare(b.title));

  const controlClass = "rounded-lg border border-gray-200 bg-white px-3 py-2.5 " +
    "text-sm font-medium text-gray-700 hover:border-gray-300";

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="page-container flex-1 pb-10 pt-7">
        <div className="mx-auto max-w-[1100px]">

          <header className="text-center">
            <h1 className="font-display text-3xl font-bold tracking-tight
              text-heading md:text-[40px]">
              {freeOnly ? "Free E-Books" : "Explore Books"}
            </h1>
            <p className="mt-2 text-sm text-body sm:text-base">
              {freeOnly ? "Discover books you can read without spending a dollar."
                : "Discover your next great read."}
            </p>
          </header>

          <form
            role="search"
            onSubmit={handleSearch}
            className="mx-auto mt-5 flex max-w-[680px] items-center gap-2
              rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm
              focus-within:border-primary focus-within:ring-2 focus-within:ring-blue-100"
          >
            <Search size={20} className="ml-2 shrink-0 text-gray-500" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search books"
              placeholder="Search by title, author or keyword"
              value={searchText}
              onChange={event => {
                setSearchText(event.target.value);
                if (!event.target.value) updateParam("q", "");
              }}
              className="min-w-0 flex-1 bg-transparent px-1 py-2
                text-sm focus:outline-none focus-visible:ring-0"
            />
            <button type="submit"
              className="rounded-lg bg-primary px-4 py-2.5 text-sm
                font-semibold text-white hover:bg-primaryDark sm:px-6">
              Search
            </button>
          </form>

          {!freeOnly ? (
            <div role="group" aria-label="Book type"
              className="mt-5 flex flex-wrap justify-center gap-2 sm:gap-3">
              {types.map(item => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={type === item.value}
                  onClick={() => updateParam("type", item.value, "all")}
                  className={`rounded-lg border px-3 py-2.5 text-xs
                    font-semibold sm:px-5 sm:text-sm
                    ${type === item.value
                      ? "border-primary bg-primary text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-blue-50"}`}
                >
                  {item.label} ({item.count})
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-4 text-center">
              <Link to="/course" className="text-sm font-semibold text-primary hover:text-primaryDark">
                Explore all books
              </Link>
            </div>
          )}

          <div className="mb-4 mt-5 flex flex-wrap items-center
            justify-between gap-3 border-b border-gray-100 pb-3">
            <label>
              <span className="sr-only">Category</span>
              <select value={category} className={controlClass}
                onChange={e => updateParam("category", e.target.value, "all")}>
                <option value="all">All categories</option>
                {categories.map(item => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>

            <p role="status" className="order-last w-full text-sm text-body
              sm:order-none sm:w-auto">
              {visibleBooks.length} {visibleBooks.length === 1 ? "book" : "books"}
            </p>

            <label>
              <span className="sr-only">Sort books</span>
              <select value={sort} className={controlClass}
                onChange={e => updateParam("sort", e.target.value, "featured")}>
                {sortOptions.map(item => (
                  <option key={item.value} value={item.value}>Sort: {item.label}</option>
                ))}
              </select>
            </label>
          </div>

          {visibleBooks.length > 0 ? (
            <section aria-label="Book catalogue"
              className="grid grid-cols-1 items-stretch gap-3
                min-[400px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleBooks.map(book => <BookCard key={book.id} book={book} />)}
            </section>
          ) : (
            <section className="rounded-xl border border-gray-200 bg-slate-50
              px-5 py-12 text-center">
              <BookOpen size={36} className="mx-auto mb-3 text-primary" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold">No books found</h2>
              <p className="mt-2 text-sm text-body">Try another search or clear your filters.</p>
              <button type="button" onClick={clearFilters}
                className="btn-secondary mt-4">
                <X size={16} aria-hidden="true" /> Clear Filters
              </button>
            </section>
          )}

          <p className="mt-5 text-center text-xs leading-5 text-gray-500">
            {catalogueSource === "mongodb" ? "Catalogue loaded from database." : "Offline demo catalogue. Database unavailable or not seeded."}{" "}Premium prices and ratings are illustrative. Free books link to authorized sources.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Course;
