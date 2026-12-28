import mongoose from "mongoose";
import {SCENARIOS,PURPOSES} from "../utils/sponsoredRequests.js";
const schema=new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
  clientRequestId:{type:String,required:true,immutable:true,match:/^[0-9a-f-]{36}$/},
  requestId:{type:String,required:true,unique:true,immutable:true,match:/^DEMO-SA-[A-F0-9]{32}$/},
  bookId:{type:Number,required:true,immutable:true,min:1,validate:Number.isSafeInteger},
  bookTitle:{type:String,required:true,immutable:true,maxlength:300},
  scenario:{type:String,enum:[...SCENARIOS],required:true,immutable:true},
  purpose:{type:String,enum:[...PURPOSES],required:true,immutable:true},
  status:{type:String,enum:["pending","withdrawn","demo_approved","demo_declined"],required:true},
  withdrawnAt:{type:Date,default:null},
  reviewedAt:{type:Date,default:null},
  reviewedBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",default:null,select:false},
},{timestamps:true});
schema.index({userId:1,clientRequestId:1},{unique:true});
// A withdrawn request does not prevent a new request for the same title.
schema.index({userId:1,bookId:1},{unique:true,partialFilterExpression:{status:"pending"}});
schema.index({userId:1,status:1,createdAt:-1,_id:-1});
export default mongoose.model("SponsoredRequest",schema);
