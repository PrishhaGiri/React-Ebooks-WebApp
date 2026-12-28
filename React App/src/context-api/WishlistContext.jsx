import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import books from "../data/books";
import { useAuth } from "./AuthContext";
import { useRemoteCollection } from "./useRemoteCollection";
import { CollectionMutationNotice } from "../components/CollectionSync";

const WishlistContext=createContext(null);
const STORAGE_KEY="kfa-wishlist-v1";
const catalogue=new Map(books.map(book=>[String(book.id),book]));
function validIds(ids){
  return Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==="string"||typeof id==="number").map(String))].filter(id=>catalogue.has(id)):[];
}
function loadIds(){try{return validIds(JSON.parse(localStorage.getItem(STORAGE_KEY)));}catch{return [];}}
function GuestWishlist({children}){
  const [ids,setIds]=useState(loadIds);
  const [storageAvailable,setStorageAvailable]=useState(true);
  useEffect(()=>{
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(ids));setStorageAvailable(true);}
    catch{setStorageAvailable(false);}
  },[ids]);
  useEffect(()=>{
    const sync=event=>{if(event.key===STORAGE_KEY||event.key===null)setIds(loadIds());};
    window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync);
  },[]);
  const value=useMemo(()=>({
    items:ids.map(id=>catalogue.get(id)),itemCount:ids.length,storageAvailable,
    source:"guest",ready:true,loading:false,isBusy:()=>false,
    isWishlisted:id=>ids.includes(String(id)),
    toggleWishlist:id=>setIds(previous=>{
      const key=String(id);if(!catalogue.has(key))return previous;
      return previous.includes(key)?previous.filter(item=>item!==key):[...previous,key];
    }),
    removeFromWishlist:id=>setIds(previous=>previous.filter(item=>item!==String(id))),
  }),[ids,storageAvailable]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

function AccountWishlist({token,children}){
  const remote=useRemoteCollection(token,"wishlist",validIds);
  const value={...remote,items:remote.ids.map(id=>catalogue.get(id)).filter(Boolean),itemCount:remote.ids.length,
    isWishlisted:id=>remote.ids.includes(String(id)),toggleWishlist:remote.toggle,removeFromWishlist:remote.remove};
  return <WishlistContext.Provider value={value}>{children}<CollectionMutationNotice collection={remote} name="wishlist"/></WishlistContext.Provider>;
}
export function WishlistProvider({children}){
  const {token}=useAuth();
  return token?<AccountWishlist key={token} token={token}>{children}</AccountWishlist>:<GuestWishlist>{children}</GuestWishlist>;
}
export function useWishlist(){
  const context=useContext(WishlistContext);
  if(!context)throw new Error("useWishlist must be used inside WishlistProvider.");
  return context;
}
