import React, { useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Check, CreditCard, ArrowRight } from "lucide-react";
import { useAuth } from "../context-api/AuthContext";
import { useCart, MAX_ORDER_ITEMS } from "../context-api/CartContext";
import "./OrderSync.css";
import { CommercePage, BackLink, DemoNotice, CartBookRow, OrderSummary } from "./CommerceUI";

export default function Checkout() {
  const { items, itemCount, subtotalCents, completeDemoOrder, placing, checkoutError } = useCart();
  const {token}=useAuth();
  const navigate = useNavigate();
  const submitted = useRef(false);
  const [confirmed, setConfirmed] = useState(false);

  if (!itemCount && !submitted.current) return <Navigate to="/cart" replace />;

  async function placeOrder() {
    if (!token || !confirmed || submitted.current || !itemCount || itemCount>MAX_ORDER_ITEMS) return;
    submitted.current = true;
    const order=await completeDemoOrder(confirmed);
    if(order)navigate(`/order-confirmation?order=${encodeURIComponent(order.orderId)}`, { replace: true });
    else submitted.current=false;
  }

  return (
    <CommercePage>
      <BackLink to="/cart">Back to cart</BackLink>
      <div className="kfa-commerce-heading"><h1>Checkout</h1><p>Review your e-books and save a simulated order to your account.</p></div>
      <div className="kfa-commerce-layout">
        <div className="kfa-checkout-left">
          <section className="kfa-commerce-panel" aria-label="Review e-books">
            <div className="kfa-panel-heading"><h2>Review your order</h2><span>{itemCount} {itemCount === 1 ? "e-book" : "e-books"}</span></div>
            <ul className="kfa-cart-list">{items.map(book => <CartBookRow key={book.id} book={book} />)}</ul>
          </section>
          <section className="kfa-commerce-panel kfa-checkout-payment" aria-labelledby="payment-heading">
            <h2 id="payment-heading">Payment method</h2>
            <div className="kfa-demo-method">
              <div className="kfa-method-icon"><CreditCard size={24} strokeWidth={1.7} aria-hidden="true" /></div>
              <div><strong>Simulated payment</strong><p>No card or bank information is needed.</p></div>
              <Check size={21} className="kfa-method-check" aria-hidden="true" />
            </div>
            <label className="kfa-demo-checkbox">
              <input type="checkbox" checked={confirmed} disabled={placing||!token} onChange={e => setConfirmed(e.target.checked)} />
              <span>I understand this is a demo and no money will be charged or premium book delivered.</span>
            </label>
          </section>
        </div>
        <OrderSummary itemCount={itemCount} subtotalCents={subtotalCents}>
          {token?<><button type="button" disabled={!confirmed||!itemCount||placing||itemCount>MAX_ORDER_ITEMS} onClick={placeOrder}
            className="kfa-commerce-primary kfa-commerce-block">{placing?"Saving demo order…":"Place demo order"} <ArrowRight size={18} aria-hidden="true" /></button>
          {!confirmed && <p className="kfa-summary-note">Confirm the demo notice to continue.</p>}
          {itemCount>MAX_ORDER_ITEMS&&<p role="alert" className="kfa-checkout-error">Remove items to order at most {MAX_ORDER_ITEMS} e-books.</p>}
          {checkoutError&&<div role="alert" className="kfa-checkout-error">{checkoutError} Retry this checkout or <Link to="/orders">check your order history</Link>. If a price changed, refresh the catalogue first.</div>}</>
          :<><Link to="/login" className="kfa-commerce-primary kfa-commerce-block">Sign in to checkout <ArrowRight size={18} aria-hidden="true"/></Link><p className="kfa-summary-note">Your cart will remain in this browser. After signing in, return to the cart to complete checkout.</p></>}
        </OrderSummary>
        <div className="kfa-commerce-wide"><DemoNotice /></div>
      </div>
    </CommercePage>
  );
}
