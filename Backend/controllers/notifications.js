import User from "../models/user.js";
import DemoOrder from "../models/demoOrder.js";
import SponsoredRequest from "../models/sponsoredRequest.js";
import NotificationRead from "../models/notificationRead.js";
import {MAX_DEMO_ORDERS} from "../utils/demoOrders.js";
import {WITHDRAWN_LIMIT,CLOSED_STATUSES} from "../utils/sponsoredRequests.js";
import {AccountDataError} from "../utils/accountPreferences.js";
import {accountEventIds,createNotificationService} from "../utils/notificationReads.js";
const service=createNotificationService({
  async findEventIds(scope){
    // Exactly the same retained account activity used by the inbox.
    const [orders,pending,withdrawn]=await Promise.all([
      DemoOrder.find(scope).sort({createdAt:-1,_id:-1}).limit(MAX_DEMO_ORDERS).select("orderId -_id").lean(),
      SponsoredRequest.find({...scope,status:"pending"}).select("requestId status -_id").lean(),
      SponsoredRequest.find({...scope,status:{$in:CLOSED_STATUSES}}).sort({createdAt:-1,_id:-1}).limit(WITHDRAWN_LIMIT).select("requestId status -_id").lean(),
    ]);
    return accountEventIds(orders,[...pending,...withdrawn]);
  },
  repository:{
    list:(scope,ids)=>NotificationRead.find({...scope,eventId:{$in:ids}}).select("eventId -_id").lean(),
    async markRead(scope,ids){
      // Every insert is a set operation; a concurrent duplicate insert
      // is already a successful read marker for the exact same account.
      await Promise.all(ids.map(async eventId=>{
        const filter={...scope,eventId};
        try{await NotificationRead.updateOne(filter,{$setOnInsert:filter},{upsert:true});}
        catch(error){if(error?.code!==11000)throw error;}
      }));
    },
    markUnread:(scope,ids)=>NotificationRead.deleteMany({...scope,eventId:{$in:ids}}),
  },
});
function handler(action){
  return async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    try{
      const userId=req.user.userId;
      if(!await User.exists({_id:userId}))throw new AccountDataError(401,"Account not found. Sign in again.");
      return res.status(200).json(await service[action](userId,req.body));
    }catch(error){
      if(error instanceof AccountDataError)return res.status(error.status).json({message:error.message});
      console.error("Notification sync failed:",error?.name);
      return res.status(500).json({message:"Unable to confirm notification updates. Refresh and retry."});
    }
  };
}
export const listReads=handler("list");
export const markReads=handler("mark");
