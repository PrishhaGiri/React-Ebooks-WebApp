import React,{createContext,useCallback,useContext,useEffect,useRef,useState} from "react";
import {findSponsoredBook,scenarioLabel,purposeLabel} from "../data/sponsoredAccess";
import {useAuth} from "./AuthContext";
const SponsoredAccessContext=createContext(null);
const API=(import.meta.env.VITE_API_URL||"http://localhost:4001").replace(/\/$/,"");
const guest={requests:[],ready:false,loading:false,error:"",mutationError:"",busy:false,
  pendingFor:()=>null,reload:()=>{},submitDemoRequest:async()=>null,withdrawDemoRequest:async()=>null};
class RequestError extends Error{
  constructor(message,status){super(message);this.status=status;}
}
async function request(token,session,path="",method="GET",body){
  const controller=new AbortController();
  const abort=()=>controller.abort();
  if(session.signal.aborted)abort();else session.signal.addEventListener("abort",abort,{once:true});
  const timer=setTimeout(abort,12000);
  try{
    const res=await fetch(API+"/sponsored"+path,{method,cache:"no-store",signal:controller.signal,
      headers:{Authorization:`Bearer ${token}`,...(body?{"Content-Type":"application/json"}:{})},
      ...(body?{body:JSON.stringify(body)}:{})});
    const payload=await res.json().catch(()=>null);
    if(!res.ok)throw new RequestError(res.status===401?"Your session is no longer valid. Sign out and sign in again.":payload?.message||"Could not reach sponsored access.",res.status);
    return payload;
  }finally{clearTimeout(timer);session.signal.removeEventListener("abort",abort);}
}
const readable=e=>e instanceof RequestError?e.message:"Unable to reach the sponsored access service. Check your backend and retry.";
function validRequest(row){
  if(!row||typeof row.requestId!=="string"||!/^DEMO-SA-[A-F0-9]{32}$/.test(row.requestId)||
      typeof row.bookId!=="string"||!/^\d+$/.test(row.bookId)||!Number.isSafeInteger(Number(row.bookId))||Number(row.bookId)<1||
      typeof row.bookTitle!=="string"||!row.bookTitle.trim()||
      !scenarioLabel(row.scenario)||!purposeLabel(row.purpose)||!["pending","withdrawn","demo_approved","demo_declined"].includes(row.status)||
      typeof row.createdAt!=="string"||!Number.isFinite(Date.parse(row.createdAt))||
      (row.status==="withdrawn"&&(typeof row.withdrawnAt!=="string"||!Number.isFinite(Date.parse(row.withdrawnAt))))||
      (["demo_approved","demo_declined"].includes(row.status)&&(typeof row.reviewedAt!=="string"||!Number.isFinite(Date.parse(row.reviewedAt)))))throw new Error("Unexpected request record");
  return row;
}
const sort=rows=>[...rows].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
function RemoteSponsoredAccess({token,children}){
  const [requests,setRequests]=useState([]);
  const [status,setStatus]=useState({ready:false,loading:true,error:""});
  const [mutationError,setMutationError]=useState("");
  const [busy,setBusy]=useState(false);
  const refs=useRef({session:null,loading:false,busy:false,ready:false,sequence:0});
  const pendingKeys=useRef(new Map());

  const reload=useCallback(async()=>{
    const r=refs.current,session=r.session;
    if(!session||session.signal.aborted||r.loading||r.busy)return;
    const sequence=++r.sequence;r.loading=true;r.ready=false;
    setStatus({ready:false,loading:true,error:""});
    try{
      const payload=await request(token,session);
      if(!Array.isArray(payload?.requests))throw new Error("Unexpected request list");
      const rows=sort(payload.requests.map(validRequest));
      if(new Set(rows.map(row=>row.requestId)).size!==rows.length)throw new Error("Duplicate request record");
      if(!session.signal.aborted&&sequence===r.sequence){
        setRequests(rows);r.ready=true;setStatus({ready:true,loading:false,error:""});
      }
    }catch(error){
      if(!session.signal.aborted&&sequence===r.sequence){
        if(error.status===401)setRequests([]);
        setStatus({ready:false,loading:false,error:readable(error)});
      }
    }finally{if(!session.signal.aborted&&sequence===r.sequence)r.loading=false;}
  },[token]);
  useEffect(()=>{
    const r=refs.current,session=new AbortController();
    r.session=session;r.loading=false;r.busy=false;r.ready=false;
    reload();
    const focus=()=>reload();
    window.addEventListener("focus",focus);
    return()=>{session.abort();window.removeEventListener("focus",focus);};
  },[reload]);
  async function mutate(path,method,body,validate){
    const r=refs.current,session=r.session;
    if(!session||session.signal.aborted||!r.ready||r.loading||r.busy)return null;
    r.busy=true;setBusy(true);setMutationError("");
    try{
      const payload=await request(token,session,path,method,body);
      const row=validRequest(payload?.request);
      if(!validate(row))throw new Error("Unexpected mutation response");
      if(session.signal.aborted)return null;
      // Only confirmed server responses change the rendered state.
      setRequests(previous=>sort([row,...previous.filter(item=>item.requestId!==row.requestId)]));
      return row;
    }catch(error){
      if(!session.signal.aborted){
        if(error.status===401)setRequests([]);
        setMutationError(readable(error)+" Check the refreshed request list before retrying.");
      }
      return null;
    }finally{
      if(!session.signal.aborted){
        r.busy=false;setBusy(false);
        // Reconcile after any response, including a lost response or a
        // concurrent request from a different device.
        reload();
      }
    }
  }
  async function submitDemoRequest({bookId,scenario,purpose,consented}){
    const book=findSponsoredBook(bookId);
    if(!book||!scenarioLabel(scenario)||!purposeLabel(purpose)||consented!==true||
       requests.some(row=>row.bookId===String(bookId)&&row.status==="pending"))return null;
    const fingerprint=JSON.stringify([book.id,scenario,purpose]);
    let clientRequestId=pendingKeys.current.get(fingerprint);
    if(!clientRequestId){clientRequestId=crypto.randomUUID();pendingKeys.current.set(fingerprint,clientRequestId);}
    const row=await mutate("","POST",{bookId:Number(book.id),scenario,purpose,consented,clientRequestId},
      row=>row.bookId===String(book.id)&&row.scenario===scenario&&row.purpose===purpose);
    if(row)pendingKeys.current.delete(fingerprint);
    return row;
  }
  async function withdrawDemoRequest(requestId){
    const row=await mutate("/"+encodeURIComponent(requestId)+"/withdraw","PUT",undefined,
      row=>row.requestId===requestId&&row.status==="withdrawn");
    if(row)pendingKeys.current.delete(JSON.stringify([Number(row.bookId),row.scenario,row.purpose]));
    return row;
  }
  return <SponsoredAccessContext.Provider value={{requests,...status,busy,mutationError,reload,submitDemoRequest,withdrawDemoRequest,
    pendingFor:bookId=>requests.find(row=>row.bookId===String(bookId)&&row.status==="pending")??null}}>{children}</SponsoredAccessContext.Provider>;
}

export function SponsoredAccessProvider({children}){
  const {token}=useAuth();
  // Never assign old local demo applications to a user, or render another
  // account's requests while fetching a newly authenticated user's list.
  return token?<RemoteSponsoredAccess key={token} token={token}>{children}</RemoteSponsoredAccess>:
    <SponsoredAccessContext.Provider value={guest}>{children}</SponsoredAccessContext.Provider>;
}
export function useSponsoredAccess(){
  const context=useContext(SponsoredAccessContext);
  if(!context)throw new Error("useSponsoredAccess must be used inside SponsoredAccessProvider.");
  return context;
}
