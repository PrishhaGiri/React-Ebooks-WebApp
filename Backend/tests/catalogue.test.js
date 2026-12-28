import {test} from "node:test";
import assert from "node:assert/strict";
import {createCollectionService, CollectionError} from "../utils/savedCollections.js";
const A="0123456789abcdef01234567",B="abcdef0123456789abcdef01";
function setup(){
  const records=new Map();
  const key=filter=>[filter.userId,filter.kind,filter.bookId].join(":");
  const repo={
    async list(filter){assert.ok(filter.userId);return [...records.values()].filter(row=>row.userId===filter.userId&&row.kind===filter.kind);},
    async add(filter){assert.ok(filter.userId);records.set(key(filter),{...filter});},
    async remove(filter){assert.ok(filter.userId);records.delete(key(filter));},
  };
  return createCollectionService({repository:repo,bookExists:async(id,free)=>id>=1&&id<=10&&(!free||id>=6)});
}
test("user accounts and collection kinds stay isolated; adds and deletes are idempotent",async()=>{
  const service=setup();
  await service.add(A,"wishlist","3");
  await service.add(A,"wishlist","3");
  await service.add(A,"library","6");
  await service.add(B,"wishlist","4");
  await service.add(B,"library","7");
  assert.deepEqual(await service.list(A,"wishlist"),{bookIds:[3]});
  assert.deepEqual(await service.list(B,"wishlist"),{bookIds:[4]});
  assert.deepEqual(await service.list(A,"library"),{bookIds:[6]});
  assert.deepEqual(await service.list(B,"library"),{bookIds:[7]});
  await service.remove(B,"wishlist","3");
  await service.remove(A,"wishlist","3");
  await service.remove(A,"wishlist","3");
  assert.deepEqual(await service.list(A,"wishlist"),{bookIds:[]});
  assert.deepEqual(await service.list(B,"wishlist"),{bookIds:[4]});
});
test("invalid ids, premium library titles, invalid kinds, unauthenticated scope and unknown books are rejected",async()=>{
  const service=setup();
  for(const [promise,status] of [
    [service.list(null,"wishlist"),401],
    [service.list(A,"constructor"),404],
    [service.add(A,"wishlist","1.5"),400],
    [service.add(A,"library","3"),400],
    [service.add(A,"wishlist","999"),404],
    [service.remove(A,"wishlist",{$ne:1}),400]
  ]) await assert.rejects(promise,error=>error instanceof CollectionError&&error.status===status);
});
