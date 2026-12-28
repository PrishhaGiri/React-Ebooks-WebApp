import mongoose from "mongoose";
import {validEventId} from "../utils/notificationReads.js";
const schema=new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
  eventId:{type:String,required:true,immutable:true,validate:validEventId},
},{timestamps:true});
schema.index({userId:1,eventId:1},{unique:true});
export default mongoose.model("NotificationRead",schema);
