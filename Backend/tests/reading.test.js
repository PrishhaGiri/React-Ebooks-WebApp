import {test} from "node:test";
import assert from "node:assert/strict";
import {createProgressService,validState,parseUpdate,ProgressError} from "../utils/readingProgress.js";
const A="0123456789abcdef01234567",B="abcdef0123456789abcdef01";
const text={chapter:2,block:3,bookmarks:{"2":3}};
const pdf={page:20,bookmarks:[2,20,20]};
function service(){
  const rows=new Map();
  const key=filter=>filter.userId+":"+filter.bookId;
  return createProgressService({
    repository:{
      list:async filter=>[...rows.values()].filter(row=>row.userId===filter.userId),
      get:async filter=>rows.get(key(filter)),
      compareAndSave:async(filter,input)=>{
        const previous=rows.get(key(filter));
        if((previous?.revision||0)!==input.revision)return null;
        const record={...filter,kind:input.kind,state:input.state,revision:input.revision+1};
        rows.set(key(filter),record);return record;
      },
    },
    freeBookExists:async id=>id>=6&&id<=10,
  });
}
test("validating text and PDF checkpoint bounds and bookmarks",()=>{
  assert.deepEqual(validState("6",text),text);
  assert.deepEqual(validState("10",pdf),{page:20,bookmarks:[2,20]});
  for(const [id,state] of [["1",text],["6",{...text,chapter:8}],["6",{...text,block:999}],["6",{...text,bookmarks:{"2":999}}],["10",{page:335,bookmarks:[]}],["10",{page:3,bookmarks:[-1]}],["6",{...text,bookmarks:JSON.parse('{"__proto__":1}')}]]){
    assert.throws(()=>validState(id,state),ProgressError);
  }
  assert.throws(()=>parseUpdate("6",{revision:-1,state:text}),ProgressError);
});
test("account isolation, reopening, bookmark deletion, stale write conflict and safe identical retry",async()=>{
  const api=service();
  let first=await api.save(A,"6",{revision:0,state:text});
  assert.equal(first.revision,1);
  assert.equal(first.userId,undefined);
  assert.equal((await api.list(B)).records.length,0);
  await api.save(B,"10",{revision:0,state:pdf});
  const second=await api.save(A,"6",{revision:1,state:{...text,chapter:3,block:0,bookmarks:{}}});
  assert.equal(second.revision,2);
  await assert.rejects(api.save(A,"6",{revision:1,state:text}),error=>error.status===409);
  assert.deepEqual(await api.save(A,"6",{revision:1,state:second.state}),second);
  assert.deepEqual((await api.list(A)).records,[second]);
  assert.equal((await api.list(B)).records[0].state.page,20);
});
