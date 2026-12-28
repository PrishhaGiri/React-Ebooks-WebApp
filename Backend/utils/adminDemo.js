import {publicRequest} from "./sponsoredRequests.js";
import {AccountDataError,owner} from "./accountPreferences.js";
export const ADMIN_STATUSES=Object.freeze(["pending","demo_approved","demo_declined","withdrawn","all"]);
export const ADMIN_PAGE_SIZE=20;
const REQUEST_ID=/^DEMO-SA-[A-F0-9]{32}$/;
export function parseDashboardQuery(query={}){
  const status=query.status??"pending",raw=query.page??"1";
  if(!ADMIN_STATUSES.includes(status)||typeof raw!=="string"||!/^\d{1,4}$/.test(raw)||Number(raw)<1||Number(raw)>5000)
    throw new AccountDataError(400,"Invalid dashboard filter.");
  return {status,page:Number(raw)};
}
export function parseReview(body){
  if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==1||
    !Object.hasOwn(body,"decision")||!["demo_approved","demo_declined"].includes(body.decision))
    throw new AccountDataError(400,"Choose a simulated approval or decline.");
  return body.decision;
}
export function createAdminService({accountExists,hasGrant,summary,listRequests,reviewPending,findRequest,now=()=>new Date()}){
  async function access(userId){
    const scope=owner(userId);
    if(!await accountExists(scope.userId))throw new AccountDataError(401,"Account not found. Sign in again.");
    return {isAdmin:!!await hasGrant(scope.userId)};
  }
  async function requireAdmin(userId){
    if(!(await access(userId)).isAdmin)throw new AccountDataError(403,"Administrator access required.");
  }
  return {
    access,
    async dashboard(userId,query){
      await requireAdmin(userId);
      const {status,page}=parseDashboardQuery(query);
      const filter=status==="all"?{}:{status};
      const [metrics,result]=await Promise.all([summary(),listRequests(filter,{page,limit:ADMIN_PAGE_SIZE})]);
      return {summary:metrics,requests:result.rows.map(publicRequest),total:result.total,page,limit:ADMIN_PAGE_SIZE,status};
    },
    async review(userId,requestId,body){
      await requireAdmin(userId);
      if(typeof requestId!=="string"||!REQUEST_ID.test(requestId))throw new AccountDataError(404,"Demo request not found.");
      const decision=parseReview(body);
      // Atomic status transition: a withdrawal or other administrator's
      // decision can never be silently overwritten.
      const updated=await reviewPending({requestId,status:"pending"},{status:decision,reviewedAt:now(),reviewedBy:userId});
      if(updated)return {request:publicRequest(updated)};
      const existing=await findRequest({requestId});
      if(!existing)throw new AccountDataError(404,"Demo request not found.");
      if(existing.status===decision)return {request:publicRequest(existing)};
      throw new AccountDataError(409,"This request has already been withdrawn or reviewed. Refresh the dashboard.");
    },
  };
}
