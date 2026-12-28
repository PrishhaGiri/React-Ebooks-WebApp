import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Bookmark, Library } from "lucide-react";
import { AccountPage, LibraryBookCard, LibraryEmpty, useLocalLibraryEntries } from "./AccountUI";
import { useLibrary } from "../context-api/LibraryContext";
import { CollectionStatus } from "./CollectionSync";
import { ReadingHistoryStatus } from "./ReaderSync";
import { useReadingProgress } from "../context-api/ReadingProgressContext";

export default function Profile() {
  const entries = useLocalLibraryEntries();
  const collection = useLibrary();
  const progress = useReadingProgress();
  const reading = entries.filter(entry => entry.reading);
  const saved = entries.filter(entry => entry.saved);
  const bookmarkCount = reading.reduce((sum, entry) => sum + entry.reading.bookmarks, 0);
  const metrics = [
    { label: "Books opened", value: progress.ready ? reading.length : "—", Icon: BookOpen },
    { label: "Saved books", value: collection.ready ? saved.length : "—", Icon: Library },
    { label: "Bookmarks", value: progress.ready ? bookmarkCount : "—", Icon: Bookmark },
  ];
  return (
    <AccountPage title="My Profile" description="Your reading activity and saved collection.">
      <section className="kfa-account-panel" aria-labelledby="overview-heading">
        <div className="kfa-account-panel-heading">
          <h2 id="overview-heading">Reading overview</h2>
          <Link to="/my-library" className="kfa-account-link">My Library <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        <div className="kfa-account-metrics">
          {metrics.map(({label,value,Icon}) => (
            <div className="kfa-account-metric" key={label}>
              <Icon size={21} strokeWidth={1.7} aria-hidden="true"/>
              <strong>{value}</strong><span>{label}</span>
            </div>
          ))}
        </div>
      </section>
      {!collection.ready && <CollectionStatus collection={collection} name="library" />}
      <ReadingHistoryStatus />
      {progress.ready && (reading.length > 0 ? (
        <section aria-labelledby="resume-reading-heading">
          <div className="kfa-account-panel-heading kfa-account-section-heading">
            <h2 id="resume-reading-heading">Continue reading</h2>
            <Link to="/my-library" className="kfa-account-link">View all <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          <div className="kfa-library-grid">
            {reading.slice(0,2).map(entry => <LibraryBookCard key={entry.book.id} entry={entry} canSave={false} />)}
          </div>
        </section>
      ) : <LibraryEmpty title="Start your reading journey" description="Discover a free e-book and your reading position will appear here." />)}
    </AccountPage>
  );
}
