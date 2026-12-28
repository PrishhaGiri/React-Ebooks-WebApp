import User from "../models/user.js";
import Book from "../models/book.js";
import ReadingProgress from "../models/readingProgress.js";
import {createProgressService,ProgressError} from "../utils/readingProgress.js";

const service=createProgressService({
  repository:{
    list:filter=>ReadingProgress.find(filter).select("bookId kind revision state -_id").lean(),
    get:filter=>ReadingProgress.findOne(filter).lean(),
    async compareAndSave(filter,{kind,state,revision}){
      if(revision===0){
        try{return (await ReadingProgress.create({...filter,kind,state,revision:1})).toObject();}
        catch(error){if(error?.code===11000)return null;throw error;}
      }
      return ReadingProgress.findOneAndUpdate({...filter,kind,revision},
        {$set:{state},$inc:{revision:1}},{new:true,runValidators:true}).lean();
    },
  },
  freeBookExists:id=>Book.exists({id,isFree:true}),
});
function handler(action){
  return async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    try{
      const userId=req.user.userId;
      if(!await User.exists({_id:userId}))throw new ProgressError(401,"Account not found. Please sign in again.");
      return res.status(200).json(await service[action](userId,req.params.bookId,req.body));
    }catch(error){
      if(error instanceof ProgressError)return res.status(error.status).json({message:error.message});
      console.error("Reading progress request failed:",error?.name);
      return res.status(500).json({message:"Unable to sync reading progress."});
    }
  };
}
export const listProgress=handler("list");
export const saveProgress=handler("save");
