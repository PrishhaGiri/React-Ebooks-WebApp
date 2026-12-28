import {randomUUID} from "node:crypto";

export const MAX_DEMO_ORDERS=100;
export const MAX_ORDER_ITEMS=50;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const orderPattern=/^DEMO-[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/;
const validCents=v=>Number.isSafeInteger(v)&&v>0&&v<=1000000;
export class OrderError extends Error{
  constructor(status,message){super(message);this.status=status;}
}
const onlyKeys=(obj,keys)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
function scope(userId){
  if(typeof userId!=="string"||!/^[0-9a-f]{24}$/i.test(userId))throw new OrderError(401,"Sign in first.");
  return {userId};
}
export function parseOrder(body){
  if(!onlyKeys(body,["requestId","acknowledged","items"])||typeof body.requestId!=="string"||
      !uuid.test(body.requestId)||body.acknowledged!==true||!Array.isArray(body.items)||
      body.items.length<1||body.items.length>MAX_ORDER_ITEMS)throw new OrderError(400,"Confirm the demo notice and select 1–50 e-books.");
  const ids=new Set();
  const items=body.items.map(item=>{
    if(!onlyKeys(item,["id","priceCents"])||!Number.isSafeInteger(item.id)||item.id<1||
        !validCents(item.priceCents)||ids.has(item.id))throw new OrderError(400,"Invalid or duplicate e-book in order.");
    ids.add(item.id);
    return {id:item.id,priceCents:item.priceCents};
  }).sort((a,b)=>a.id-b.id);
  return {requestId:body.requestId.toLowerCase(),items};
}
const quote=items=>JSON.stringify(items.map(({id,priceCents})=>({id,priceCents})).sort((a,b)=>a.id-b.id));
const publicReceipt=row=>({
  orderId:row.orderId,createdAt:new Date(row.createdAt).toISOString(),
  items:row.items.map(({id,title,author,priceCents})=>({id,title,author,priceCents})),
  totalCents:row.totalCents,currency:"CAD",amountChargedCents:0,status:"demo_completed",
});
function existingReceipt(row,items){
  if(quote(row.items)!==quote(items))throw new OrderError(409,"This checkout request was already used for a different basket.");
  return {order:publicReceipt(row),replayed:true};
}
export function createOrderService({repository,findBooks,now=()=>new Date(),makeId=()=>`DEMO-${randomUUID().toUpperCase()}`}){
  return {
    async list(userId){
      const rows=await repository.list(scope(userId),MAX_DEMO_ORDERS);
      return {orders:rows.map(publicReceipt)};
    },
    async get(userId,orderId){
      const filter=scope(userId);
      if(typeof orderId!=="string"||!orderPattern.test(orderId))throw new OrderError(404,"Demo receipt not found.");
      const row=await repository.get({...filter,orderId});
      if(!row)throw new OrderError(404,"Demo receipt not found.");
      return {order:publicReceipt(row)};
    },
    async place(userId,body){
      const owner=scope(userId);
      const {requestId,items}=parseOrder(body);
      const filter={...owner,requestId};
      // A retry after a lost response must find the original snapshot even
      // if catalogue titles, prices or availability have since changed.
      const prior=await repository.get(filter);
      if(prior)return existingReceipt(prior,items);
      const catalogue=await findBooks(items.map(item=>item.id));
      const byId=new Map(catalogue.map(book=>[book.id,book]));
      const snapshot=items.map(item=>{
        const book=byId.get(item.id);
        if(!book||book.isFree!==false||!validCents(book.priceCents))throw new OrderError(409,"An e-book is no longer available for demo checkout. Reload the catalogue.");
        if(book.priceCents!==item.priceCents)throw new OrderError(409,"A demo price has changed. Reload the catalogue and review your cart.");
        return {id:book.id,title:book.title,author:book.author,priceCents:book.priceCents};
      });
      const data={...filter,orderId:makeId(),items:snapshot,totalCents:snapshot.reduce((sum,item)=>sum+item.priceCents,0),
        currency:"CAD",amountChargedCents:0,status:"demo_completed",createdAt:now()};
      try{return {order:publicReceipt(await repository.create(data)),replayed:false};}
      catch(error){
        // A unique compound index handles simultaneous retries. Only an
        // identical request by the same authenticated account is replayed.
        if(error?.code!==11000)throw error;
        const saved=await repository.get(filter);
        if(saved)return existingReceipt(saved,items);
        throw error;
      }
    },
  };
}
