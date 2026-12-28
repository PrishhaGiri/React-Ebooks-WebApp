import React,{useEffect,useState} from "react";
import {NavLink} from "react-router-dom";
import {ShieldCheck} from "lucide-react";
import {useAuth} from "../context-api/AuthContext";
import {accountRequest} from "../context-api/accountDataApi";

function CheckedLink({token}){
  const [allowed,setAllowed]=useState(false);
  useEffect(()=>{
    const session=new AbortController();
    accountRequest(token,session,"/admin/access").then(payload=>{
      if(!session.signal.aborted)setAllowed(payload?.isAdmin===true);
    }).catch(()=>{if(!session.signal.aborted)setAllowed(false);});
    return()=>session.abort();
  },[token]);
  if(!allowed)return null;
  return <NavLink to="/admin" className={({isActive})=>isActive?"kfa-account-nav-active":undefined}><ShieldCheck size={18} aria-hidden="true"/> Admin dashboard</NavLink>;
}
export default function AdminNavLink(){
  const {token}=useAuth();
  return token?<CheckedLink key={token} token={token}/>:null;
}
