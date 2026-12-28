import React,{useEffect,useState} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, ReceiptText } from "lucide-react";
import { useAuth } from "../context-api/AuthContext";
import { useCart, formatCad } from "../context-api/CartContext";
import { CommercePage, BackLink, DemoNotice } from "./CommerceUI";
import "./Orders.css";
import "./OrderSync.css";

export default function OrderConfirmation() {
  const { lastOrder, getOrder, orderStatus, reloadOrders, fetchOrder } = useCart();
  const { token } = useAuth();
  const [params] = useSearchParams();
  const selectedId = params.get("order");
  const cached = selectedId === null ? lastOrder : getOrder(selectedId);
  const [lookup,setLookup]=useState({id:null,order:null,error:"",loading:false});
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(!token||selectedId===null||cached||orderStatus.loading)return;
    let active=true;
    setLookup({id:selectedId,order:null,error:"",loading:true});
    fetchOrder(selectedId).then(order=>{if(active)setLookup({id:selectedId,order,error:"",loading:false});})
      .catch(error=>{if(active)setLookup({id:selectedId,order:null,error:error.message,loading:false});});
    return()=>{active=false;};
  },[token,selectedId,cached,fetchOrder,attempt,orderStatus.loading]);
  const order=token?(cached||(lookup.id===selectedId?lookup.order:null)):null;
  const loading=!!token&&!order&&(selectedId===null?orderStatus.loading:orderStatus.loading||lookup.id!==selectedId||lookup.loading);
  const error=selectedId===null?orderStatus.error:lookup.id===selectedId?lookup.error:"";

  if(!token)return <CommercePage><BackLink/><section className="kfa-commerce-empty"><h1>Sign in to view your receipt</h1><p>Demo receipts belong to the account that placed the order.</p><Link className="kfa-commerce-primary" to="/login">Login <ArrowRight size={18}/></Link></section></CommercePage>;
  if(loading)return <CommercePage><BackLink to="/orders">Back to Orders</BackLink><p role="status" className="kfa-order-sync">Loading your demo receipt…</p></CommercePage>;
  if(!order&&error)return <CommercePage><BackLink to="/orders">Back to Orders</BackLink><div role="alert" className="kfa-order-sync"><span>{error}</span><button type="button" onClick={()=>selectedId===null?reloadOrders():setAttempt(a=>a+1)}>Retry</button></div></CommercePage>;

  if (!order) return (
    <CommercePage>
      <BackLink to={token ? "/orders" : "/course"}>{token ? "Back to Orders" : "Continue exploring"}</BackLink>
      <section className="kfa-commerce-empty">
        <h1>{selectedId !== null ? "Demo receipt not found" : "No demo order yet"}</h1>
        <p>{selectedId !== null ? "This receipt was not found in your account." : "Add an e-book to your cart and try the checkout."}</p>
        <Link className="kfa-commerce-primary" to={token ? "/orders" : "/course"}>{token ? "View Orders" : "Explore Books"} <ArrowRight size={18} aria-hidden="true" /></Link>
      </section>
    </CommercePage>
  );
  return (
    <CommercePage>
      <BackLink to={token ? "/orders" : "/course"}>{token ? "Back to Orders" : "Continue exploring"}</BackLink>
      <section className="kfa-receipt">
        <div className="kfa-receipt-heading">
          <div className="kfa-receipt-icon"><CheckCircle2 size={38} strokeWidth={1.7} aria-hidden="true" /></div>
          <h1>Demo order completed</h1>
          <p>{selectedId !== null ? "Your demo receipt is saved to your account." : "Thank you for exploring Knowledge for All."}</p>
          <p className="kfa-receipt-order-id">{order.orderId}</p>
        </div>
        <div className="kfa-receipt-body">
          <div className="kfa-panel-heading"><h2>Order details</h2><span>{new Date(order.createdAt).toLocaleDateString("en-CA")}</span></div>
          <ul className="kfa-receipt-list">
            {order.items.map(item => (
              <li key={item.id}><div><strong>{item.title}</strong><p>{item.author}</p></div><span>{formatCad(item.priceCents)}</span></li>
            ))}
          </ul>
          <div className="kfa-summary-total"><span>Demo total</span><strong>{formatCad(order.totalCents)}</strong></div>
          <div className="kfa-receipt-paid"><span>Amount charged</span><strong>CAD $0.00</strong></div>
          <DemoNotice />
          
          <Link to={token ? "/orders" : "/login"} className="kfa-order-receipt-link">
            <ReceiptText size={17} aria-hidden="true" /> {token ? "View order history" : "Sign in to view order history"}
          </Link>
          <Link to="/course" className="kfa-commerce-primary kfa-commerce-block">Continue exploring <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>
    </CommercePage>
  );
}
