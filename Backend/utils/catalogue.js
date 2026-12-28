// Shared validation and safe public serialization for the read-only demo API.
export const MAX_LIMIT = 200;
export const coverKeys = ["as-a-man-thinketh", "meditations", "art-of-war", "pride-prejudice", "open-data-structures"];
const textFields = ["title","author","category","language","format","description","authorBio"];
const optionalTexts = ["isbn","reviews","publisher","coverCredit","coverTheme","sourceName","sourceUrl","license","audioUrl","audioNote","coverKey"];
export const fields = ["id",...textFields,...optionalTexts,"priceCents","rating","pages","publishedYear","featured","isFree","takeaways"];
export const projection = Object.fromEntries([...fields.map(key => [key, 1]), ["_id", 0]]);
const isText = (x,max) => typeof x==="string" && x.trim().length>0 && x.length<=max;
const nullable = (value, validate) => value == null || validate(value);
const https = value => {
  try { const u = new URL(value); return u.protocol==="https:" && !u.username && !u.password; }
  catch { return false; }
};

export function validCatalogueRecord(record) {
  if (!record || !Number.isSafeInteger(record.id) || record.id<1 ||
      !textFields.every(key=>isText(record[key],key==="description"||key==="authorBio"?4000:300)) ||
      typeof record.isFree!=="boolean" || typeof record.featured!=="boolean" ||
      !Number.isSafeInteger(record.priceCents) || record.priceCents<0 || record.priceCents>1000000 ||
      record.isFree!==(record.priceCents===0) ||
      !nullable(record.rating,n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=5) ||
      !nullable(record.pages,n=>Number.isSafeInteger(n)&&n>0) ||
      !nullable(record.publishedYear,n=>Number.isSafeInteger(n)) ||
      !optionalTexts.every(key=>nullable(record[key],s=>isText(s,4000))) ||
      !nullable(record.isbn,s=>/^[0-9]{13}$/.test(s)) ||
      !nullable(record.coverKey,s=>coverKeys.includes(s)) ||
      !nullable(record.sourceUrl,https) || !nullable(record.audioUrl,https) ||
      (record.isFree && !https(record.sourceUrl)) ||
      !Array.isArray(record.takeaways) || record.takeaways.length>12 ||
      !record.takeaways.every(s=>isText(s,500))) return false;
  return true;
}

export function publicBook(record) {
  if (!validCatalogueRecord(record)) throw new Error("Invalid catalogue record");
  const result = {};
  for (const key of fields) {
    if (key!=="priceCents") result[key] = record[key] ?? null;
  }
  result.price = record.priceCents / 100;
  return result;
}

export class QueryError extends Error {}
const opt = (raw,key,max) => {
  const value=raw[key];
  if (value===undefined) return "";
  if (typeof value!=="string" || value.length>max) throw new QueryError(`Invalid ${key}`);
  return value.trim();
};
const integer = (value, fallback, max, name) => {
  if (!value) return fallback;
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value)<1 || Number(value)>max) throw new QueryError(`Invalid ${name}`);
  return Number(value);
};
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sorts = {
  featured: {featured:-1, id:1},
  "price-low": {priceCents:1,id:1},
  "price-high": {priceCents:-1,id:1},
  rating: {rating:-1,id:1},
  title: {title:1,id:1},
};

export function parseCatalogueQuery(raw={}) {
  const q=opt(raw,"q",120);
  const type=opt(raw,"type",16)||"all";
  const category=opt(raw,"category",80)||"all";
  const sort=opt(raw,"sort",20)||"featured";
  const limit=integer(opt(raw,"limit",4),50,MAX_LIMIT,"limit");
  const page=integer(opt(raw,"page",4),1,1000,"page");
  if (!["all","free","premium"].includes(type)) throw new QueryError("Invalid type");
  if (!Object.hasOwn(sorts,sort)) throw new QueryError("Invalid sort");
  const filter={};
  if(type!=="all") filter.isFree=type==="free";
  if(category!=="all") filter.category=category;
  if(q){
    const words=q.split(/\s+/).filter(Boolean);
    if(words.length>12) throw new QueryError("Too many search terms");
    filter.$and=words.map(word=>({$or:["title","author","category","description"].map(key=>({[key]:{ $regex:escapeRegex(word),$options:"i" }}))}));
  }
  return {filter,sort:sorts[sort],limit,page};
}

export function parseBookId(raw){
  if(typeof raw!=="string"||!/^\d{1,15}$/.test(raw)||!Number.isSafeInteger(Number(raw))||Number(raw)<1) throw new QueryError("Invalid book ID");
  return Number(raw);
}
