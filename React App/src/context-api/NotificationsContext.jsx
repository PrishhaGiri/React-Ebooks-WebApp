import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from "react";
import {useCart,formatCad} from "./CartContext";
import {useSponsoredAccess} from "./SponsoredAccessContext";
import {usePreferences} from "./PreferencesContext";
import {useAuth} from "./AuthContext";
import {accountRequest,readable} from "./accountDataApi";
import {findSponsoredBook} from "../data/sponsoredAccess";

const NotificationsContext=createContext(null);
const MAX_BATCH=100;
const validEvent=id=>typeof id==="string"&&(/^[\w:-]{1,160}$/.test(id));
function parseIds(value){
  if(!Array.isArray(value)||value.some(id=>!validEvent(id))||new Set(value).size!==value.length)throw new Error("Invalid notification markers");
  return value;
}
// Build truthful in-app activity messages from confirmed account records.
// No fabricated review decisions, emails, SMS messages, or push alerts.
function buildInbox(orders,requests,preferences){
  const items=[];
  if(preferences.notifyOrders){
    for(const order of orders){
      items.push({
        id:`order:${order.orderId}`,kind:"order",title:"Demo order completed",
        message:`${order.items.length} ${order.items.length===1?"e-book":"e-books"} · Demo total ${formatCad(order.totalCents)} · CAD $0.00 charged.`,
        timestamp:order.createdAt,sortTime:Date.parse(order.createdAt),
        to:`/order-confirmation?order=${encodeURIComponent(order.orderId)}`,action:"View receipt",
      });
    }
  }
  if(preferences.notifySponsored){
    for(const request of requests){
      const book=findSponsoredBook(request.bookId);
      const title=request.bookTitle??book?.title;
      if(!title)continue;
      const to=`/sponsored-access?book=${encodeURIComponent(request.bookId)}`;
      items.push({
        id:`sponsor:${request.requestId}:submitted`,kind:"sponsor",title:"Demo request submitted",
        message:`${title} · Fictional sponsored access request saved. No real review or book access.`,
        timestamp:request.createdAt,sortTime:Date.parse(request.createdAt),to,action:"View requests",
      });
      if(request.status==="withdrawn"){
        items.push({
          id:`sponsor:${request.requestId}:withdrawn`,kind:"sponsor",title:"Demo request withdrawn",
          message:`${title} · Your demo request was withdrawn.`,
          timestamp:request.withdrawnAt??null,sortTime:Date.parse(request.withdrawnAt??request.createdAt),to,action:"View requests",
        });
      }
      if(request.status==="demo_approved"||request.status==="demo_declined"){
        const approved=request.status==="demo_approved";
        items.push({
          id:`sponsor:${request.requestId}:${request.status}`,kind:"sponsor",
          title:approved?"Demo request approved":"Demo request declined",
          message:`${title} · Simulated administrator decision. No actual funding or premium book access is provided.`,
          timestamp:request.reviewedAt,sortTime:Date.parse(request.reviewedAt),to,action:"View requests",
        });
      }
    }
  }
  return items.sort((a,b)=>b.sortTime-a.sortTime);
}

const guest={items:[],unreadCount:0,activityLoading:false,activityError:"",mutationError:"",saving:false,
  canMark:false,retryActivity:()=>{},markRead:()=>{},markUnread:()=>{},markAllRead:()=>{}};
