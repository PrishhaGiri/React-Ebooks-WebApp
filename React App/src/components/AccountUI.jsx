import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ArrowRight, Bell, BookOpen, Bookmark, HandHeart, Heart, Library, LogOut, Settings, ShoppingBag, UserRound } from "lucide-react";
import { useAuth } from "../context-api/AuthContext";
import { useLibrary } from "../context-api/LibraryContext";
import { useReadingProgress } from "../context-api/ReadingProgressContext";
import { getLibraryEntries } from "../data/readingLibrary";
import { CatalogueCover } from "./BookCard";
import { BackLink, CommercePage } from "./CommerceUI";
import "./Account.css";
import AdminNavLink from "./AdminNavLink";

export function useLocalLibraryEntries() {
  const { savedIds } = useLibrary();
  const {records} = useReadingProgress();
  return getLibraryEntries(savedIds, records);
}

export function AccountPage({ title, description, children, deviceNote }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }
  return (
    <CommercePage>
      <BackLink to="/" >Back to Home</BackLink>
      <div className="kfa-commerce-heading">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="kfa-account-layout">
        <aside className="kfa-account-sidebar">
          <div className="kfa-account-identity">
            <div className="kfa-account-avatar"><UserRound size={26} strokeWidth={1.6} aria-hidden="true" /></div>
            <div><strong>My account</strong><span><span aria-hidden="true" className="kfa-account-status-dot" /> Signed in</span></div>
          </div>
          <nav aria-label="Account navigation" className="kfa-account-nav">
            <NavLink to="/profile" className={({isActive}) => isActive ? "kfa-account-nav-active" : undefined}><UserRound size={18} aria-hidden="true" /> My Profile</NavLink>
            <NavLink to="/my-library" className={({isActive}) => isActive ? "kfa-account-nav-active" : undefined}><Library size={18} aria-hidden="true" /> My Library</NavLink>
            <NavLink to="/orders" className={({isActive}) => isActive ? "kfa-account-nav-active" : undefined}><ShoppingBag size={18} aria-hidden="true" /> Orders</NavLink>
            <NavLink to="/wishlist" className={({isActive}) => isActive ? "kfa-account-nav-active" : undefined}><Heart size={18} aria-hidden="true" /> Wishlist</NavLink>
            <NavLink to="/sponsored-access" className={({isActive}) => isActive ? "kfa-account-nav-active" : undefined}><HandHeart size={18} aria-hidden="true" /> Sponsored Access</NavLink>
            <NavLink to="/notifications" className={({isActive}) => isActive ? "kfa-account-nav-active" : undefined}><Bell size={18} aria-hidden="true" /> Notifications</NavLink>
            <NavLink to="/settings" className={({isActive}) => isActive ? "kfa-account-nav-active" : undefined}><Settings size={18} aria-hidden="true" /> Settings</NavLink>
            <AdminNavLink/>
            <button type="button" className="kfa-account-logout" onClick={handleLogout}><LogOut size={18} aria-hidden="true" /> Logout</button>
          </nav>
        </aside>
        <div className="kfa-account-content">
          {children}
          <p className="kfa-account-device-note">
            {deviceNote ?? "Saved free books, confirmed reading positions and bookmarks sync to your account. Guest reading history stays separate. Reading defaults sync; individual reader display controls remain device-local."}
          </p>
        </div>
      </div>
    </CommercePage>
  );
}

export function LibraryBookCard({ entry, canSave = true }) {
  const { book, reading, saved } = entry;
  const { toggleSaved, isBusy } = useLibrary();
  return (
    <article className="kfa-library-card">
      <div className="kfa-library-book-top">
        <Link to={`/books/${book.id}`} className="kfa-library-cover" aria-label={`Details for ${book.title}`}>
          <CatalogueCover book={book} className="w-full" />
        </Link>
        <div className="kfa-library-info">
          <span className="kfa-library-free">Free e-book</span>
          <h3><Link to={`/books/${book.id}`}>{book.title}</Link></h3>
          <p>{book.author}</p>
          {reading ? (
            <p className="kfa-library-position">{reading.positionLabel}</p>
          ) : (
            <p className="kfa-library-position">Not started</p>
          )}
          {reading?.bookmarks > 0 && <p className="kfa-library-bookmarks"><Bookmark size={13} aria-hidden="true" /> {reading.bookmarks} {reading.bookmarks === 1 ? "bookmark" : "bookmarks"}</p>}
        </div>
        {canSave && (
          <button type="button" className={`kfa-library-save ${saved ? "kfa-library-saved" : ""}`}
            aria-label={`${saved ? "Remove saved copy of" : "Save"} ${book.title}`}
            title={saved ? "Remove from saved books (reading position is kept)" : "Save to My Library"}
            aria-pressed={saved} disabled={isBusy(book.id)} onClick={() => toggleSaved(book.id)}>
            <Bookmark size={19} strokeWidth={1.8} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
          </button>
        )}
      </div>
      {reading && <div className="kfa-library-progress">
        <div><span>Reading position</span><strong>{reading.progress}%</strong></div>
        <progress value={reading.progress} max={100} aria-label={`${book.title} reading position`} />
      </div>}
      <Link className="kfa-commerce-primary kfa-commerce-block" to={`/books/${book.id}/read`}>
        <BookOpen size={16} aria-hidden="true" /> {reading ? "Continue reading" : "Read free"}
      </Link>
    </article>
  );
}

export function LibraryEmpty({ title = "Your library is empty", description = "Open a free e-book or save one from its details page to start your reading collection." }) {
  return <section className="kfa-account-empty">
    <div className="kfa-account-empty-icon"><BookOpen size={28} strokeWidth={1.6} aria-hidden="true" /></div>
    <h2>{title}</h2>
    <p>{description}</p>
    <Link to="/free-books" className="kfa-commerce-primary">Explore free e-books <ArrowRight size={17} aria-hidden="true" /></Link>
  </section>;
}
