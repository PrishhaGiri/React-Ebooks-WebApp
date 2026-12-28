import test from "node:test";
import assert from "node:assert/strict";
import {DEFAULT_PREFERENCES,createPreferencesService} from "../utils/accountPreferences.js";
import {createNotificationService,accountEventIds} from "../utils/notificationReads.js";
const A="a".repeat(24),B="b".repeat(24);
const order="DEMO-AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA";
const request="DEMO-SA-"+"F".repeat(32);
const O="order:"+order,S="sponsor:"+request+":submitted",W="sponsor:"+request+":withdrawn";
const P=overrides=>({...DEFAULT_PREFERENCES,...overrides});
function preferenceService(){
  const rows=new Map();
  return createPreferencesService({repository:{
    get:async({userId})=>rows.get(userId),
    compareAndSave:async({userId},rev,preferences)=>{
      if((rows.get(userId)?.revision??0)!==rev)return null;
      const row={revision:rev+1,preferences:structuredClone(preferences)};rows.set(userId,row);return row;
    },
  }});
}
function notificationService(){
  const reads=new Map();
  const get=userId=>reads.get(userId)??new Set();
  const service=createNotificationService({
    findEventIds:async({userId})=>userId===A?[O,S,W]:[],
    repository:{
      list:async({userId},visible)=>[...get(userId)].filter(id=>visible.includes(id)).map(eventId=>({eventId})),
      markRead:async({userId},ids)=>reads.set(userId,new Set([...get(userId),...ids])),
      markUnread:async({userId},ids)=>reads.set(userId,new Set([...get(userId)].filter(id=>!ids.includes(id)))),
    },
  });
  return service;
}
test("account preference defaults, validated saves, isolation and replay",async()=>{
  const service=preferenceService(),preferences=P({theme:"dark",fontSize:24,rate:1.2,notifyOrders:false});
  assert.deepEqual(await service.get(A),{preferences:DEFAULT_PREFERENCES,revision:0});
  const saved=await service.save(A,{revision:0,preferences});
  assert.deepEqual(saved,{preferences,revision:1});
  assert.deepEqual(await service.save(A,{revision:0,preferences}),saved);
  assert.deepEqual(await service.get(B),{preferences:DEFAULT_PREFERENCES,revision:0});
  assert.equal((await service.save(A,{revision:1,preferences:DEFAULT_PREFERENCES})).revision,2);
  for(const body of [{revision:2,preferences:P({fontSize:100})},{revision:2,preferences:P({theme:"unknown"})},
    {revision:2,preferences:P({notifyOrders:"false"})},{revision:2,preferences:P({email:"test@example.com"})},
    {revision:2,preferences:P({password:"test"})},{revision:2,preferences:P({rate:10}),userId:B},
    {revision:-1,preferences:P({})}])await assert.rejects(service.save(A,body),{status:400});
  await assert.rejects(service.get("invalid"),{status:401});
});
test("different simultaneous settings writes conflict; no stale overwrite",async()=>{
  const service=preferenceService();
  const results=await Promise.allSettled([service.save(A,{revision:0,preferences:P({theme:"dark"})}),service.save(A,{revision:0,preferences:P({theme:"sepia"})})]);
  assert.equal(results.filter(x=>x.status==="fulfilled").length,1);
  assert.equal(results.filter(x=>x.status==="rejected"&&x.reason.status===409).length,1);
  const saved=await service.get(A);
  assert.equal(saved.revision,1);
  assert.equal(saved.preferences.theme,results.find(x=>x.status==="fulfilled").value.preferences.theme);
});
test("notification markers are owned, bounded, idempotent and cannot invent activity",async()=>{
  const service=notificationService();
  assert.deepEqual(accountEventIds([{orderId:order}],[{requestId:request,status:"withdrawn"}]),[O,S,W]);
  assert.deepEqual(accountEventIds([],[{requestId:request,status:"pending"}]),[S]);
  assert.deepEqual(await service.list(A),{readIds:[]});
  await service.mark(A,{ids:[O,S],read:true});
  await service.mark(A,{ids:[O],read:true});
  assert.deepEqual(await service.list(A),{readIds:[O,S]});
  assert.deepEqual(await service.list(B),{readIds:[]});
  await assert.rejects(service.mark(B,{ids:[O],read:true}),{status:404});
  await assert.rejects(service.mark(B,{ids:[O],read:false}),{status:404});
  await service.mark(A,{ids:[O],read:false});
  assert.deepEqual(await service.list(A),{readIds:[S]});
  for(const body of [{ids:[O,O],read:true},{ids:[O],read:"true"},{ids:[O],read:true,userId:B},{ids:["fake"],read:true},{ids:[],read:true},{ids:Array(101).fill(O),read:true}])
    await assert.rejects(service.mark(A,body),{status:400});
  await assert.rejects(service.mark(A,{ids:["sponsor:DEMO-SA-"+"A".repeat(32)+":submitted"],read:true}),{status:404});
});