function AccountNotifications({token,children}){
  const {orders,orderStatus,reloadOrders}=useCart();
  const {requests,loading:sponsoredLoading,error:sponsoredError,reload:reloadSponsored}=useSponsoredAccess();
  const settings=usePreferences();
  const [readIds,setReadIds]=useState([]);
  const [status,setStatus]=useState({ready:false,loading:true,error:""});
  const [saving,setSaving]=useState(false);
  const [mutationError,setMutationError]=useState("");
  const sessionRef=useRef(null),busy=useRef(false),ready=useRef(false);
  const reload=useCallback(async()=>{
    const session=sessionRef.current;
    if(!session||session.signal.aborted||busy.current)return;
    busy.current=true;ready.current=false;setStatus({ready:false,loading:true,error:""});
    try{
      const payload=await accountRequest(token,session,"/notifications/read");
      const ids=parseIds(payload?.readIds);
      if(!session.signal.aborted){setReadIds(ids);ready.current=true;setStatus({ready:true,loading:false,error:""});}
    }catch(e){
      if(!session.signal.aborted){
        if(e.status===401)setReadIds([]);
        setStatus({ready:false,loading:false,error:readable(e)});
      }
    }finally{if(!session.signal.aborted)busy.current=false;}
  },[token]);
  useEffect(()=>{
    const session=new AbortController();sessionRef.current=session;busy.current=false;ready.current=false;
    reload();
    const focus=()=>reload();
    window.addEventListener("focus",focus);
    return()=>{session.abort();window.removeEventListener("focus",focus);};
  },[reload]);
  const inbox=useMemo(()=>settings.ready?buildInbox(orders,requests,settings.preferences):[],[orders,requests,settings.ready,settings.preferences]);
  const items=useMemo(()=>{
    if(!status.ready)return [];
    const readSet=new Set(readIds);
    return inbox.map(item=>({...item,read:readSet.has(item.id)}));
  },[inbox,readIds,status.ready]);
  const activityLoading=status.loading||settings.loading||orderStatus.loading||sponsoredLoading;
  const activityError=status.error||settings.error||orderStatus.error||sponsoredError;
  const canMark=status.ready&&settings.ready&&!activityLoading&&!activityError&&!saving;
  async function mark(ids,read){
    const session=sessionRef.current;
    if(!session||session.signal.aborted||busy.current||!ready.current||!canMark||!ids.length)return;
    const available=new Set(inbox.map(item=>item.id));
    const selected=[...new Set(ids)].filter(id=>available.has(id));
    if(!selected.length)return;
    busy.current=true;setSaving(true);setMutationError("");
    let failed=false;
    try{
      for(let i=0;i<selected.length;i+=MAX_BATCH){
        const batch=selected.slice(i,i+MAX_BATCH);
        const payload=await accountRequest(token,session,"/notifications/read",{ids:batch,read});
        const confirmed=parseIds(payload?.ids);
        if(payload.read!==read||confirmed.length!==batch.length||batch.some(id=>!confirmed.includes(id)))throw new Error("Unexpected notification response");
        if(session.signal.aborted)return;
        // Only reflect completed writes, including each confirmed batch.
        setReadIds(previous=>{
          const next=new Set(previous);
          for(const id of confirmed)if(read)next.add(id);else next.delete(id);
          return [...next];
        });
      }
    }catch(e){
      failed=true;
      if(!session.signal.aborted){
        setMutationError(readable(e)+" The inbox will refresh to check which changes were saved.");
        if(e.status===401)setReadIds([]);
      }
    }finally{
      if(!session.signal.aborted){busy.current=false;setSaving(false);if(failed)reload();}
    }
  }
  const retryActivity=()=>{
    setMutationError("");reload();
    if(!settings.ready)settings.reload();
    reloadOrders();reloadSponsored();
  };
  return <NotificationsContext.Provider value={{
    items,unreadCount:items.filter(item=>!item.read).length,activityLoading,activityError,mutationError,saving,canMark,retryActivity,
    markRead:id=>mark([id],true),markUnread:id=>mark([id],false),
    markAllRead:()=>mark(items.filter(item=>!item.read).map(item=>item.id),true),
  }}>{children}</NotificationsContext.Provider>;
}
export function NotificationsProvider({children}){
  const {token}=useAuth();
  return token?<AccountNotifications key={token} token={token}>{children}</AccountNotifications>:
    <NotificationsContext.Provider value={guest}>{children}</NotificationsContext.Provider>;
}
export function useNotifications(){
  const context=useContext(NotificationsContext);
  if(!context)throw new Error("useNotifications must be used inside NotificationsProvider.");
  return context;
}
