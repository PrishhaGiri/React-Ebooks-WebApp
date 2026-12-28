import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Heart, ShoppingCart } from "lucide-react";
import { AccountPage } from "./AccountUI";
import { CollectionStatus } from "./CollectionSync";
import { CatalogueCover } from "./BookCard";
import WishlistButton from "./WishlistButton";
import { useWishlist } from "../context-api/WishlistContext";
import { useCart, formatCad } from "../context-api/CartContext";
import { getReaderBook } from "../data/readerBooks";
import "./Wishlist.css";

function WishlistCard({ book }) {
  const { addToCart, isInCart } = useCart();
  const inCart = isInCart(book.id);
  const reader = book.isFree && getReaderBook(book.id);
  return (
    <article className="kfa-wishlist-card">
      <div className="kfa-wish-book-info">
        <Link to={`/books/${book.id}`} className="kfa-library-cover kfa-wish-cover"
          aria-label={`View details for ${book.title}`}>
          <CatalogueCover book={book} className="w-full" />
        </Link>
        <div className="kfa-wish-text">
          <h2><Link to={`/books/${book.id}`}>{book.title}</Link></h2>
          <p>{book.author}</p>
          <span className="kfa-wish-category">{book.category}</span>
          <strong className={book.isFree ? "kfa-wish-price kfa-wish-free" : "kfa-wish-price"}>
            {book.isFree ? "Free" : formatCad(Math.round(book.price*100))}
          </strong>
        </div>
        <WishlistButton book={book} iconOnly className="kfa-wish-remove rounded-full p-2" />
      </div>
      <div className="kfa-wish-actions">
        {book.isFree ? (
          <Link className="kfa-commerce-primary kfa-commerce-block" to={reader ? `/books/${book.id}/read` : `/books/${book.id}`}>
            <BookOpen size={17} aria-hidden="true" /> Read Free
          </Link>
        ) : inCart ? (
          <Link to="/cart" className="kfa-commerce-primary kfa-commerce-block">
            <Check size={17} aria-hidden="true" /> View Cart
          </Link>
        ) : (
          <button type="button" className="kfa-commerce-primary kfa-commerce-block"
            aria-label={`Add ${book.title} to cart`}
            onClick={() => addToCart(book.id)}>
            <ShoppingCart size={17} aria-hidden="true" /> Add to Cart
          </button>
        )}
      </div>
    </article>
  );
}

export default function Wishlist() {
  const collection = useWishlist();
  const { items, itemCount } = collection;
  const note = "Signed-in wishlist saves are synced to your individual account. Previous browser-only and guest saves remain separate; re-save the books you want in this account. Demo cart activity does not change your wishlist.";
  return (
    <AccountPage title="My Wishlist" description="Keep the books you love in one place." deviceNote={note}>
      {!collection.ready ? <CollectionStatus collection={collection} name="wishlist" /> : items.length ? (
        <>
          <div className="kfa-wish-header">
            <p role="status">{itemCount} {itemCount === 1 ? "saved book" : "saved books"}</p>
            <Link to="/course" className="kfa-account-link">Explore Books <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          <div className="kfa-wish-grid">
            {items.map(book=><WishlistCard book={book} key={book.id}/>)}
          </div>
          {items.some(book=>!book.isFree) && <p className="kfa-wish-demo-note">Premium prices are illustrative. Demo checkout does not grant access to premium books.</p>}
        </>
      ) : (
        <section className="kfa-account-empty">
          <div className="kfa-account-empty-icon"><Heart size={28} aria-hidden="true" strokeWidth={1.6}/></div>
          <h2>Your wishlist is empty</h2>
          <p>Tap the heart next to any book to save it for later.</p>
          <Link to="/course" className="kfa-commerce-primary">Explore Books <ArrowRight size={17} aria-hidden="true" /></Link>
        </section>
      )}
    </AccountPage>
  );
}
