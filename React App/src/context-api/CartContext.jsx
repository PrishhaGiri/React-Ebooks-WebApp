import React,{createContext,useCallback,useContext,useEffect,useRef,useState} from "react";
import books from "../data/books";
import {useAuth} from "./AuthContext";

const CartContext=createContext(null);
const STORAGE_KEY="kfa-cart-v1";
const API=(import.meta.env.VITE_API_URL||"http://localhost:4001").replace(/\/$/,"");
export const MAX_DEMO_ORDERS=100;
export const MAX_ORDER_ITEMS=50;
const eligible=new Map(books.filter(b=>!b.isFree&&Number.isFinite(b.price)&&b.price>0).map(b=>[String(b.id),b]));
const toCents=price=>Math.round(price*100);
export const formatCad=cents=>`CAD $${(cents/100).toFixed(2)}`;
const validIds=ids=>Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==="string"||typeof id==="number").map(String))].filter(id=>eligible.has(id)):[];
function readCart(){try{return validIds(JSON.parse(localStorage.getItem(STORAGE_KEY))?.ids);}catch{return [];}}
function persistCart(ids){
  // Preserve old local receipts without displaying them as someone's
  // authenticated history. No local receipt is uploaded or trusted.
  let previous={};
  try{const raw=JSON.parse(localStorage.getItem(STORAGE_KEY));if(raw&&typeof raw==="object"&&!Array.isArray(raw))previous=raw;}catch{}
  localStorage.setItem(STORAGE_KEY,JSON.stringify({...previous,ids}));
}
class RequestError extends Error{
  constructor(message,status){super(message);this.status=status;}
}
async function api(token,session,path="",body){
  const controller=new AbortController();
  const abort=()=>controller.abort();
  if(session.signal.aborted)abort();else session.signal.addEventListener("abort",abort,{once:true});
  const timer=setTimeout(abort,12000);
  try{
    const response=await fetch(API+"/orders"+path,{
      method:body?"POST":"GET",cache:"no-store",signal:controller.signal,
      headers:{Authorization:`Bearer ${token}`,...(body?{"Content-Type":"application/json"}:{})},
      ...(body?{body:JSON.stringify(body)}:{}),
    });
    const payload=await response.json().catch(()=>null);
    if(!response.ok)throw new RequestError(response.status===401?"Your session has expired. Sign out and sign in again.":payload?.message||"Could not reach order service.",response.status);
    return payload;
  }finally{clearTimeout(timer);session.signal.removeEventListener("abort",abort);}
}
const readable=e=>e instanceof RequestError?e.message:"The order service could not be reached. Check your backend and retry.";
function validReceipt(row){
  if(!row||!/^DEMO-[A-Z0-9-]{1,64}$/.test(row.orderId)||!Number.isFinite(Date.parse(row.createdAt))||
      row.currency!=="CAD"||row.amountChargedCents!==0||row.status!=="demo_completed"||
      !Array.isArray(row.items)||!row.items.length||row.items.length>MAX_ORDER_ITEMS||
      row.items.some(item=>!Number.isSafeInteger(item.id)||item.id<1||typeof item.title!=="string"||
        typeof item.author!=="string"||!Number.isSafeInteger(item.priceCents)||item.priceCents<1||item.priceCents>1000000)||
      new Set(row.items.map(item=>item.id)).size!==row.items.length||
      row.totalCents!==row.items.reduce((sum,item)=>sum+item.priceCents,0))throw new Error("Unexpected receipt response");
  return row;
}
function accountKey(token){
  // Used only for partitioning a local retry ID; the server independently
  // verifies the JWT and decides who owns the order.
  try{
    const part=token.split(".")[1];
    const id=JSON.parse(atob(part.replace(/-/g,"+").replace(/_/g,"/"))).userId;
    return /^[a-f0-9]{24}$/i.test(id)?"kfa-checkout-pending-v1-"+id:null;
  }catch{return null;}
}
const sortedQuote=items=>JSON.stringify(items.map(({id,priceCents})=>({id,priceCents})).sort((a,b)=>a.id-b.id));
function OrderSession({token,cart,children}){
  const [orders,setOrders]=useState([]);
  const [status,setStatus]=useState({loading:!!token,error:"",ready:false});
  const [placing,setPlacing]=useState(false);
  const [checkoutError,setCheckoutError]=useState("");
  const sessionRef=useRef(null),sequence=useRef(0),busy=useRef(false),pending=useRef(null);
  const storageKey=accountKey(token);
  const reloadOrders=useCallback(async()=>{
    const session=sessionRef.current;
    if(!token||!session||session.signal.aborted||busy.current)return;
    const current=++sequence.current;
    setStatus(previous=>({...previous,loading:true,error:""}));
    try{
      const payload=await api(token,session);
      if(!Array.isArray(payload?.orders)||payload.orders.length>MAX_DEMO_ORDERS)throw new Error("Invalid order history");
      const rows=payload.orders.map(validReceipt);
      if(!session.signal.aborted&&current===sequence.current){
        setOrders(rows);setStatus({loading:false,error:"",ready:true});
      }
    }catch(e){
      if(!session.signal.aborted&&current===sequence.current){
        if(e.status===401)setOrders([]);
        setStatus({loading:false,error:readable(e),ready:false});
      }
    }
  },[token]);
  useEffect(()=>{
    const session=new AbortController();sessionRef.current=session;
    busy.current=false;
    if(token)reloadOrders();
    const focus=()=>{if(token&&!busy.current)reloadOrders();};
    window.addEventListener("focus",focus);
    return()=>{session.abort();window.removeEventListener("focus",focus);};
  },[token,reloadOrders]);

  const fetchOrder=useCallback(async orderId=>{
    const session=sessionRef.current;
    if(!token||!session||session.signal.aborted)throw new RequestError("Sign in to view your receipt.",401);
    try{
      const payload=await api(token,session,"/"+encodeURIComponent(orderId));
      return validReceipt(payload?.order);
    }catch(e){throw new RequestError(readable(e),e.status);}
  },[token]);

  async function completeDemoOrder(acknowledged){
    const session=sessionRef.current;
    if(!acknowledged||!token||!session||session.signal.aborted||busy.current||!cart.items.length||cart.items.length>MAX_ORDER_ITEMS)return null;
    const items=cart.items.map(book=>({id:book.id,priceCents:toCents(book.price)})).sort((a,b)=>a.id-b.id);
    const quote=sortedQuote(items);
    busy.current=true;++sequence.current;setPlacing(true);setCheckoutError("");
    setStatus(previous=>({...previous,loading:false}));
    try{
      let previous=pending.current;
      if(!previous&&storageKey){
        try{previous=JSON.parse(sessionStorage.getItem(storageKey));}catch{}
      }
      const requestId=previous?.quote===quote&&/^[a-f0-9-]{36}$/i.test(previous?.requestId)
        ?previous.requestId:crypto.randomUUID();
      pending.current={quote,requestId};
      if(storageKey){try{sessionStorage.setItem(storageKey,JSON.stringify(pending.current));}catch{}}
      const payload=await api(token,session,"",{requestId,acknowledged:true,items});
      const order=validReceipt(payload?.order);
      if(sortedQuote(order.items)!==quote)throw new Error("Receipt does not match the submitted basket");
      if(session.signal.aborted)return null;
      setOrders(previous=>[order,...previous.filter(row=>row.orderId!==order.orderId)].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,MAX_DEMO_ORDERS));
      // Preserve books that were added after submission. Only clear the
      // purchased demo basket after the database confirms its receipt.
      const persisted=cart.removeOrdered(items.map(item=>item.id));
      if(persisted){
        pending.current=null;
        if(storageKey){try{sessionStorage.removeItem(storageKey);}catch{}}
      }
      return order;
    }catch(e){
      if(!session.signal.aborted){
        if(e.status===401){setOrders([]);setStatus({loading:false,error:readable(e),ready:false});}
        setCheckoutError(readable(e)+" Your cart has not been cleared.");
      }
      return null;
    }finally{
      if(!session.signal.aborted){busy.current=false;setPlacing(false);reloadOrders();}
    }
  }
  return <CartContext.Provider value={{
    ...cart,orders:token?orders:[],lastOrder:token?orders[0]??null:null,
    getOrder:id=>token?orders.find(row=>row.orderId===id)??null:null,
    orderStatus:status,reloadOrders,fetchOrder,placing,checkoutError,completeDemoOrder,
  }}>{children}</CartContext.Provider>;
}
export function CartProvider({children}){
  const {token}=useAuth();
  const [ids,setIds]=useState(readCart);
  const current=useRef(ids);
  const [storageAvailable,setStorageAvailable]=useState(true);
  function update(next){
    current.current=next;setIds(next);
    try{persistCart(next);setStorageAvailable(true);return true;}
    catch{setStorageAvailable(false);return false;}
  }
  const items=ids.map(id=>eligible.get(id)).filter(Boolean);
  const cart={
    items,itemCount:items.length,subtotalCents:items.reduce((sum,book)=>sum+toCents(book.price),0),storageAvailable,
    isInCart:id=>ids.includes(String(id)),
    addToCart:id=>{id=String(id);if(eligible.has(id)&&!current.current.includes(id))update([...current.current,id]);},
    removeFromCart:id=>update(current.current.filter(item=>item!==String(id))),
    clearCart:()=>update([]),
    removeOrdered:ordered=>{const remove=new Set(ordered.map(String));return update(current.current.filter(id=>!remove.has(id)));},
  };
  return <OrderSession key={token||"guest"} token={token} cart={cart}>{children}</OrderSession>;
}
export function useCart(){
  const context=useContext(CartContext);
  if(!context)throw new Error("useCart must be used inside CartProvider.");
  return context;
}
