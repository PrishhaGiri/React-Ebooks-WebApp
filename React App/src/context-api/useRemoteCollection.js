import { useCallback,useEffect,useRef,useState } from "react";

const API=(import.meta.env.VITE_API_URL||"http://localhost:4001").replace(/\/$/,"");
class RequestError extends Error {
  constructor(message,status){super(message);this.status=status;}
}

async function request(token,kind,session,method="GET",id){
  const controller=new AbortController();
  const stop=()=>controller.abort();
  if(session.signal.aborted)stop();
  else session.signal.addEventListener("abort",stop,{once:true});
  const timer=setTimeout(stop,10000);
  try{
    const res=await fetch(`${API}/collections/${kind}${id?"/"+encodeURIComponent(id):""}`,{
      method,headers:{Authorization:`Bearer ${token}`},signal:controller.signal,cache:"no-store",
    });
    const payload=await res.json().catch(()=>null);
    if(!res.ok)throw new RequestError(res.status===401?"Your session is no longer valid. Sign out and sign in again.":payload?.message||"Unable to sync your collection.",res.status);
    return payload;
  }finally{clearTimeout(timer);session.signal.removeEventListener("abort",stop);}
}
const readable = error => error instanceof RequestError ? error.message : "Could not reach the saved collection service. Check your backend and try again.";

// The parent keys the signed-in provider by token so account A cannot
// render account B's confirmed IDs, even before async effects run.
export function useRemoteCollection(token,kind,validateIds){
  const [ids,setIds]=useState([]);
  const idsRef=useRef([]);
  const [loading,setLoading]=useState(true);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState("");
  const [mutationError,setMutationError]=useState("");
  const [pending,setPending]=useState([]);
  const pendingRef=useRef(new Set());
  const readyRef=useRef(false);
  const loadingRef=useRef(false);
  const sessionRef=useRef(null);
  const updateIds=useCallback(value=>{idsRef.current=value;setIds(value);},[]);
  const retry=useCallback(async()=>{
    const session=sessionRef.current;
    if(!session||session.signal.aborted||loadingRef.current||pendingRef.current.size)return;
    loadingRef.current=true;readyRef.current=false;
    setLoading(true);setReady(false);setError("");setMutationError("");
    try{
      const payload=await request(token,kind,session);
      if(!Array.isArray(payload?.bookIds)||payload.bookIds.some(id=>!Number.isSafeInteger(id)||id<1))throw new Error("Invalid collection response");
      if(!session.signal.aborted){
        updateIds(validateIds(payload.bookIds));
        readyRef.current=true;setReady(true);
      }
    }catch(err){
      if(!session.signal.aborted){setError(readable(err));if(err?.status===401)updateIds([]);}
    }finally{
      if(!session.signal.aborted){loadingRef.current=false;setLoading(false);}
    }
  },[token,kind,validateIds,updateIds]);

  useEffect(()=>{
    const session=new AbortController();
    sessionRef.current=session;loadingRef.current=false;readyRef.current=false;
    retry();
    const focus=()=>{if(!loadingRef.current&&!pendingRef.current.size)retry();};
    window.addEventListener("focus",focus);
    return()=>{session.abort();window.removeEventListener("focus",focus);};
  },[retry]);

  const setSaved=useCallback(async(rawId,desired)=>{
    const id=String(rawId),session=sessionRef.current;
    if(!session||session.signal.aborted||!readyRef.current||pendingRef.current.has(id)||!validateIds([id]).length)return;
    pendingRef.current.add(id);setPending([...pendingRef.current]);setMutationError("");
    try{
      const payload=await request(token,kind,session,desired?"PUT":"DELETE",id);
      if(payload?.bookId!==Number(id)||payload.saved!==desired)throw new Error("Invalid mutation response");
      if(!session.signal.aborted){
        // Only update a confirmed save, avoiding stale whole-list responses.
        const next=desired?[id,...idsRef.current.filter(item=>item!==id)]:idsRef.current.filter(item=>item!==id);
        updateIds(next);
      }
    }catch(err){
      if(!session.signal.aborted){
        setMutationError(readable(err));
        // A lost response may still have reached the database; reload before
        // allowing more edits, so a retry never blindly toggles stale state.
        readyRef.current=false;setReady(false);setError("Reload this collection before making another change.");
        if(err?.status===401)updateIds([]);
      }
    }finally{
      if(!session.signal.aborted){
        pendingRef.current.delete(id);setPending([...pendingRef.current]);
      }
    }
  },[token,kind,validateIds,updateIds]);

  return {
    ids,loading,ready,error,mutationError,pending,retry,
    isBusy:id=>!ready||loading||pending.includes(String(id)),
    toggle:id=>setSaved(id,!idsRef.current.includes(String(id))),
    remove:id=>setSaved(id,false),
    dismissError:()=>setMutationError(""),
    storageAvailable:ready,
    source:"account",
  };
}
