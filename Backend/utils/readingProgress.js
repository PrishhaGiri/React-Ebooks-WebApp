import {readFileSync} from "node:fs";
const editions=JSON.parse(readFileSync(new URL("../data/reader-editions.json",import.meta.url),"utf8"));
export class ProgressError extends Error{
  constructor(status,message){super(message);this.status=status;}
}
const object=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const int=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
export function readerEdition(raw){
  if(typeof raw!=="string"||!/^\d+$/.test(raw)||!Object.hasOwn(editions,raw))throw new ProgressError(404,"Reader not available for this book.");
  return editions[raw];
}
export function validState(rawId,state){
  const edition=readerEdition(rawId);
  const invalid=()=>{throw new ProgressError(400,"Invalid reading position or bookmark.");};
  if(!object(state))return invalid();
  if(edition.kind==="pdf"){
    if(!int(state.page,1,edition.pages)||!Array.isArray(state.bookmarks)||state.bookmarks.length>edition.pages||
       state.bookmarks.some(page=>!int(page,1,edition.pages)))return invalid();
    return {page:state.page,bookmarks:[...new Set(state.bookmarks)].sort((a,b)=>a-b)};
  }
  if(!int(state.chapter,0,edition.blocks.length-1)||!int(state.block,0,edition.blocks[state.chapter]-1)||
     !object(state.bookmarks)||Object.keys(state.bookmarks).length>edition.blocks.length)return invalid();
  const bookmarks={};
  for(const [key,block] of Object.entries(state.bookmarks)){
    if(!/^(0|[1-9]\d*)$/.test(key)||!int(Number(key),0,edition.blocks.length-1)||
       !int(block,0,edition.blocks[Number(key)]-1))return invalid();
    bookmarks[key]=block;
  }
  return {chapter:state.chapter,block:state.block,bookmarks};
}
export function parseUpdate(rawId,body){
  const edition=readerEdition(rawId);
  if(!object(body)||!int(body.revision,0,Number.MAX_SAFE_INTEGER-1))throw new ProgressError(400,"Invalid reading revision.");
  return {kind:edition.kind,state:validState(rawId,body.state),revision:body.revision};
}
const scope=(userId)=>{
  if(typeof userId!=="string"||!(/^[a-f0-9]{24}$/i.test(userId)))throw new ProgressError(401,"Please sign in.");
  return {userId};
};
export function publicProgress(row){
  return {bookId:row.bookId,kind:row.kind,revision:row.revision,state:validState(String(row.bookId),row.state)};
}
export function createProgressService({repository,freeBookExists}){
  return {
    async list(userId){
      const rows=await repository.list(scope(userId));
      return {records:rows.map(publicProgress)};
    },
    async save(userId,rawId,body){
      const filter={...scope(userId),bookId:Number(rawId)};
      const {kind,state,revision}=parseUpdate(rawId,body);
      if(!await freeBookExists(filter.bookId))throw new ProgressError(404,"Free book unavailable.");
      const saved=await repository.compareAndSave(filter,{kind,state,revision});
      if(saved)return publicProgress(saved);
      // A retry after a lost response is safe if its desired state is already stored.
      const current=await repository.get(filter);
      if(current&&JSON.stringify(validState(rawId,current.state))===JSON.stringify(state))return publicProgress(current);
      throw new ProgressError(409,"This book was updated in another session. Reload the saved position before continuing.");
    },
  };
}
