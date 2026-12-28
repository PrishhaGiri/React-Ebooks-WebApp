import React, { createContext, useContext } from "react";
import { validSavedIds } from "../data/readingLibrary";
import { useAuth } from "./AuthContext";
import { useRemoteCollection } from "./useRemoteCollection";
import { ReadingProgressProvider } from "./ReadingProgressContext";
import { CollectionMutationNotice } from "../components/CollectionSync";

const LibraryContext=createContext(null);
const guest={savedIds:[],source:"guest",loading:false,ready:false,storageAvailable:true,
  isBusy:()=>true,isSaved:()=>false,toggleSaved:()=>{}};

function AccountLibrary({token,children}){
  const remote=useRemoteCollection(token,"library",validSavedIds);
  const value={...remote,savedIds:remote.ids,isSaved:id=>remote.ids.includes(String(id)),toggleSaved:remote.toggle};
  return <LibraryContext.Provider value={value}><ReadingProgressProvider>{children}</ReadingProgressProvider><CollectionMutationNotice collection={remote} name="library"/></LibraryContext.Provider>;
}
export function LibraryProvider({children}){
  const {token}=useAuth();
  // Deliberately do not claim/import kfa-library-v1, which was shared by
  // every visitor to this browser. It remains intact for manual reference.
  return token?<AccountLibrary key={token} token={token}>{children}</AccountLibrary>:<LibraryContext.Provider value={guest}><ReadingProgressProvider>{children}</ReadingProgressProvider></LibraryContext.Provider>;
}
export function useLibrary(){
  const context=useContext(LibraryContext);
  if(!context)throw new Error("useLibrary must be used inside LibraryProvider.");
  return context;
}
