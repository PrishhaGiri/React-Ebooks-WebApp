import React from "react";
import { AlertCircle, RefreshCw, X } from "lucide-react";
import "./CollectionSync.css";

export function CollectionStatus({ collection, name }){
  if(collection.loading)return <p className="kfa-collection-status" role="status">Loading your {name}…</p>;
  if(collection.ready)return null;
  return <div className="kfa-collection-error" role="alert">
    <AlertCircle size={18} aria-hidden="true"/>
    <div><p>{collection.error||`Unable to load your ${name}.`}</p><button type="button" onClick={collection.retry} disabled={collection.pending?.length>0}><RefreshCw size={14} aria-hidden="true"/> Retry</button></div>
  </div>;
}
export function CollectionMutationNotice({collection,name}){
  if(!collection.mutationError)return null;
  return <div className={`kfa-collection-notice kfa-collection-notice-${name}`} role="alert">
    <AlertCircle size={20} aria-hidden="true"/>
    <div><strong>Could not confirm the save</strong><p>{collection.mutationError}</p>
      <button type="button" disabled={collection.pending?.length>0} onClick={collection.retry}>Reload {name}</button>
    </div>
    <button type="button" aria-label="Dismiss save error" onClick={collection.dismissError}><X size={18}/></button>
  </div>;
}
