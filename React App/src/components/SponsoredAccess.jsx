import React,{useState} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {ArrowRight,BookOpen,CheckCircle2,Clock3,HandHeart,Info,ShieldCheck} from "lucide-react";
import {useAuth} from "../context-api/AuthContext";
import {useSponsoredAccess} from "../context-api/SponsoredAccessContext";
import {sponsoredBooks,findSponsoredBook,demoScenarios,demoPurposes,scenarioLabel,purposeLabel} from "../data/sponsoredAccess";
import {CatalogueCover} from "./BookCard";
import {AccountPage} from "./AccountUI";
import {CommercePage,BackLink} from "./CommerceUI";
import "./SponsoredAccess.css";

const formatDate=new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"short",day:"numeric"});
const demoNote="This is a portfolio demonstration, not a real financial-assistance application. Demo review decisions are simulated. No sponsor funding, real eligibility verification or premium book access is provided.";

function MissionNotice(){
  return <section className="kfa-sponsor-mission">
    <div className="kfa-sponsor-mission-icon"><HandHeart size={28} strokeWidth={1.6} aria-hidden="true"/></div>
    <div><h2>Making knowledge more accessible</h2>
      <p>Our planned program would help readers with limited resources access licensed e-books after an eligibility review, subject to available sponsorship funds.</p>
    </div>
  </section>;
}

function BookPreview({book}){
  return book ? <div className="kfa-sponsor-preview">
    <Link to={`/books/${book.id}`} className="kfa-sponsor-cover" aria-label={`Book details for ${book.title}`}><CatalogueCover key={book.id} book={book} className="w-full"/></Link>
    <div><h3>{book.title}</h3><p>{book.author}</p><span>Premium e-book · Demo request</span></div>
  </div> : null;
}

