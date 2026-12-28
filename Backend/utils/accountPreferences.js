export const READER_THEMES=Object.freeze(["light","sepia","dark"]);
export const READER_FONT_SIZES=Object.freeze([16,18,20,22,24,26,28]);
export const READER_RATES=Object.freeze([0.8,1,1.2,1.5]);
export const DEFAULT_PREFERENCES=Object.freeze({theme:"light",fontSize:20,rate:1,notifyOrders:true,notifySponsored:true});
const keys=Object.keys(DEFAULT_PREFERENCES);
export class AccountDataError extends Error{
  constructor(status,message){super(message);this.status=status;}
}
export function owner(userId){
  if(typeof userId!=="string"||!/^[a-f0-9]{24}$/i.test(userId))throw new AccountDataError(401,"Sign in first.");
  return {userId};
}
const exact=(value,fields)=>!!value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).length===fields.length&&fields.every(key=>Object.hasOwn(value,key));
export function validatePreferences(value){
  if(!exact(value,keys)||!READER_THEMES.includes(value.theme)||!READER_FONT_SIZES.includes(value.fontSize)||
      !READER_RATES.includes(value.rate)||typeof value.notifyOrders!=="boolean"||typeof value.notifySponsored!=="boolean")
    throw new AccountDataError(400,"Choose supported reading and notification preferences.");
  return Object.fromEntries(keys.map(key=>[key,value[key]]));
}
const same=(a,b)=>keys.every(key=>a[key]===b[key]);
const publicRecord=row=>row?{preferences:Object.fromEntries(keys.map(key=>[key,row.preferences[key]])),revision:row.revision}:{preferences:{...DEFAULT_PREFERENCES},revision:0};
export function createPreferencesService({repository}){
  return {
    async get(userId){return publicRecord(await repository.get(owner(userId)));},
    async save(userId,body){
      const filter=owner(userId);
      if(!exact(body,["revision","preferences"])||!Number.isSafeInteger(body.revision)||body.revision<0||body.revision>=Number.MAX_SAFE_INTEGER)
        throw new AccountDataError(400,"Invalid settings revision.");
      const preferences=validatePreferences(body.preferences);
      const current=publicRecord(await repository.get(filter));
      if(same(current.preferences,preferences))return current;
      if(current.revision!==body.revision)throw new AccountDataError(409,"Your preferences changed in another session. Reload saved settings before editing again.");
      const updated=await repository.compareAndSave(filter,body.revision,preferences);
      if(updated)return publicRecord(updated);
      const latest=publicRecord(await repository.get(filter));
      if(same(latest.preferences,preferences))return latest;
      throw new AccountDataError(409,"Your preferences changed in another session. Reload saved settings before editing again.");
    },
  };
}
