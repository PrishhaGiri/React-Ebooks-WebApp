import React,{useCallback,useEffect,useRef,useState} from "react";
import {Link,Navigate} from "react-router-dom";
import {UsersRound,BookOpen,ShoppingBag,HandHeart,RefreshCw,ShieldCheck,ChevronLeft,ChevronRight,CheckCircle2,XCircle,Clock3} from "lucide-react";
import {useAuth} from "../context-api/AuthContext";
import {accountRequest,readable} from "../context-api/accountDataApi";
import {formatCad} from "../context-api/CartContext";
import {scenarioLabel,purposeLabel} from "../data/sponsoredAccess";
import {CommercePage,BackLink} from "./CommerceUI";
import "./AdminDashboard.css";
const FILTERS=[["pending","Pending"],["demo_approved","Demo approved"],["demo_declined","Demo declined"],["withdrawn","Withdrawn"],["all","All requests"]];
const LABELS=Object.fromEntries(FILTERS);
const metric=(value)=>Number.isSafeInteger(value)&&value>=0;
const fields=["accounts","freeBooks","premiumBooks","orderCount","demoTotalCents","pending","approved","declined","withdrawn"];
const formatDate=new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"short",day:"numeric"});
function validated(data,status,page){
  if(!data||!data.summary||!fields.every(key=>metric(data.summary[key]))||!Array.isArray(data.requests)||
    !metric(data.total)||data.page!==page||data.status!==status||data.limit!==20||data.requests.length>20||
    data.requests.some(row=>!/^DEMO-SA-[A-F0-9]{32}$/.test(row.requestId)||!Object.hasOwn(LABELS,row.status)||row.status==="all"||
      typeof row.bookTitle!=="string"||!scenarioLabel(row.scenario)||!purposeLabel(row.purpose)||!Number.isFinite(Date.parse(row.createdAt))))throw new Error("Invalid administrator response");
  return data;
}
function Metric({label,value,detail,Icon}){
  return <div className="kfa-admin-metric"><div className="kfa-admin-metric-icon"><Icon size={21} strokeWidth={1.7} aria-hidden="true"/></div>
    <span>{label}</span><strong>{value.toLocaleString("en-CA")}</strong>{detail&&<p>{detail}</p>}</div>;
}
function RequestCard({row,busy,confirmation,setConfirmation,onReview}){
  const pending=row.status==="pending",selected=confirmation?.id===row.requestId;
  return <article className="kfa-admin-request">
    <header><div><h3>{row.bookTitle}</h3><span>{formatDate.format(new Date(row.createdAt))}</span><span className="kfa-admin-id">{row.requestId}</span></div>
      <span className={`kfa-admin-status kfa-admin-${row.status}`}>{pending?<Clock3 size={14}/>:row.status==="demo_approved"?<CheckCircle2 size={14}/>:row.status==="demo_declined"?<XCircle size={14}/>:null}{LABELS[row.status]}</span></header>
    <dl><div><dt>Fictional scenario</dt><dd>{scenarioLabel(row.scenario)}</dd></div><div><dt>Learning goal</dt><dd>{purposeLabel(row.purpose)}</dd></div></dl>
    {pending&&(selected?<div className="kfa-admin-confirm">
      <p>Confirm simulated {confirmation.decision==="demo_approved"?"approval":"decline"}? No funds or book access will be granted.</p>
      <div className="kfa-admin-actions"><button type="button" disabled={busy} className="kfa-admin-secondary" onClick={()=>setConfirmation(null)}>Cancel</button>
      <button type="button" disabled={busy} className="kfa-commerce-primary" onClick={()=>onReview(row.requestId,confirmation.decision)}>{busy?"Saving…":"Confirm demo decision"}</button></div>
    </div>:<div className="kfa-admin-actions"><button type="button" disabled={busy} className="kfa-admin-secondary" onClick={()=>setConfirmation({id:row.requestId,decision:"demo_declined"})}>Decline (demo)</button>
      <button type="button" disabled={busy} className="kfa-commerce-primary" onClick={()=>setConfirmation({id:row.requestId,decision:"demo_approved"})}>Approve (demo)</button></div>)}
  </article>;
}
function Dashboard({token}){
  const [status,setStatus]=useState("pending"),[page,setPage]=useState(1);
  const [state,setState]=useState({data:null,loading:true,error:"",forbidden:false});
  const [confirmation,setConfirmation]=useState(null),[busy,setBusy]=useState(false),[reviewError,setReviewError]=useState(""),[notice,setNotice]=useState("");
  const sessionRef=useRef(null),sequence=useRef(0),reviewing=useRef(false);
  const reload=useCallback(async(clear=true)=>{
    const session=sessionRef.current;
    if(!session||session.signal.aborted||reviewing.current)return;
    const version=++sequence.current;
    if(clear){setNotice("");setReviewError("");}
    setState(previous=>({...previous,loading:true,error:""}));
    try{
      const payload=validated(await accountRequest(token,session,`/admin/dashboard?status=${encodeURIComponent(status)}&page=${page}`),status,page);
      if(!session.signal.aborted&&version===sequence.current)setState({data:payload,loading:false,error:"",forbidden:false});
    }catch(error){
      if(!session.signal.aborted&&version===sequence.current)setState({data:null,loading:false,error:readable(error),forbidden:error.status===403});
    }
  },[token,status,page]);
  useEffect(()=>{
    const session=new AbortController();sessionRef.current=session;reviewing.current=false;
    setConfirmation(null);reload();
    return()=>session.abort();
  },[reload]);

  async function review(id,decision){
    const session=sessionRef.current;
    if(!session||session.signal.aborted||reviewing.current||state.loading||state.forbidden)return;
    reviewing.current=true;setBusy(true);setReviewError("");setNotice("");
    try{
      const result=await accountRequest(token,session,`/admin/sponsored/${encodeURIComponent(id)}/review`,{decision});
      if(result?.request?.requestId!==id||result.request.status!==decision)throw new Error("Unexpected review response");
      if(!session.signal.aborted){setConfirmation(null);setNotice(decision==="demo_approved"?"Demo approval saved.":"Demo decline saved.");}
    }catch(error){
      if(!session.signal.aborted){setReviewError(readable(error)+" Check the refreshed request list before retrying.");setConfirmation(null);}
    }finally{
      if(!session.signal.aborted){reviewing.current=false;setBusy(false);reload(false);}
    }
  }
  const data=state.data,summary=data?.summary,totalPages=data?Math.max(1,Math.ceil(data.total/data.limit)):1;
  const currentResults=data?.status===status&&data?.page===page;
  return <CommercePage>
    <BackLink to="/profile">Back to My Profile</BackLink>
    <div className="kfa-admin-heading kfa-commerce-heading"><div><h1>Admin Dashboard</h1><p>Catalogue activity and simulated sponsored access reviews.</p></div>
      {!state.forbidden&&<button type="button" className="kfa-admin-secondary" disabled={busy||state.loading} onClick={()=>reload()}><RefreshCw size={16} aria-hidden="true"/> Refresh</button>}</div>
    {state.forbidden?<section className="kfa-commerce-empty"><ShieldCheck size={36} aria-hidden="true"/><h2>Administrator access required</h2><p>This page is only available to authorized administrator accounts.</p><Link to="/profile" className="kfa-commerce-primary">Back to profile</Link></section>:
    <>
      {state.error&&<div className="kfa-admin-alert" role="alert"><span>{state.error}</span><button type="button" onClick={()=>reload()}>Retry</button></div>}
      {state.loading&&<p role="status" className="kfa-admin-sync">Loading administrator data…</p>}
      {summary&&<>
        <div className="kfa-admin-metrics">
          <Metric label="Registered accounts" value={summary.accounts} Icon={UsersRound}/>
          <Metric label="Catalogue titles" value={summary.freeBooks+summary.premiumBooks} detail={`${summary.freeBooks} free · ${summary.premiumBooks} premium`} Icon={BookOpen}/>
          <Metric label="Demo orders" value={summary.orderCount} detail={`${formatCad(summary.demoTotalCents)} simulated total`} Icon={ShoppingBag}/>
          <Metric label="Pending requests" value={summary.pending} detail={`${summary.approved} demo approved · ${summary.declined} demo declined`} Icon={HandHeart}/>
        </div>
        <div className="kfa-admin-demo"><ShieldCheck size={19} aria-hidden="true"/><p>Portfolio demo only. Simulated order totals are not revenue. Review decisions do not grant funding or premium e-books.</p></div>
        <section className="kfa-admin-panel" aria-labelledby="reviews-heading">
          <div className="kfa-admin-panel-header"><div><h2 id="reviews-heading">Sponsored access requests</h2><p>Review fictional applications using simulated decisions.</p></div>
            <label className="kfa-admin-filter">Status<select aria-label="Filter requests" value={status} disabled={busy} onChange={event=>{setStatus(event.target.value);setPage(1);}}>{FILTERS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>
          {notice&&<p className="kfa-admin-success" role="status">{notice}</p>}
          {reviewError&&<p className="kfa-admin-alert" role="alert">{reviewError}</p>}
          {currentResults&&!state.loading&&(data.requests.length?<div className="kfa-admin-list">{data.requests.map(row=><RequestCard key={row.requestId} row={row} busy={busy} confirmation={confirmation} setConfirmation={setConfirmation} onReview={review}/>)}</div>:
            <div className="kfa-admin-empty"><HandHeart size={26}/><p>No requests match this filter.</p></div>)}
          {currentResults&&<div className="kfa-admin-pagination"><span>{data.total} {data.total===1?"request":"requests"} · Page {page} of {Math.max(page,totalPages)}</span><div><button type="button" className="kfa-admin-secondary" disabled={page<=1||busy||state.loading} onClick={()=>setPage(n=>n-1)}><ChevronLeft size={16}/> Previous</button><button type="button" className="kfa-admin-secondary" disabled={page>=totalPages||page>=5000||busy||state.loading} onClick={()=>setPage(n=>n+1)}>Next <ChevronRight size={16}/></button></div></div>}
        </section>
      </>}
    </>}
  </CommercePage>;
}
export default function AdminDashboard(){
  const {token}=useAuth();
  return token?<Dashboard key={token} token={token}/>:<Navigate to="/login" replace/>;
}
