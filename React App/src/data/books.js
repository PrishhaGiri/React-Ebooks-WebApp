import bundledBooks from "./catalogueFallback";

// Load a consistent, read-only snapshot before existing catalogue consumers
// initialize their book-ID maps. No changes to routes, authentication, saved
// cart IDs, reader files, or the user's Home.jsx are required.
const API = (import.meta.env.VITE_API_URL || "http://localhost:4001").replace(/\/$/, "");
const MAX_BOOKS=200;
const requiredStrings=["title","author","category","description","authorBio","language","format"];
const optionalStrings=["isbn","reviews","publisher","coverCredit","coverTheme","sourceName","sourceUrl","license","audioUrl","audioNote","coverKey"];
const baseById=new Map(bundledBooks.map(book=>[book.id,book]));
const coverByKey={
  "as-a-man-thinketh":baseById.get(6).coverUrl,
  "meditations":baseById.get(7).coverUrl,
  "art-of-war":baseById.get(8).coverUrl,
  "pride-prejudice":baseById.get(9).coverUrl,
  "open-data-structures":baseById.get(10).coverUrl,
};
const isHttps=value=>{
  try{const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password;}
  catch{return false;}
};

function normalizeRecord(row){
  if(!row||!Number.isSafeInteger(row.id)||row.id<1||
     requiredStrings.some(key=>typeof row[key]!=="string"||!row[key].trim())||
     optionalStrings.some(key=>row[key]!=null&&typeof row[key]!=="string")||
     typeof row.isFree!=="boolean"||typeof row.featured!=="boolean"||
     typeof row.price!=="number"||!Number.isFinite(row.price)||row.price<0||
     row.isFree!==(row.price===0)||
     (row.rating!=null&&(typeof row.rating!=="number"||row.rating<0||row.rating>5))||
     (row.isbn!=null&&!/^\d{13}$/.test(row.isbn))||
     (row.isFree&&!isHttps(row.sourceUrl))||
     (row.audioUrl!=null&&!isHttps(row.audioUrl))||
     !Array.isArray(row.takeaways)||row.takeaways.some(item=>typeof item!=="string"))throw new Error("Unexpected catalogue record");
  const base=baseById.get(row.id);
  // Existing IDs are attached to reader editions and local history. Do not
  // reinterpret an existing ID as a different title or a different access type.
  if(base&&(base.title!==row.title||base.author!==row.author||base.isFree!==row.isFree))throw new Error("Book identity changed");
  const clean=Object.fromEntries(
    ["id",...requiredStrings,...optionalStrings,"isFree","featured","price","rating","pages","publishedYear","takeaways"]
      .map(key=>[key,row[key]??null])
  );
  clean.coverUrl=base?.coverUrl||(Object.hasOwn(coverByKey,row.coverKey)?coverByKey[row.coverKey]:null);
  return clean;
}

async function getCatalogue(){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),3500);
  try{
    const response=await fetch(`${API}/books?limit=${MAX_BOOKS}`,{signal:controller.signal,cache:"no-store"});
    if(!response.ok)throw new Error("Catalogue API unavailable");
    const payload=await response.json();
    if(payload.source!=="mongodb"||!Array.isArray(payload.books)||
       payload.books.length!==payload.total||payload.books.length>MAX_BOOKS)throw new Error("Catalogue response incomplete");
    const books=payload.books.map(normalizeRecord);
    const ids=new Set(books.map(book=>book.id));
    if(ids.size!==books.length||bundledBooks.some(book=>!ids.has(book.id)))throw new Error("Seed missing or duplicate IDs");
    return {books,source:"mongodb"};
  }catch{
    // Explicit offline demo fallback keeps all current book IDs and the
    // existing free readers available when the backend cannot be reached.
    return {books:bundledBooks,source:"local"};
  }finally{clearTimeout(timer);}
}

const catalogue = await getCatalogue();
export const catalogueSource = catalogue.source;
export default catalogue.books;
