import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {BookOpen} from "lucide-react";
import {useReadingProgress} from "../context-api/ReadingProgressContext";
import "./ReaderSync.css";

export function ReaderGate({bookId,children}){
  const sync=useReadingProgress();
  const [offline,setOffline]=useState(false);
  if(sync.source==="guest")return children("guest",null);
  if(offline)return children("offline",null);
  if(sync.loading)return <main className="kfa-reader kfa-reader-unavailable"><BookOpen size={36} aria-hidden="true"/><h1>Loading your saved reading position…</h1></main>;
  if(!sync.ready)return <main className="kfa-reader kfa-reader-unavailable"><BookOpen size={36} aria-hidden="true"/><h1>Reading sync unavailable</h1>
    <p>{sync.error}</p><div className="kfa-reader-sync-actions"><button type="button" onClick={sync.reload}>Try again</button><button type="button" onClick={()=>setOffline(true)}>Read without saving</button></div>
    <Link to="/free-books">Browse free e-books</Link></main>;
  const initial=sync.resumeState(bookId);
  return children("account",initial);
}

// The account snapshot contains only position/bookmarks. Device font/theme/
// speed/zoom are stored separately from the guest-reading history.
export function useSaveReading(mode,id,state,display,guestKey){
  const {queue,flush}=useReadingProgress();
  const stateKey=JSON.stringify(state);
  const displayKey=JSON.stringify(display);
  useEffect(()=>{
    if(mode==="account")queue(id,JSON.parse(stateKey));
    else if(mode==="guest"){
      try{localStorage.setItem(guestKey,JSON.stringify({...JSON.parse(stateKey),...JSON.parse(displayKey)}));}catch{}
    }
  },[mode,id,stateKey,displayKey,guestKey,queue]);
  useEffect(()=>{
    if(mode==="account"){
      try{localStorage.setItem(`kfa-reader-display-v1-${id}`,displayKey);}catch{}
    }
  },[mode,id,displayKey]);
  useEffect(()=>()=>{if(mode==="account")flush(id);},[mode,id,flush]);
}

export function ReaderSyncStatus({bookId,mode}){
  const sync=useReadingProgress();
  if(mode==="guest")return null;
  if(mode==="offline")return <p role="status" className="kfa-reader-sync-line">Reading without account sync. Changes in this session will not be saved.</p>;
  const status=sync.statuses[bookId];
  const phase=status?.phase;
  return <div className="kfa-reader-sync-line" role="status">
    {phase==="error"||phase==="conflict"?<>
      <span>{status.message} Your latest changes are not confirmed.</span>
      <button type="button" onClick={()=>phase==="conflict"?window.location.reload():sync.retry(bookId)}>{phase==="conflict"?"Reload saved position":"Retry sync"}</button>
    </>:phase==="pending"||phase==="saving"?"Saving reading position…":phase==="saved"||sync.records[bookId]?"Reading progress saved to your account.":"Preparing reading sync…"}
  </div>;
}
export function ReadingHistoryStatus(){
  const sync=useReadingProgress();
  if(sync.loading)return <p className="kfa-collection-status" role="status">Loading reading history…</p>;
  if(!sync.ready)return <div className="kfa-collection-error" role="alert"><span>{sync.error}</span><button type="button" onClick={sync.reload}>Retry</button></div>;
  const issues=Object.entries(sync.statuses).filter(([,status])=>status.phase==="error"||status.phase==="conflict");
  if(!issues.length)return Object.values(sync.statuses).some(status=>["pending","saving"].includes(status.phase))?<p className="kfa-collection-status" role="status">Saving recent reading changes…</p>:null;
  return <div className="kfa-collection-error" role="alert"><span>Some recent reading changes have not synced.</span>{issues.map(([id,status])=><button key={id} type="button" onClick={()=>status.phase==="conflict"?window.location.reload():sync.retry(id)}>{status.phase==="conflict"?"Reload saved progress":"Retry save"}</button>)}</div>;
}
