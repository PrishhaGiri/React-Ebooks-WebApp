import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/user.js";
import AdminGrant from "../models/adminGrant.js";
dotenv.config();
try{
  const [email,...flags]=process.argv.slice(2);
  const unique=new Set(flags);
  if(!email||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||
      unique.size!==flags.length||flags.some(v=>!["--apply","--revoke"].includes(v)))
    throw new Error('Usage: node scripts/admin-access.js "your-signup-email" [--apply] [--revoke]');
  if(!process.env.MONGO_URI)throw new Error("MONGO_URI is missing.");
  const apply=flags.includes("--apply"),revoke=flags.includes("--revoke");
  // Do not auto-create a collection/index during preview.
  await mongoose.connect(process.env.MONGO_URI,{autoIndex:false,autoCreate:false});
  const user=await User.findOne({email}).select("_id").lean();
  if(!user)throw new Error("No matching account. Use the exact email used for signup.");
  const filter={userId:user._id};
  const collection=mongoose.connection.db.collection(AdminGrant.collection.name);
  const existing=await collection.findOne(filter,{projection:{_id:1}});
  console.log("Matching account found.");
  console.log("Current administrator access:",existing?"enabled":"disabled");
  if(!apply)console.log(`Preview only. Re-run with --apply${revoke?" --revoke":""} to ${revoke?"revoke":"grant"} demo admin access.`);
  else if(revoke){
    await collection.deleteOne(filter);console.log("Demo administrator access revoked.");
  }else{
    await collection.createIndex({userId:1},{unique:true});
    const now=new Date();
    try{await collection.updateOne(filter,{$setOnInsert:{...filter,createdAt:now,updatedAt:now}},{upsert:true});}
    catch(error){if(error?.code!==11000||!await collection.findOne(filter,{projection:{_id:1}}))throw error;}
    console.log("Demo administrator access enabled. No password or user profile changed.");
  }
}catch(error){
  // Explicit usage/account messages above contain no entered email or
  // secrets; generic database errors do not print connection information.
  const safe=["Usage:","MONGO_URI is missing.","No matching account."].some(prefix=>error?.message?.startsWith(prefix));
  console.error(safe?error.message:"Admin access operation failed. Check your database connection and indexes.");
  process.exitCode=1;
}finally{await mongoose.disconnect().catch(()=>{});}
