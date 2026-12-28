import mongoose from "mongoose";
const schema=new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
  bookId:{type:Number,required:true,immutable:true,validate:value=>Number.isSafeInteger(value)&&value>0},
  kind:{type:String,enum:["text","pdf"],required:true,immutable:true},
  revision:{type:Number,required:true,min:1,validate:Number.isSafeInteger},
  // The service validates chapter/block or PDF-page bounds for the bundled
  // edition and reconstructs the bookmark values before persisting.
  state:{type:mongoose.Schema.Types.Mixed,required:true},
},{timestamps:true,minimize:false});
schema.index({userId:1,bookId:1},{unique:true});
export default mongoose.model("ReadingProgress",schema);
