import mongoose from "mongoose";
import {DEFAULT_PREFERENCES,READER_THEMES,READER_FONT_SIZES,READER_RATES} from "../utils/accountPreferences.js";
const preferenceSchema=new mongoose.Schema({
  theme:{type:String,enum:[...READER_THEMES],required:true},
  fontSize:{type:Number,enum:[...READER_FONT_SIZES],required:true},
  rate:{type:Number,enum:[...READER_RATES],required:true},
  notifyOrders:{type:Boolean,required:true},
  notifySponsored:{type:Boolean,required:true},
},{_id:false});
const schema=new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,unique:true,immutable:true},
  preferences:{type:preferenceSchema,required:true,default:()=>({...DEFAULT_PREFERENCES})},
  revision:{type:Number,required:true,min:1,validate:Number.isSafeInteger},
},{timestamps:true});
export default mongoose.model("AccountPreference",schema);
