import User from "../models/user.js";
import Book from "../models/book.js";
import DemoOrder from "../models/demoOrder.js";
import {createOrderService,OrderError} from "../utils/demoOrders.js";
const service=createOrderService({
  repository:{
    list:(filter,limit)=>DemoOrder.find(filter).sort({createdAt:-1,_id:-1}).limit(limit).lean(),
    get:filter=>DemoOrder.findOne(filter).lean(),
    create:async data=>(await DemoOrder.create(data)).toObject(),
  },
  findBooks:ids=>Book.find({id:{$in:ids}}).select("id title author priceCents isFree -_id").lean(),
});
function handler(action){
  return async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    try{
      const userId=req.user.userId;
      if(!await User.exists({_id:userId}))throw new OrderError(401,"Account not found. Sign in again.");
      const payload=await service[action](userId,action==="place"?req.body:req.params.orderId);
      return res.status(action==="place"&&!payload.replayed?201:200).json(payload);
    }catch(error){
      if(error instanceof OrderError)return res.status(error.status).json({message:error.message});
      console.error("Demo order request failed:",error?.name);
      return res.status(500).json({message:"Unable to confirm the demo order. Check your order history or retry."});
    }
  };
}
export const listOrders=handler("list");
export const getOrder=handler("get");
export const placeOrder=handler("place");
