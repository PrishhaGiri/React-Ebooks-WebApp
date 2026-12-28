import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createOrderService} from "../utils/demoOrders.js";
const A="a".repeat(24),B="b".repeat(24);
function setup(){
  let rows=[];
  const catalogue=[{id:1,title:"Atomic Habits",author:"James Clear",priceCents:1299,isFree:false},
    {id:3,title:"Deep Work",author:"Cal Newport",priceCents:1399,isFree:false},
    {id:6,title:"As a Man Thinketh",author:"James Allen",priceCents:0,isFree:true}];
  const matches=(row,filter)=>Object.entries(filter).every(([key,value])=>row[key]===value);
  const repository={
    list:async(filter,limit)=>rows.filter(row=>matches(row,filter)).reverse().slice(0,limit),
    get:async filter=>rows.find(row=>matches(row,filter)),
    create:async data=>{
      if(rows.some(row=>row.userId===data.userId&&row.requestId===data.requestId))throw Object.assign(new Error("duplicate"),{code:11000});
      rows.push(structuredClone(data));return data;
    },
  };
  return {catalogue,rows,service:createOrderService({repository,findBooks:async ids=>catalogue.filter(book=>ids.includes(book.id))})};
}
const body=(items=[{id:1,priceCents:1299},{id:3,priceCents:1399}])=>({requestId:randomUUID(),acknowledged:true,items});
test("server catalogue snapshots, no charge or entitlement; account isolation and individual receipt",async()=>{
  const {service,catalogue}=setup();
  const {order}=await service.place(A,body());
  assert.equal(order.totalCents,2698);assert.equal(order.amountChargedCents,0);assert.equal(order.status,"demo_completed");
  assert.equal(order.items[0].title,"Atomic Habits");assert.equal(order.currency,"CAD");
  assert.equal(Object.hasOwn(order,"userId"),false);
  assert.deepEqual(await service.list(B),{orders:[]});
  await assert.rejects(service.get(B,order.orderId),{status:404});
  catalogue[0].priceCents=999;
  catalogue[0].title="Updated metadata";
  assert.deepEqual((await service.get(A,order.orderId)).order,order);
  assert.deepEqual((await service.list(A)).orders,[order]);
  await assert.rejects(service.list("invalid"),{status:401});
});
test("rejects tampered prices, free books, ambiguous quantities and extra data",async()=>{
  const {service,rows}=setup();
  for(const [payload,status] of [
    [body([{id:1,priceCents:1}]),409],
    [body([{id:6,priceCents:1}]),409],
    [body([{id:999,priceCents:1399}]),409],
    [body([{id:1,priceCents:1299},{id:1,priceCents:1299}]),400],
    [body([{id:1,priceCents:1299,quantity:3}]),400],
    [{...body(),acknowledged:false},400],
    [{...body(),userId:B},400],
    [{...body(),totalCents:1},400],
    [{...body(),requestId:"invalid"},400],
    [body([]),400],
  ])await assert.rejects(service.place(A,payload),{status});
  assert.equal(rows.length,0);
});
test("concurrent retries create a single order; old snapshot survives price change",async()=>{
  const {service,rows,catalogue}=setup();
  const request=body();
  const [a,b]=await Promise.all([service.place(A,request),service.place(A,request)]);
  assert.deepEqual(a.order,b.order);assert.equal(rows.length,1);
  assert.notEqual(a.replayed,b.replayed);
  catalogue[0].priceCents=899;
  assert.deepEqual((await service.place(A,request)).order,a.order);
  await assert.rejects(service.place(A,{...request,items:[{id:1,priceCents:899}]}),{status:409});
  await service.place(B,{...request,items:[{id:1,priceCents:899}]});
  assert.equal(rows.length,2);
  assert.equal((await service.list(B)).orders.length,1);
});
