const API=(import.meta.env.VITE_API_URL||"http://localhost:4001").replace(/\/$/,"");
export class AccountRequestError extends Error{
  constructor(message,status){super(message);this.status=status;}
}
export const readable=error=>error instanceof AccountRequestError?error.message:"Could not reach the account service. Check your backend and retry.";
export async function accountRequest(token,session,path,body){
  const controller=new AbortController(),stop=()=>controller.abort();
  if(session.signal.aborted)stop();else session.signal.addEventListener("abort",stop,{once:true});
  const timer=setTimeout(stop,12000);
  try{
    const response=await fetch(API+path,{method:body?"PUT":"GET",cache:"no-store",signal:controller.signal,
      headers:{Authorization:`Bearer ${token}`,...(body?{"Content-Type":"application/json"}:{})},
      ...(body?{body:JSON.stringify(body)}:{})});
    const payload=await response.json().catch(()=>null);
    if(!response.ok)throw new AccountRequestError(response.status===401?"Your session has expired. Sign out and sign in again.":payload?.message||"Account service unavailable.",response.status);
    return payload;
  }finally{clearTimeout(timer);session.signal.removeEventListener("abort",stop);}
}
