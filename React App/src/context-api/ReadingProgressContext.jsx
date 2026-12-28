import React,{createContext,useContext,useEffect,useCallback,useRef,useState} from "react";
import {useAuth} from "./AuthContext";
const API=(import.meta.env.VITE_API_URL||"http://localhost:4001").replace(/\/$/,"");
const ProgressContext=createContext(null);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class SyncError extends Error{constructor(message,status){super(message);this.status=status;}}
async function request(token,path,options={}){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),10000);
  const abort=()=>controller.abort();
  const signal=options.signal;
  if(signal?.aborted)abort();
  else signal?.addEventListener("abort",abort,{once:true});
  try{
    const res=await fetch(`${API}/reading${path}`,{
      ...options,signal:controller.signal,cache:"no-store",headers:{Authorization:`Bearer ${token}`,...(options.body?{"Content-Type":"application/json"}:{})},
    });
    const data=await res.json().catch(()=>null);
    if(!res.ok)throw new SyncError(data?.message||"Could not sync reading progress.",res.status);
    return data;
  }finally{clearTimeout(timer);signal?.removeEventListener("abort",abort);}
}
function validRecord(row){
  return row&&Number.isSafeInteger(row.bookId)&&[6,7,8,9,10].includes(row.bookId)&&
    Number.isSafeInteger(row.revision)&&row.revision>=1&&row.state&&typeof row.state==="object"&&
    row.kind===(row.bookId===10?"pdf":"text");
}
const guest={source:"guest",ready:true,loading:false,records:{},statuses:{},queue:()=>{},flush:()=>{},retry:()=>{},reload:()=>{}};

function AccountProgress({token,children}){
  const [records,setRecords]=useState({});
  const current=useRef({});
  const [statuses,setStatuses]=useState({});
  const [load,setLoad]=useState({ready:false,loading:true,error:""});
  const ready=useRef(false),active=useRef(false),jobs=useRef(new Map()),session=useRef(null);
  const setStatus=useCallback((id,status)=>{if(active.current)setStatuses(previous=>({...previous,[id]:status}));},[]);
  const updateRecord=useCallback(record=>{
    current.current={...current.current,[record.bookId]:record};
    if(active.current)setRecords(current.current);
  },[]);
  const reload=useCallback(async()=>{
    if(!active.current||ready.current)return;
    session.current?.abort();
    const loadSession=new AbortController();session.current=loadSession;
    setLoad({ready:false,loading:true,error:""});
    try{
      const data=await request(token,"",{signal:loadSession.signal});
      if(!Array.isArray(data?.records)||!data.records.every(validRecord)||new Set(data.records.map(row=>row.bookId)).size!==data.records.length)throw new Error("Bad response");
      if(!loadSession.signal.aborted&&active.current){
        current.current=Object.fromEntries(data.records.map(row=>[row.bookId,row]));
        setRecords(current.current);ready.current=true;setLoad({ready:true,loading:false,error:""});
      }
    }catch(error){
      if(!loadSession.signal.aborted&&active.current)setLoad({ready:false,loading:false,error:error?.message||"Unable to load reading history."});
    }
  },[token]);

  const flush=useCallback(async(id)=>{
    const job=jobs.current.get(String(id));
    if(!job||!ready.current||job.inFlight||job.error||job.conflict)return;
    clearTimeout(job.timer);job.timer=null;
    const desired=job.desired;
    const previous=current.current[id];
    if(previous&&same(previous.state,desired)){setStatus(id,{phase:"saved"});return;}
    job.inFlight=true;
    setStatus(id,{phase:"saving"});
    try{
      const record=await request(token,`/${id}`,{method:"PUT",body:JSON.stringify({state:desired,revision:previous?.revision||0}),keepalive:true});
      if(!validRecord(record)||record.bookId!==Number(id))throw new Error("Bad response");
      if(!active.current)return;
      updateRecord(record);
      job.inFlight=false;
      if(!same(job.desired,desired)){
        setStatus(id,{phase:"pending"});
        job.timer=setTimeout(()=>flush(id),300);
      }else setStatus(id,{phase:"saved"});
    }catch(error){
      if(!active.current)return;
      job.inFlight=false;job.error=true;
      job.conflict=error?.status===409;
      setStatus(id,{phase:job.conflict?"conflict":"error",message:error?.message||"Reading changes not synced."});
    }
  },[token,setStatus,updateRecord]);
  const queue=useCallback((rawId,state)=>{
    if(!ready.current||!active.current)return;
    const id=String(rawId);
    let job=jobs.current.get(id);
    if(!job){job={desired:null,inFlight:false,error:false,conflict:false,timer:null};jobs.current.set(id,job);}
    if(same(job.desired,state))return;
    job.desired=state;
    if(job.error||job.conflict)return;
    clearTimeout(job.timer);
    if(!job.inFlight){
      if(current.current[id]&&same(current.current[id].state,state)){setStatus(id,{phase:"saved"});return;}
      setStatus(id,{phase:"pending"});
      job.timer=setTimeout(()=>flush(id),450);
    }
  },[flush,setStatus]);
  const retry=useCallback(id=>{
    const job=jobs.current.get(String(id));
    if(!job||job.conflict)return;
    job.error=false;
    flush(String(id));
  },[flush]);

  useEffect(()=>{
    active.current=true;ready.current=false;
    reload();
    const persist=()=>{for(const [id] of jobs.current)flush(id);};
    const onVisibility=()=>{if(document.visibilityState==="hidden")persist();};
    window.addEventListener("pagehide",persist);
    document.addEventListener("visibilitychange",onVisibility);
    return()=>{
      // Best-effort flush of already queued changes with the old session;
      // subsequent account loads never read this provider's in-memory state.
      persist();
      active.current=false;ready.current=false;session.current?.abort();
      for(const job of jobs.current.values())clearTimeout(job.timer);
      window.removeEventListener("pagehide",persist);
      document.removeEventListener("visibilitychange",onVisibility);
    };
  },[reload,flush]);
  return <ProgressContext.Provider value={{source:"account",...load,records,statuses,queue,flush,retry,reload,resumeState:id=>jobs.current.get(String(id))?.desired??current.current[id]?.state??{}}}>{children}</ProgressContext.Provider>;
}

export function ReadingProgressProvider({children}){
  const {token}=useAuth();
  return token?<AccountProgress key={token} token={token}>{children}</AccountProgress>:<ProgressContext.Provider value={guest}>{children}</ProgressContext.Provider>;
}
export function useReadingProgress(){
  const context=useContext(ProgressContext);
  if(!context)throw new Error("Missing reading progress provider");
  return context;
}
