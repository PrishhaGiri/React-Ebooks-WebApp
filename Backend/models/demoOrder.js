import mongoose from "mongoose";
const {Schema}=mongoose;
const item=new Schema({
  id:{type:Number,required:true,min:1,validate:Number.isSafeInteger},
  title:{type:String,required:true,maxlength:300},
  author:{type:String,required:true,maxlength:300},
  priceCents:{type:Number,required:true,min:1,max:1000000,validate:Number.isSafeInteger},
},{_id:false});
const schema=new Schema({
  userId:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
  requestId:{type:String,required:true,immutable:true,match:/^[0-9a-f-]{36}$/},
  orderId:{type:String,required:true,unique:true,immutable:true},
  items:{type:[item],required:true,immutable:true,validate:items=>items.length>=1&&items.length<=50&&new Set(items.map(v=>v.id)).size===items.length},
  totalCents:{type:Number,required:true,immutable:true,min:1,max:50000000,validate:Number.isSafeInteger},
  currency:{type:String,enum:["CAD"],required:true,immutable:true},
  amountChargedCents:{type:Number,enum:[0],required:true,immutable:true},
  status:{type:String,enum:["demo_completed"],required:true,immutable:true},
},{timestamps:true});
schema.index({userId:1,requestId:1},{unique:true});
schema.index({userId:1,createdAt:-1,_id:-1});
schema.pre("validate",function(){
  if(this.items.reduce((sum,v)=>sum+v.priceCents,0)!==this.totalCents)this.invalidate("totalCents","Item total mismatch.");
});
export default mongoose.model("DemoOrder",schema);
