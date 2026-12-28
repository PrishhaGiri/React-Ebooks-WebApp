import {owner,AccountDataError} from "./accountPreferences.js";
export const MAX_MARK_BATCH=100;
const ORDER=/^order:DEMO-[A-F0-9]{8}-[A-F0-9]{4}-4[A-F0-9]{3}-[89AB][A-F0-9]{3}-[A-F0-9]{12}$/;
const SPONSOR=/^sponsor:DEMO-SA-[A-F0-9]{32}:(submitted|withdrawn|demo_approved|demo_declined)$/;
export const validEventId=id=>typeof id==="string"&&(ORDER.test(id)||SPONSOR.test(id));
export function accountEventIds(orders,requests){
  const ids=[];
  for(const order of orders)ids.push("order:"+order.orderId);
  for(const request of requests){
    ids.push("sponsor:"+request.requestId+":submitted");
    if(["withdrawn","demo_approved","demo_declined"].includes(request.status))ids.push("sponsor:"+request.requestId+":"+request.status);
  }
  return [...new Set(ids)].filter(validEventId);
}
export function parseReadUpdate(body){
  if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==2||
    !Object.hasOwn(body,"ids")||!Object.hasOwn(body,"read")||typeof body.read!=="boolean"||
    !Array.isArray(body.ids)||body.ids.length<1||body.ids.length>MAX_MARK_BATCH||
    body.ids.some(id=>!validEventId(id))||new Set(body.ids).size!==body.ids.length)
    throw new AccountDataError(400,"Invalid notification selection.");
  return {ids:body.ids,read:body.read};
}
export function createNotificationService({repository,findEventIds}){
  return {
    async list(userId){
      const filter=owner(userId),visible=await findEventIds(filter);
      const rows=await repository.list(filter,visible);
      return {readIds:rows.map(row=>row.eventId)};
    },
    async mark(userId,body){
      const filter=owner(userId),{ids,read}=parseReadUpdate(body);
      const allowed=new Set(await findEventIds(filter));
      if(ids.some(id=>!allowed.has(id)))throw new AccountDataError(404,"One or more notifications are not available in your account. Refresh your inbox.");
      if(read)await repository.markRead(filter,ids);
      else await repository.markUnread(filter,ids);
      return {ids,read};
    },
  };
}
