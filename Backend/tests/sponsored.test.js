import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createSponsoredService} from "../utils/sponsoredRequests.js";
const A="a".repeat(24),B="b".repeat(24);
const body=(overrides={})=>({clientRequestId:randomUUID(),bookId:1,scenario:"student-budget",purpose:"education",consented:true,...overrides});
function setup(){
  const rows=[],books=[{id:1,title:"Atomic Habits",isFree:false,priceCents:1299},{id:3,title:"Deep Work",isFree:false,priceCents:1399},{id:6,title:"As a Man Thinketh",isFree:true,priceCents:0}];
  const matches=(row,f)=>Object.entries(f).every(([k,v])=>v?.$in?v.$in.includes(row[k]):row[k]===v);
  const repository={
    list:async(f,n)=>rows.filter(row=>matches(row,f)).reverse().slice(0,n),
    get:async f=>rows.find(row=>matches(row,f)),
    create:async data=>{
      if(rows.some(row=>row.userId===data.userId&&(row.clientRequestId===data.clientRequestId||(row.status==="pending"&&row.bookId===data.bookId))))throw Object.assign(new Error("duplicate"),{code:11000});
      rows.push(structuredClone(data));return data;
    },
    withdraw:async(f,date)=>{const row=rows.find(row=>matches(row,f));if(!row)return null;row.status="withdrawn";row.withdrawnAt=date;return row;},
  };
  return {rows,books,service:createSponsoredService({repository,findPremium:async id=>books.find(b=>b.id===id)})};
}
test("only preset fictional choices with consent and premium catalogue IDs",async()=>{
  const {service,rows}=setup();
  for(const [input,status] of [
    [body({bookId:6}),404],[body({bookId:999}),404],[body({bookId:"1"}),400],
    [body({scenario:"real income: 500"}),400],[body({purpose:"identity proof"}),400],
    [body({document:"private information"}),400],[body({userId:B}),400],
    [body({status:"approved"}),400],[body({consented:false}),400],
    [body({clientRequestId:"invalid"}),400],
  ])await assert.rejects(service.submit(A,input),{status});
  assert.equal(rows.length,0);
  await assert.rejects(service.list("invalid"),{status:401});
});
test("account isolation, immutable snapshot, withdrawal and new application",async()=>{
  const {service,books,rows}=setup(),input=body();
  const {request}=await service.submit(A,input);
  assert.equal(request.bookTitle,"Atomic Habits");assert.equal(request.status,"pending");
  assert.equal(Object.hasOwn(request,"userId"),false);assert.equal(Object.hasOwn(request,"clientRequestId"),false);
  assert.deepEqual(await service.list(B),{requests:[]});
  await assert.rejects(service.withdraw(B,request.requestId),{status:404});
  await service.submit(B,input);
  assert.equal(rows.length,2);
  books[0].title="Updated title";
  const withdrawn=(await service.withdraw(A,request.requestId)).request;
  assert.equal(withdrawn.status,"withdrawn");assert.equal(withdrawn.bookTitle,"Atomic Habits");
  assert.deepEqual((await service.withdraw(A,request.requestId)).request,withdrawn);
  assert.equal((await service.list(B)).requests[0].status,"pending");
  assert.deepEqual((await service.submit(A,input)).request,withdrawn);
  await service.submit(A,body());
  assert.equal((await service.list(A)).requests.length,2);
});
test("concurrent submission retries and different keys cannot duplicate a pending request",async()=>{
  const {service,rows}=setup(),input=body();
  const [a,b]=await Promise.all([service.submit(A,input),service.submit(A,input)]);
  assert.deepEqual(a.request,b.request);assert.notEqual(a.replayed,b.replayed);assert.equal(rows.length,1);
  await assert.rejects(service.submit(A,{...input,purpose:"career"}),{status:409});
  await assert.rejects(service.submit(A,body()),{status:409});
  const results=await Promise.allSettled([service.submit(B,body()),service.submit(B,body())]);
  assert.equal(results.filter(result=>result.status==="fulfilled").length,1);
  assert.equal(results.filter(result=>result.status==="rejected"&&result.reason.status===409).length,1);
  assert.equal(rows.length,2);
});
test("keeps all pending plus last fifty withdrawn",async()=>{
  const {service,rows}=setup();
  for(let i=0;i<52;i++){const {request}=await service.submit(A,body());await service.withdraw(A,request.requestId);}
  await service.submit(A,body());await service.submit(A,body({bookId:3}));
  assert.equal(rows.length,54);
  const {requests}=await service.list(A);
  assert.equal(requests.filter(r=>r.status==="pending").length,2);
  assert.equal(requests.filter(r=>r.status==="withdrawn").length,50);
});
