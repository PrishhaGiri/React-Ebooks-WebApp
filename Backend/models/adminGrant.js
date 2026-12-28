import mongoose from "mongoose";
// Admin permissions are separate from the publicly registered User model.
// No public signup request or client-side flag can create a grant.
const schema=new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,unique:true,immutable:true},
},{timestamps:true});
export default mongoose.model("AdminGrant",schema);
