import User from "../models/user.js";
import AccountPreference from "../models/accountPreference.js";
import {createPreferencesService,AccountDataError} from "../utils/accountPreferences.js";
const service=createPreferencesService({
  repository:{
    get:filter=>AccountPreference.findOne(filter).lean(),
    async compareAndSave(filter,revision,preferences){
      if(revision===0){
        try{return (await AccountPreference.create({...filter,revision:1,preferences})).toObject();}
        catch(error){if(error?.code===11000)return null;throw error;}
      }
      return AccountPreference.findOneAndUpdate({...filter,revision},{$set:{preferences},$inc:{revision:1}},{new:true,runValidators:true}).lean();
    },
  },
});
function handler(action){
  return async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    try{
      const userId=req.user.userId;
      if(!await User.exists({_id:userId}))throw new AccountDataError(401,"Account not found. Sign in again.");
      return res.status(200).json(await service[action](userId,req.body));
    }catch(error){
      if(error instanceof AccountDataError)return res.status(error.status).json({message:error.message});
      console.error("Account settings failed:",error?.name);
      return res.status(500).json({message:"Unable to sync your preferences."});
    }
  };
}
export const getSettings=handler("get");
export const saveSettings=handler("save");
