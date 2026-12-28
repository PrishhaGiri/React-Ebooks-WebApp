import {validCatalogueRecord} from "./catalogue.js";

export function validateSeed(records) {
  if(!Array.isArray(records)||!records.length)throw new Error("Catalogue seed is empty.");
  const ids=new Set();
  for(const row of records){
    if(!validCatalogueRecord(row)||ids.has(row.id))throw new Error("Invalid or duplicate seed record.");
    ids.add(row.id);
  }
}
export async function seedCatalogue(collection,records){
  validateSeed(records);
  let inserted=0,existing=0;
  for(const record of records){
    // Only insert missing IDs; never overwrite administrator edits or delete books.
    const result=await collection.updateOne(
      {id:record.id},
      {$setOnInsert:{...record,createdAt:new Date(),updatedAt:new Date()}},
      {upsert:true},
    );
    inserted+=result.upsertedCount||0;
    existing+=result.matchedCount||0;
  }
  return {inserted,existing};
}
