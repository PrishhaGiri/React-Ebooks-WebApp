import React,{useState} from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CheckCircle2, ReceiptText, ShoppingBag } from "lucide-react";
import { AccountPage } from "./AccountUI";
import { useCart, formatCad, MAX_DEMO_ORDERS } from "../context-api/CartContext";
import "./Orders.css";
import "./OrderSync.css";

const PAGE_SIZE=10;
const dateFormatter=new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"short",day:"numeric"});

function OrderCard({ order }) {
  return (
    <article className="kfa-order-card">
      <header className="kfa-order-card-header">
        <div>
          <time dateTime={order.createdAt}>{dateFormatter.format(new Date(order.createdAt))}</time>
          <h2>{order.orderId}</h2>
        </div>
        <span className="kfa-order-status"><CheckCircle2 size={15} aria-hidden="true"/> Demo completed</span>
      </header>
      <ul className="kfa-order-items">
        {order.items.map(item=>(
          <li key={item.id}>
            <div className="kfa-order-item-icon"><BookOpen size={19} strokeWidth={1.6} aria-hidden="true"/></div>
            <div className="kfa-order-item-name"><strong>{item.title}</strong><p>{item.author}</p></div>
            <span>{formatCad(item.priceCents)}</span>
          </li>
        ))}
      </ul>
      <footer className="kfa-order-card-footer">
        <div className="kfa-order-totals">
          <span>Demo total <strong>{formatCad(order.totalCents)}</strong></span>
          <span className="kfa-order-no-charge">Amount charged <strong>CAD $0.00</strong></span>
        </div>
        <Link to={`/order-confirmation?order=${encodeURIComponent(order.orderId)}`}
          className="kfa-order-view-receipt" aria-label={`View demo receipt for ${order.orderId}`}>
          <ReceiptText size={17} aria-hidden="true" /> View receipt
        </Link>
      </footer>
    </article>
  );
}

export default function Orders() {
  const { orders, orderStatus, reloadOrders } = useCart();
  const [limit,setLimit] = useState(PAGE_SIZE);
  const note = `Your latest ${MAX_DEMO_ORDERS} demo receipts are saved to your account in MongoDB. No money is charged and no premium book access is granted.`;
  return (
    <AccountPage title="My Orders" description="Review your simulated orders and receipts." deviceNote={note}>
      {orderStatus.error&&<div role="alert" className="kfa-order-sync"><span>{orderStatus.error}</span><button type="button" onClick={reloadOrders}>Retry</button></div>}
      {orderStatus.loading&&<p role="status" className="kfa-order-sync">Loading your order history…</p>}
      {orders.length ? (
        <>
          <div className="kfa-order-history-heading">
            <p role="status">{orders.length} {orders.length===1 ? "demo order" : "demo orders"}</p>
            <span>Most recent first</span>
          </div>
          <div className="kfa-order-history-list">
            {orders.slice(0,limit).map(order=><OrderCard key={order.orderId} order={order} />)}
          </div>
          {limit<orders.length && <button type="button" className="kfa-order-show-more" onClick={()=>setLimit(current=>current+PAGE_SIZE)}>Show more orders</button>}
        </>
      ) : orderStatus.ready&&!orderStatus.loading ? (
        <section className="kfa-account-empty">
          <div className="kfa-account-empty-icon"><ShoppingBag size={28} strokeWidth={1.6} aria-hidden="true"/></div>
          <h2>No demo orders yet</h2>
          <p>Explore premium e-books and complete a demo checkout to see your order here.</p>
          <Link to="/course?type=premium" className="kfa-commerce-primary">Explore Books <ArrowRight size={17} aria-hidden="true" /></Link>
          <Link to="/cart" className="kfa-commerce-inline-link kfa-commerce-center">View cart</Link>
        </section>
      ) : null}
    </AccountPage>
  );
}
