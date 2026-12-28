import React, { useState } from "react";
import { useLibrary } from "../context-api/LibraryContext";
import { CollectionStatus } from "./CollectionSync";
import { ReadingHistoryStatus } from "./ReaderSync";
import { useReadingProgress } from "../context-api/ReadingProgressContext";
import { AccountPage, LibraryBookCard, LibraryEmpty, useLocalLibraryEntries } from "./AccountUI";

export default function MyLibrary() {
  const entries = useLocalLibraryEntries();
  const collection = useLibrary();
  const progress = useReadingProgress();
  const [filter,setFilter] = useState("all");
  const counts = {all:entries.length, reading:entries.filter(entry=>entry.reading).length, saved:entries.filter(entry=>entry.saved).length};
  const shown = entries.filter(entry=>filter === "all" || (filter === "reading" && entry.reading) || (filter === "saved" && entry.saved));
  const filters = [
    {id:"all",label:"All books"},
    {id:"saved",label:"Saved books"},
    {id:"reading",label:"Continue reading"},
  ];
  return (
    <AccountPage title="My Library" description="Your saved free e-books and reading history across devices.">
      <div className="kfa-library-filter-row">
        <div role="group" aria-label="Filter library" className="kfa-library-filters">
          {filters.map(item=><button type="button" key={item.id} aria-pressed={filter===item.id}
            onClick={()=>setFilter(item.id)} className={filter===item.id ? "kfa-library-filter-active" : ""}>
            {item.label} <span>{(item.id === "saved" && !collection.ready) || (item.id === "reading" && !progress.ready) || (item.id === "all" && (!collection.ready || !progress.ready)) ? "—" : counts[item.id]}</span>
          </button>)}
        </div>
      </div>
      <ReadingHistoryStatus />
      {filter !== "reading" && !collection.ready ? <CollectionStatus collection={collection} name="library" /> : filter !== "saved" && !progress.ready ? null : shown.length ? (
        <div className="kfa-library-grid">
          {shown.map(entry=><LibraryBookCard entry={entry} key={entry.book.id}/>)}
        </div>
      ) : <LibraryEmpty
        title={filter==="reading"?"No books opened yet":"Your library is empty"}
        description={filter==="saved"?"Use Add to My Library on a free book’s details page, or bookmark its card here.":filter==="reading"?"Open a free e-book to begin reading. Your reading position will be saved here.":undefined}/>}
    </AccountPage>
  );
}
