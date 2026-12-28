import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useCart } from "../context-api/CartContext";
import { CommercePage, BackLink, DemoNotice, EmptyCart, CartBookRow, OrderSummary } from "./CommerceUI";

export default function Cart() {
  const { items, itemCount, subtotalCents, removeFromCart, clearCart, lastOrder } = useCart();
  return (
    <CommercePage>
      <BackLink />
      <div className="kfa-commerce-heading">
        <h1>Shopping Cart</h1>
        <p aria-live="polite">{itemCount} {itemCount === 1 ? "e-book" : "e-books"} in your cart</p>
      </div>
      {items.length === 0 ? <>
        <EmptyCart />
        {lastOrder && <Link to="/order-confirmation" className="kfa-commerce-inline-link kfa-commerce-center">View last demo receipt</Link>}
      </> : (
        <div className="kfa-commerce-layout">
          <section className="kfa-commerce-panel" aria-label="Cart items">
            <div className="kfa-panel-heading"><h2>Your e-books</h2><button type="button" className="kfa-commerce-inline-link" onClick={clearCart}>Clear cart</button></div>
            <ul className="kfa-cart-list">
              {items.map(book => <CartBookRow key={book.id} book={book} onRemove={removeFromCart} />)}
            </ul>
            <p className="kfa-cart-unique-note">One digital copy per title.</p>
          </section>
          <OrderSummary itemCount={itemCount} subtotalCents={subtotalCents}>
            <Link to="/checkout" className="kfa-commerce-primary kfa-commerce-block">Proceed to checkout <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link to="/course" className="kfa-commerce-inline-link kfa-commerce-center">Continue shopping</Link>
          </OrderSummary>
          <div className="kfa-commerce-wide"><DemoNotice /></div>
        </div>
      )}
    </CommercePage>
  );
}
