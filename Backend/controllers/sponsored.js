import User from "../models/user.js";
import Book from "../models/book.js";
import SponsoredRequest from "../models/sponsoredRequest.js";
import {createSponsoredService,SponsoredError} from "../utils/sponsoredRequests.js";
const service=createSponsoredService({
  repository:{
    list:(filter,limit)=>{
      const query=SponsoredRequest.find(filter).sort({createdAt:-1,_id:-1});
      return (limit?query.limit(limit):query).lean();
    },
    get:filter=>SponsoredRequest.findOne(filter).lean(),
    create:async data=>(await SponsoredRequest.create(data)).toObject(),
    withdraw:(filter,withdrawnAt)=>SponsoredRequest.findOneAndUpdate(filter,{$set:{status:"withdrawn",withdrawnAt}},{new:true,runValidators:true}).lean(),
  },
  findPremium:id=>Book.findOne({id,isFree:false,priceCents:{$gt:0}}).select("id title isFree priceCents -_id").lean(),
});
function handler(action){
  return async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    try{
      const userId=req.user.userId;
      if(!await User.exists({_id:userId}))throw new SponsoredError(401,"Account not found. Sign in again.");
      // Withdrawal has no body fields and cannot set an approval/status.
      if(action==="withdraw"&&req.body!==undefined&&
        (!req.body||typeof req.body!=="object"||Array.isArray(req.body)||Object.keys(req.body).length))
        throw new SponsoredError(400,"Withdrawal does not accept additional information.");
      const result=await service[action](userId,action==="submit"?req.body:req.params.requestId);
      return res.status(action==="submit"&&!result.replayed?201:200).json(result);
    }catch(error){
      if(error instanceof SponsoredError)return res.status(error.status).json({message:error.message});
      console.error("Sponsored request failed:",error?.name);
      return res.status(500).json({message:"Unable to confirm your demo request. Refresh your requests and retry."});
    }
  };
}
export const listRequests=handler("list");
export const submitRequest=handler("submit");
export const withdrawRequest=handler("withdraw");