function RequestForm({book}){
  const {pendingFor,submitDemoRequest,ready,loading,busy}=useSponsoredAccess();
  const [scenario,setScenario]=useState("");
  const [purpose,setPurpose]=useState("");
  const [consent,setConsent]=useState(false);
  const [message,setMessage]=useState("");
  const pending=pendingFor(book.id);

  async function submit(event){
    event.preventDefault();
    if(!scenario||!purpose||!consent||pending||!ready||loading||busy) return;
    const result=await submitDemoRequest({bookId:book.id,scenario,purpose,consented:consent});
    if(result?.status==="pending"){
      setScenario("");setPurpose("");setConsent(false);
      setMessage("Demo request saved. It appears in your requests below.");
    }
  }

  if(pending) return <section className="kfa-sponsor-pending" aria-label="Pending demo request">
    <Clock3 size={24} aria-hidden="true"/>
    <div><h3>{message ? "Demo request saved" : "Demo request already pending"}</h3><p role="status">{message ? "It appears in your requests below." : "A demonstration request for this e-book is saved below. You can withdraw it before creating another."}</p></div>
  </section>;

  return <form className="kfa-sponsor-form" onSubmit={submit}>
    <div className="kfa-sponsor-field">
      <label htmlFor="kfa-sponsor-scenario">Fictional applicant scenario</label>
      <select id="kfa-sponsor-scenario" required disabled={!ready||busy||loading} value={scenario} onChange={event=>setScenario(event.target.value)}>
        <option value="" disabled>Select an example scenario</option>
        {demoScenarios.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </div>
    <div className="kfa-sponsor-field">
      <label htmlFor="kfa-sponsor-purpose">Learning goal</label>
      <select id="kfa-sponsor-purpose" required disabled={!ready||busy||loading} value={purpose} onChange={event=>setPurpose(event.target.value)}>
        <option value="" disabled>Select an example learning goal</option>
        {demoPurposes.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </div>
    <div className="kfa-sponsor-privacy"><ShieldCheck size={18} aria-hidden="true"/><p>Choose fictional examples only. No personal background, income details, documents or payment information are needed.</p></div>
    <label className="kfa-sponsor-consent"><input type="checkbox" required disabled={!ready||busy||loading} checked={consent} onChange={event=>setConsent(event.target.checked)}/><span>I understand this is a demonstration, not an application for real financial assistance or book access.</span></label>
    <button type="submit" disabled={!scenario||!purpose||!consent||!ready||busy||loading} className="kfa-commerce-primary kfa-commerce-block">
      {busy?"Saving request…":"Submit demo request"} <ArrowRight size={18} aria-hidden="true"/>
    </button>
  </form>;
}

function DemoRequests(){
  const {requests,withdrawDemoRequest,ready,loading,busy}=useSponsoredAccess();
  return <section className="kfa-sponsor-requests" aria-labelledby="demo-requests-heading">
    <div className="kfa-sponsor-requests-heading"><h2 id="demo-requests-heading">My demo requests</h2>{(ready||requests.length>0)&&<span>{requests.length} {requests.length===1?"request":"requests"}</span>}</div>
    {requests.length===0 ? ready&&!loading?<div className="kfa-sponsor-empty"><Clock3 size={24} aria-hidden="true"/><p>No demo requests yet. Choose a premium e-book above to try the process.</p></div>:null :
      <div className="kfa-sponsor-request-list">
        {requests.map(request=>{
          const book=findSponsoredBook(request.bookId);
          const pending=request.status==="pending";
          const approved=request.status==="demo_approved";
          const declined=request.status==="demo_declined";
          const label=pending?"Pending demo review":approved?"Demo approved":declined?"Demo declined":"Withdrawn";
          return <article key={request.requestId} className="kfa-sponsor-request-card">
            <header>
              <div><span className="kfa-sponsor-request-date">{formatDate.format(new Date(request.createdAt))}</span><h3>{request.bookTitle??book?.title??"Premium e-book"}</h3><span className="kfa-sponsor-request-id">{request.requestId}</span></div>
              <span className={`kfa-sponsor-status ${pending?"kfa-sponsor-status-pending":approved?"kfa-sponsor-status-approved":declined?"kfa-sponsor-status-declined":"kfa-sponsor-status-withdrawn"}`}>{pending?<Clock3 size={14} aria-hidden="true"/>:<CheckCircle2 size={14} aria-hidden="true"/>}{label}</span>
            </header>
            <dl><div><dt>Fictional scenario</dt><dd>{scenarioLabel(request.scenario)}</dd></div><div><dt>Learning goal</dt><dd>{purposeLabel(request.purpose)}</dd></div></dl>
            {(approved||declined)&&<div className="kfa-sponsor-request-footer"><span>Simulated decision on {formatDate.format(new Date(request.reviewedAt))}. No funding or e-book access is granted.</span></div>}
            {pending&&<div className="kfa-sponsor-request-footer"><span>No real review is taking place.</span>
              <button type="button" disabled={!ready||loading||busy} onClick={()=>withdrawDemoRequest(request.requestId)} aria-label={`Withdraw demo request for ${book?.title??"this book"}`}>Withdraw request</button>
            </div>}
          </article>;
        })}
      </div>}
  </section>;
}

export default function SponsoredAccess(){
  const {token}=useAuth();
  const {ready,loading,error,mutationError,busy,reload}=useSponsoredAccess();
  const [params,setParams]=useSearchParams();
  const book=findSponsoredBook(params.get("book"))??sponsoredBooks[0]??null;
  const title="Sponsored Access";
  const description="Explore a more affordable path to learning.";
  const note="Demo requests are saved to your individual MongoDB account. All pending and up to 50 recent closed requests are shown. Only choose fictional examples.";

  const contents=<>
    <MissionNotice/>
    <div className="kfa-sponsor-notice"><Info size={19} aria-hidden="true"/><p>{demoNote}</p></div>
    {token&&loading&&<p className="kfa-sponsor-sync" role="status">Loading your sponsored access requests…</p>}
    {token&&error&&<div className="kfa-sponsor-sync" role="alert"><span>{error}</span><button type="button" disabled={busy} onClick={reload}>Retry</button></div>}
    {token&&mutationError&&<p className="kfa-sponsor-sync" role="alert">{mutationError}</p>}
    <section className="kfa-sponsor-panel" aria-labelledby="sponsor-form-heading">
      <h2 id="sponsor-form-heading">{token?"New demo request":"Try a sponsored access request"}</h2>
      <div className="kfa-sponsor-field">
        <label htmlFor="kfa-sponsored-book">Choose a premium e-book</label>
        <select id="kfa-sponsored-book" value={book?String(book.id):""} disabled={!book||busy} onChange={event=>setParams({book:event.target.value})}>
          {!book&&<option value="">No premium e-books available</option>}
          {sponsoredBooks.map(item=><option key={item.id} value={String(item.id)}>{item.title} — {item.author}</option>)}
        </select>
      </div>
      <BookPreview book={book}/>
      {token&&book ? <RequestForm book={book} key={book.id}/> : !token ? <div className="kfa-sponsor-guest">
        <p>Sign in using your existing account, then open Sponsored Access from your Profile to try the fictional request form.</p>
        <Link to="/login" className="kfa-commerce-primary">Sign in to try demo <ArrowRight size={17} aria-hidden="true"/></Link>
      </div> : <p className="kfa-sponsor-empty">No premium demo titles are available.</p>}
    </section>
    {token&&<DemoRequests/>}
    <section className="kfa-sponsor-free-books"><BookOpen size={19} strokeWidth={1.7} aria-hidden="true"/><div><strong>Start reading for free today</strong><p>Our free collection is available without a sponsored access request.</p></div><Link to="/free-books" className="kfa-account-link">Browse free e-books <ArrowRight size={15} aria-hidden="true"/></Link></section>
  </>;

  return token?<AccountPage title={title} description={description} deviceNote={note}>{contents}</AccountPage>:
    <CommercePage><BackLink/><div className="kfa-commerce-heading"><h1>{title}</h1><p>{description}</p></div><div className="kfa-sponsor-public">{contents}</div></CommercePage>;
}
