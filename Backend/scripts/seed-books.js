import dotenv from "dotenv";
import mongoose from "mongoose";
import {readFile} from "node:fs/promises";
import Book from "../models/book.js";
import {validateSeed,seedCatalogue} from "../utils/seedCatalogue.js";

dotenv.config();
try{
  if(!process.env.MONGO_URI)throw new Error("Missing MONGO_URI");
  const args=process.argv.slice(2);
  if(args.some(arg=>arg!=="--apply"))throw new Error("Usage: node scripts/seed-books.js [--apply]");
  const records=JSON.parse(await readFile(new URL("../data/catalogue.seed.json",import.meta.url),"utf8"));
  validateSeed(records);
  // Validate the exact seed records against the schema before any write.
  await Promise.all(records.map(record=>new Book(record).validate()));
  await mongoose.connect(process.env.MONGO_URI,{autoIndex:false,autoCreate:false});
  const collection=mongoose.connection.db.collection(Book.collection.name);
  const existing=await collection.find({id:{$in:records.map(row=>row.id)}},{projection:{id:1,title:1,author:1,isFree:1}}).toArray();
  const byId=new Map(records.map(row=>[row.id,row]));
  const conflicts=existing.filter(row=>{
    const seed=byId.get(row.id);
    return !seed||row.title!==seed.title||row.author!==seed.author||row.isFree!==seed.isFree;
  });
  if(conflicts.length||new Set(existing.map(row=>row.id)).size!==existing.length){
    console.error("Existing ID conflicts detected. No changes made. Ask for help before seeding.");
    process.exitCode=1;
  }else{
    console.log(`Prepared book records: ${records.length}`);
    console.log(`Existing matching IDs: ${existing.length}`);
    console.log(`New records to insert: ${records.length-existing.length}`);
    if(args.includes("--apply")){
      // Explicit unique index before inserts; this may fail if unrelated records
      // already share an ID. Never drop or replace an existing collection.
      await collection.createIndex({id:1},{unique:true});
      const result=await seedCatalogue(collection,records);
      console.log(`Inserted: ${result.inserted}`);
      console.log(`Existing (unchanged): ${result.existing}`);
      console.log("Catalogue seed complete.");
    }else console.log("Preview only; no records changed. Re-run with --apply to insert missing books.");
  }
}catch(error){
  console.error("Catalogue seed failed:",error?.name,"Check configuration and collection constraints. No credentials were printed.");
  process.exitCode=1;
}finally{await mongoose.disconnect().catch(()=>{});}
