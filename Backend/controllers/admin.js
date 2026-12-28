import User from "../models/user.js";
import Book from "../models/book.js";
import DemoOrder from "../models/demoOrder.js";
import SponsoredRequest from "../models/sponsoredRequest.js";
import AdminGrant from "../models/adminGrant.js";
import {createAdminService} from "../utils/adminDemo.js";
import {AccountDataError} from "../utils/accountPreferences.js";

const service=createAdminService({
  accountExists:id=>User.exists({_id:id}),
  hasGrant:id=>AdminGrant.exists({userId:id}),
  async summary(){
    const [accounts,freeBooks,premiumBooks,orderCount,totals,requestCounts]=await Promise.all([
      User.countDocuments({}),
      Book.countDocuments({isFree:true}),
      Book.countDocuments({isFree:false}),
      DemoOrder.countDocuments({status:"demo_completed"}),
      DemoOrder.aggregate([{$match:{status:"demo_completed"}},{$group:{_id:null,total:{$sum:"$totalCents"}}}]),
      SponsoredRequest.aggregate([{$group:{_id:"$status",count:{$sum:1}}}]),
    ]);
    const counts=Object.fromEntries(requestCounts.map(row=>[row._id,row.count]));
    return {accounts,freeBooks,premiumBooks,orderCount,demoTotalCents:totals[0]?.total??0,
      pending:counts.pending??0,approved:counts.demo_approved??0,declined:counts.demo_declined??0,withdrawn:counts.withdrawn??0};
  },
  async listRequests(filter,{page,limit}){
    const [rows,total]=await Promise.all([
      SponsoredRequest.find(filter).sort({createdAt:-1,_id:-1}).skip((page-1)*limit).limit(limit).lean(),
      SponsoredRequest.countDocuments(filter),
    ]);
    return {rows,total};
  },
  reviewPending:(filter,changes)=>SponsoredRequest.findOneAndUpdate(filter,{$set:changes},{new:true,runValidators:true}).lean(),
  findRequest:filter=>SponsoredRequest.findOne(filter).lean(),
});
function handler(action){
  return async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    try{
      const userId=req.user.userId;
      const payload=await service[action](userId,action==="dashboard"?req.query:req.params.requestId,req.body);
      return res.status(200).json(payload);
    }catch(error){
      if(error instanceof AccountDataError)return res.status(error.status).json({message:error.message});
      console.error("Administrator operation failed:",error?.name);
      return res.status(500).json({message:"Unable to complete the demo administrator operation."});
    }
  };
}
export const getAccess=handler("access");
export const getDashboard=handler("dashboard");
export const reviewRequest=handler("review");
