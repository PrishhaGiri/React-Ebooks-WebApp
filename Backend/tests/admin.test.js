import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createAdminService} from "../utils/adminDemo.js";
import {createSponsoredService} from "../utils/sponsoredRequests.js";
import {accountEventIds,createNotificationService} from "../utils/notificationReads.js";
const A="a".repeat(24),B="b".repeat(24),C="c".repeat(24);
function setup(){
  const rows=[],grants=new Set([A]),reads=[],books=[{id:1,title:"Atomic Habits",isFree:false,priceCents:1299}];
  const matches=(row,f)=>Object.entries(f).every(([k,v])=>v?.$in?v.$in.includes(row[k]):row[k]===v);
  const list=(f,n)=>rows.filter(r=>matches(r,f)).reverse().slice(0,n);
  const update=(f,data)=>{const row=rows.find(r=>matches(r,f));if(!row)return null;Object.assign(row,data);return row;};
  const sponsored=createSponsoredService({repository:{
    list:async(f,n)=>list(f,n),get:async f=>rows.find(r=>matches(r,f)),
    create:async row=>{rows.push(row);return row;},
    withdraw:async(f,date)=>update(f,{status:"withdrawn",withdrawnAt:date})
  },findPremium:async id=>books.find(b=>b.id===id)});
  const admin=createAdminService({accountExists:async id=>[A,B].includes(id),hasGrant:async id=>grants.has(id),
    summary:async()=>({accounts:2,pending:rows.filter(r=>r.status==="pending").length}),
    listRequests:async(f,{page,limit})=>({rows:list(f).slice((page-1)*limit,page*limit),total:list(f).length}),
    reviewPending:async(f,changes)=>update(f,changes),findRequest:async f=>rows.find(r=>matches(r,f))});
  const notifications=createNotificationService({findEventIds:async f=>accountEventIds([],list(f)),repository:{
    list:async(f,ids)=>reads.filter(r=>matches(r,f)&&ids.includes(r.eventId)),
    markRead:async(f,ids)=>ids.forEach(eventId=>reads.push({...f,eventId})),
    markUnread:async()=>{},
  }});
  const submit=async(user=B)=>sponsored.submit(user,{clientRequestId:randomUUID(),bookId:1,scenario:"student-budget",purpose:"education",consented:true});
  return {rows,admin,sponsored,notifications,grants,submit};
}
test("admin permission is server-side, checked at every operation; no account identifiers returned",async()=>{
  const {admin,submit,grants,rows}=setup(),{request}=await submit();
  assert.deepEqual(await admin.access(A),{isAdmin:true});
  assert.deepEqual(await admin.access(B),{isAdmin:false});
  await assert.rejects(admin.access(C),{status:401});
  await assert.rejects(admin.dashboard(B,{}),{status:403});
  await assert.rejects(admin.review(B,request.requestId,{decision:"demo_approved"}),{status:403});
  const data=await admin.dashboard(A,{});
  assert.equal(data.total,1);assert.equal(data.summary.pending,1);
  for(const key of ["userId","clientRequestId","reviewedBy","email"])assert.equal(Object.hasOwn(data.requests[0],key),false);
  grants.delete(A);
  await assert.rejects(admin.dashboard(A,{}),{status:403});
  assert.equal(rows[0].status,"pending");
});
test("strict filters and decision input; decisions are atomic and retriable",async()=>{
  const {admin,submit,rows,sponsored}=setup(),{request}=await submit();
  for(const query of [{status:"unknown"},{page:"0"},{page:"5001"},{page:["1","2"]}])await assert.rejects(admin.dashboard(A,query),{status:400});
  for(const body of [{decision:"approved"},{decision:"demo_approved",userId:B},{decision:"demo_declined",grantBook:true}])await assert.rejects(admin.review(A,request.requestId,body),{status:400});
  const results=await Promise.allSettled(["demo_approved","demo_declined"].map(decision=>admin.review(A,request.requestId,{decision})));
  const approved=results.find(r=>r.status==="fulfilled").value.request;
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  assert.equal(results.find(r=>r.status==="rejected").reason.status,409);
  assert.equal(rows[0].reviewedBy,A);assert.ok(approved.reviewedAt);
  assert.deepEqual((await admin.review(A,request.requestId,{decision:approved.status})).request,approved);
  await assert.rejects(sponsored.withdraw(B,request.requestId),{status:409});
  assert.equal((await admin.dashboard(A,{status:"pending"})).total,0);
  assert.equal((await admin.dashboard(A,{status:approved.status,page:"1"})).total,1);
  assert.deepEqual((await sponsored.list(B)).requests,[approved]);
  assert.deepEqual((await sponsored.list(A)).requests,[]);
  await submit();assert.equal((await sponsored.list(B)).requests.length,2);
});
test("withdrawn applications cannot be reviewed, owner notification events are isolated",async()=>{
  const {admin,submit,sponsored,notifications}=setup();
  const first=(await submit()).request;
  await sponsored.withdraw(B,first.requestId);
  await assert.rejects(admin.review(A,first.requestId,{decision:"demo_approved"}),{status:409});
  const second=(await submit()).request;
  await admin.review(A,second.requestId,{decision:"demo_declined"});
  const eventId="sponsor:"+second.requestId+":demo_declined";
  await assert.rejects(notifications.mark(A,{ids:[eventId],read:true}),{status:404});
  assert.deepEqual(await notifications.mark(B,{ids:[eventId],read:true}),{ids:[eventId],read:true});
  assert.deepEqual(await notifications.list(B),{readIds:[eventId]});
  assert.deepEqual(await notifications.list(A),{readIds:[]});
});
