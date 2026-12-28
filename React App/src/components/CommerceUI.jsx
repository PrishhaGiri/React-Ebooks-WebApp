import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, ShoppingCart, Trash2 } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { CatalogueCover } from "./BookCard";
import { formatCad } from "../context-api/CartContext";
import "./Commerce.css";

export function CommercePage({ children }) {
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, []);
  return (
    <div className="kfa-commerce-page">
      <Navbar />
      <main className="kfa-commerce-main">{children}</main>
      <Footer />
    </div>
  );
}

export function BackLink({ to = "/course", children = "Continue exploring" }) {
  return <Link to={to} className="kfa-commerce-back"><ArrowLeft size={17} aria-hidden="true" />{children}</Link>;
}

export function DemoNotice() {
  return (
    <div className="kfa-demo-notice">
      <BookOpen size={19} aria-hidden="true" />
      <div><strong>Portfolio demo</strong><p>Prices are illustrative. No payment, purchase or premium e-book access is provided.</p></div>
    </div>
  );
}

export function EmptyCart() {
  return (
    <section className="kfa-commerce-empty">
      <div className="kfa-commerce-empty-icon"><ShoppingCart size={34} strokeWidth={1.5} aria-hidden="true" /></div>
      <h2>Your cart is empty</h2>
      <p>Explore our collection and add a premium e-book to try the demo checkout.</p>
      <Link to="/course" className="kfa-commerce-primary">Explore Books <ArrowRight size={18} aria-hidden="true" /></Link>
      <Link to="/free-books" className="kfa-commerce-inline-link">Browse free e-books</Link>
    </section>
  );
}

export function CartBookRow({ book, onRemove }) {
  return (
    <li className="kfa-cart-book-row">
      <Link to={`/books/${book.id}`} aria-label={`View ${book.title}`} className="kfa-cart-cover">
        <CatalogueCover book={book} className="w-full" />
      </Link>
      <div className="kfa-cart-book-information">
        <Link className="kfa-cart-book-title" to={`/books/${book.id}`}>{book.title}</Link>
        <p>{book.author}</p>
        <span className="kfa-cart-book-format"><BookOpen size={13} aria-hidden="true" /> Digital e-book · Demo</span>
        {onRemove && <button type="button" className="kfa-cart-remove" aria-label={`Remove ${book.title} from cart`}
          onClick={() => onRemove(book.id)}><Trash2 size={15} aria-hidden="true" /> Remove</button>}
      </div>
      <strong className="kfa-cart-book-price">{formatCad(Math.round(book.price * 100))}</strong>
    </li>
  );
}

export function OrderSummary({ itemCount, subtotalCents, children }) {
  return (
    <aside className="kfa-commerce-summary" aria-labelledby="order-summary-heading">
      <h2 id="order-summary-heading">Order summary</h2>
      <div className="kfa-summary-line"><span>Subtotal ({itemCount} {itemCount === 1 ? "e-book" : "e-books"})</span><span>{formatCad(subtotalCents)}</span></div>
      <div className="kfa-summary-line"><span>Delivery</span><span>Digital</span></div>
      <div className="kfa-summary-total"><span>Demo total</span><strong>{formatCad(subtotalCents)}</strong></div>
      {children}
      <p className="kfa-summary-note">No taxes or actual charges are calculated in this demo.</p>
    </aside>
  );
}
