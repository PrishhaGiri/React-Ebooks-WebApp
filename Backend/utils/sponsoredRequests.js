import {randomUUID} from "node:crypto";

export const SCENARIOS=Object.freeze(["student-budget","career-transition","limited-budget","independent-learning"]);
export const PURPOSES=Object.freeze(["education","career","personal","general"]);
export const WITHDRAWN_LIMIT=50; // Kept for compatibility: recent closed requests.
export const CLOSED_STATUSES=Object.freeze(["withdrawn","demo_approved","demo_declined"]);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REQUEST_ID=/^DEMO-SA-[A-F0-9]{32}$/;
const fields=["clientRequestId","bookId","scenario","purpose","consented"];
export class SponsoredError extends Error{
  constructor(status,message){super(message);this.status=status;}
}
function owner(userId){
  if(typeof userId!=="string"||!/^[a-f0-9]{24}$/i.test(userId))throw new SponsoredError(401,"Sign in first.");
  return {userId};
}
export function parseSubmission(body){
  if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==fields.length||
    !fields.every(key=>Object.hasOwn(body,key))||typeof body.clientRequestId!=="string"||
    !UUID.test(body.clientRequestId)||!Number.isSafeInteger(body.bookId)||body.bookId<1||
    !SCENARIOS.includes(body.scenario)||!PURPOSES.includes(body.purpose)||body.consented!==true){
    throw new SponsoredError(400,"Choose a premium title, fictional scenario and learning goal, and confirm the demo notice.");
  }
  return {clientRequestId:body.clientRequestId.toLowerCase(),bookId:body.bookId,scenario:body.scenario,purpose:body.purpose};
}
export function publicRequest(row){
  return {requestId:row.requestId,bookId:String(row.bookId),bookTitle:row.bookTitle,scenario:row.scenario,purpose:row.purpose,
    status:row.status,createdAt:new Date(row.createdAt).toISOString(),withdrawnAt:row.withdrawnAt?new Date(row.withdrawnAt).toISOString():null,reviewedAt:row.reviewedAt?new Date(row.reviewedAt).toISOString():null};
}
function replay(row,input){
  if(row.bookId!==input.bookId||row.scenario!==input.scenario||row.purpose!==input.purpose)
    throw new SponsoredError(409,"This request identifier was already used for another application.");
  return {request:publicRequest(row),replayed:true};
}
export function createSponsoredService({repository,findPremium,now=()=>new Date(),makeId=()=>`DEMO-SA-${randomUUID().replace(/-/g,"").toUpperCase()}`}){
  return {
    async list(userId){
      const scope=owner(userId);
      const [active,closed]=await Promise.all([
        repository.list({...scope,status:"pending"}),
        repository.list({...scope,status:{$in:CLOSED_STATUSES}},WITHDRAWN_LIMIT),
      ]);
      // A request can become closed between the two query snapshots.
      // Prefer the server's closed state rather than displaying two cards.
      const byId=new Map([...active,...closed].map(row=>[row.requestId,row]));
      return {requests:[...byId.values()].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).map(publicRequest)};
    },
    async submit(userId,body){
      const scope=owner(userId),input=parseSubmission(body);
      const filter={...scope,clientRequestId:input.clientRequestId};
      const prior=await repository.get(filter);
      if(prior)return replay(prior,input);
      const book=await findPremium(input.bookId);
      if(!book||book.isFree!==false||!Number.isSafeInteger(book.priceCents)||book.priceCents<1)
        throw new SponsoredError(404,"This title is not available for a demo sponsored access request.");
      const active={...scope,bookId:input.bookId,status:"pending"};
      if(await repository.get(active))throw new SponsoredError(409,"A demo request for this book is already pending. Withdraw it before submitting another.");
      const data={...scope,...input,requestId:makeId(),bookTitle:book.title,status:"pending",createdAt:now(),withdrawnAt:null};
      try{return {request:publicRequest(await repository.create(data)),replayed:false};}
      catch(error){
        if(error?.code!==11000)throw error;
        const saved=await repository.get(filter);
        if(saved)return replay(saved,input);
        if(await repository.get(active))throw new SponsoredError(409,"A demo request for this book is already pending. Refresh your requests.");
        throw error;
      }
    },
    async withdraw(userId,requestId){
      const scope=owner(userId);
      if(typeof requestId!=="string"||!REQUEST_ID.test(requestId))throw new SponsoredError(404,"Demo request not found.");
      const filter={...scope,requestId};
      const updated=await repository.withdraw({...filter,status:"pending"},now());
      if(updated)return {request:publicRequest(updated)};
      const row=await repository.get(filter);
      if(!row)throw new SponsoredError(404,"Demo request not found.");
      if(row.status!=="withdrawn")throw new SponsoredError(409,"This request can no longer be withdrawn.");
      return {request:publicRequest(row)};
    },
  };
}
