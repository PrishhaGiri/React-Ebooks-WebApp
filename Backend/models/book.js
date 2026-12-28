import mongoose from "mongoose";
import {coverKeys, validCatalogueRecord} from "../utils/catalogue.js";

const text = (max=300) => ({type:String,required:true,trim:true,maxlength:max});
const optionalText = (max=4000) => ({type:String,default:null,maxlength:max});
const nullableInt = {type:Number,default:null,validate:value=>value===null||Number.isSafeInteger(value)};
const schema = new mongoose.Schema({
  id:{type:Number,required:true,unique:true,immutable:true,validate:value=>Number.isSafeInteger(value)&&value>0},
  title:text(),author:text(),category:text(),language:text(),format:text(),
  description:text(4000),authorBio:text(4000),
  isbn:optionalText(13),reviews:optionalText(100),publisher:optionalText(300),
  coverCredit:optionalText(),coverTheme:optionalText(20),
  sourceName:optionalText(300),sourceUrl:optionalText(),license:optionalText(),
  audioUrl:optionalText(),audioNote:optionalText(),
  coverKey:{type:String,enum:[...coverKeys,null],default:null},
  priceCents:{type:Number,required:true,min:0,max:1000000,validate:Number.isSafeInteger},
  rating:{type:Number,min:0,max:5,default:null},
  pages:{...nullableInt,min:1},
  publishedYear:nullableInt,
  isFree:{type:Boolean,required:true,immutable:true},
  featured:{type:Boolean,required:true},
  takeaways:{type:[String],required:true,validate:values=>values.length<=12&&values.every(v=>v.trim()&&v.length<=500)},
},{id:false,timestamps:true});
schema.index({isFree:1,category:1,id:1});
schema.pre("validate",function(){
  if(!validCatalogueRecord(this.toObject())) this.invalidate("id","Invalid or inconsistent catalogue metadata.");
});
export default mongoose.model("Book",schema);
