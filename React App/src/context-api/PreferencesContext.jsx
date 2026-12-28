import React,{createContext,useCallback,useContext,useEffect,useRef,useState} from "react";
import {useAuth} from "./AuthContext";
import {accountRequest,readable} from "./accountDataApi";

const PreferencesContext=createContext(null);
const KEY="kfa-preferences-v1";
export const DEFAULT_PREFERENCES=Object.freeze({theme:"light",fontSize:20,rate:1,notifyOrders:true,notifySponsored:true});
export const READER_THEMES=["light","sepia","dark"];
export const READER_FONT_SIZES=[16,18,20,22,24,26,28];
export const READER_RATES=[0.8,1,1.2,1.5];
function normalize(value){
  return {
    theme:READER_THEMES.includes(value?.theme)?value.theme:DEFAULT_PREFERENCES.theme,
    fontSize:READER_FONT_SIZES.includes(value?.fontSize)?value.fontSize:DEFAULT_PREFERENCES.fontSize,
    rate:READER_RATES.includes(value?.rate)?value.rate:DEFAULT_PREFERENCES.rate,
    notifyOrders:typeof value?.notifyOrders==="boolean"?value.notifyOrders:DEFAULT_PREFERENCES.notifyOrders,
    notifySponsored:typeof value?.notifySponsored==="boolean"?value.notifySponsored:DEFAULT_PREFERENCES.notifySponsored,
  };
}
function valid(value){
  const normalized=normalize(value);
  if(!value||Object.keys(value).length!==Object.keys(DEFAULT_PREFERENCES).length||
      Object.keys(DEFAULT_PREFERENCES).some(key=>value[key]!==normalized[key]))throw new Error("Invalid preference data");
  return normalized;
}
function record(payload){
  if(!payload||!Number.isSafeInteger(payload.revision)||payload.revision<0)throw new Error("Invalid preference revision");
  return {preferences:valid(payload.preferences),revision:payload.revision};
}
function loadGuest(){try{return normalize(JSON.parse(localStorage.getItem(KEY)));}catch{return {...DEFAULT_PREFERENCES};}}
function GuestPreferences({children}){
  const [preferences,setPreferences]=useState(loadGuest);
  const [storageAvailable,setStorageAvailable]=useState(true);
  useEffect(()=>{
    const sync=event=>{if(event.key===KEY||event.key===null)setPreferences(loadGuest());};
    window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync);
  },[]);
  const savePreferences=async value=>{
    const next=normalize(value);setPreferences(next);
    try{localStorage.setItem(KEY,JSON.stringify(next));setStorageAvailable(true);return true;}
    catch{setStorageAvailable(false);return false;}
  };
  return <PreferencesContext.Provider value={{preferences,source:"guest",ready:true,loading:false,saving:false,
    error:"",saveError:"",conflict:false,reload:()=>{},savePreferences,storageAvailable}}>{children}</PreferencesContext.Provider>;
}

function AccountPreferences({token,children}){
  const [snapshot,setSnapshot]=useState({preferences:{...DEFAULT_PREFERENCES},revision:0});
  const [status,setStatus]=useState({ready:false,loading:true,error:""});
  const [saving,setSaving]=useState(false);
  const [saveError,setSaveError]=useState("");
  const [conflict,setConflict]=useState(false);
  const current=useRef(snapshot),sessionRef=useRef(null),busy=useRef(false),ready=useRef(false);
  const apply=useCallback(next=>{current.current=next;setSnapshot(next);},[]);
  const reload=useCallback(async()=>{
    const session=sessionRef.current;
    if(!session||session.signal.aborted||busy.current)return;
    busy.current=true;ready.current=false;setStatus({ready:false,loading:true,error:""});
    setSaveError("");setConflict(false);
    try{
      const next=record(await accountRequest(token,session,"/settings"));
      if(!session.signal.aborted){apply(next);ready.current=true;setStatus({ready:true,loading:false,error:""});}
    }catch(e){
      if(!session.signal.aborted){setStatus({ready:false,loading:false,error:readable(e)});if(e.status===401)apply({preferences:{...DEFAULT_PREFERENCES},revision:0});}
    }finally{if(!session.signal.aborted)busy.current=false;}
  },[token,apply]);
  useEffect(()=>{
    const session=new AbortController();sessionRef.current=session;busy.current=false;ready.current=false;
    reload();return()=>session.abort();
  },[reload]);

  async function savePreferences(value){
    const session=sessionRef.current;
    if(!session||session.signal.aborted||!ready.current||busy.current||conflict)return false;
    busy.current=true;setSaving(true);setSaveError("");
    try{
      const preferences=valid(value);
      const next=record(await accountRequest(token,session,"/settings",{preferences,revision:current.current.revision}));
      if(Object.keys(DEFAULT_PREFERENCES).some(key=>next.preferences[key]!==preferences[key]))throw new Error("Unexpected saved preferences");
      if(session.signal.aborted)return false;
      apply(next);return true;
    }catch(e){
      if(!session.signal.aborted){
        setSaveError(readable(e));setConflict(e.status===409);
        if(e.status===401){ready.current=false;setStatus({ready:false,loading:false,error:readable(e)});apply({preferences:{...DEFAULT_PREFERENCES},revision:0});}
      }
      return false;
    }finally{if(!session.signal.aborted){busy.current=false;setSaving(false);}}
  }
  return <PreferencesContext.Provider value={{...snapshot,...status,saving,saveError,conflict,reload,savePreferences,
    source:"account",storageAvailable:status.ready}}>{children}</PreferencesContext.Provider>;
}
export function PreferencesProvider({children}){
  const {token}=useAuth();
  // Retain guest choices locally without assigning them to an account.
  return token?<AccountPreferences key={token} token={token}>{children}</AccountPreferences>:<GuestPreferences>{children}</GuestPreferences>;
}
export function usePreferences(){
  const context=useContext(PreferencesContext);
  if(!context)throw new Error("usePreferences must be used inside PreferencesProvider.");
  return context;
}
