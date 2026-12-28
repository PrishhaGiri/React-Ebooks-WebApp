import React, { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, BookOpen, Bookmark, ChevronLeft, ChevronRight, Headphones,
  Minus, Moon, Pause, Play, Plus, Square, Sun,
} from "lucide-react";
import { getReaderBook } from "../data/readerBooks";
import { usePreferences } from "../context-api/PreferencesContext";
import "./BookReader.css";
import { ReaderGate, ReaderSyncStatus, useSaveReading } from "./ReaderSync";

const PdfBookReader = lazy(() => import("./PdfBookReader"));

const minSize = 16;
const maxSize = 28;
const themes = ["light", "sepia", "dark"];
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function readSaved(id, chapters, defaults, mode, initialProgress) {
  let saved = {};
  try {
    const key = mode === "guest" ? `kfa-reader-v1-${id}` : `kfa-reader-display-v1-${id}`;
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch { /* Reading still works with storage disabled. */ }
  if (mode !== "guest") saved = {fontSize: saved.fontSize, theme: saved.theme, rate: saved.rate, ...(initialProgress || {})};
  const chapter = clamp(Number.isInteger(saved.chapter) ? saved.chapter : 0, 0, chapters.length - 1);
  const block = clamp(Number.isInteger(saved.block) ? saved.block : 0, 0, chapters[chapter].blocks.length - 1);
  const bookmarks = {};
  for (const [key, value] of Object.entries(saved.bookmarks || {})) {
    const n = Number(key);
    if (Number.isInteger(n) && n >= 0 && n < chapters.length && Number.isInteger(value)) {
      bookmarks[n] = clamp(value, 0, chapters[n].blocks.length - 1);
    }
  }
  return {
    chapter, block, bookmarks,
    fontSize: clamp(Number.isFinite(saved.fontSize) ? saved.fontSize : defaults.fontSize, minSize, maxSize),
    theme: themes.includes(saved.theme) ? saved.theme : defaults.theme,
    rate: [0.8, 1, 1.2, 1.5].includes(saved.rate) ? saved.rate : defaults.rate,
  };
}

function renderText(text, onNote, noteMap, isNotes) {
  const pieces = text.split(/(_[^_]+_|\[\d+\])/g);
  return pieces.map((part, i) => {
    if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    const number = /^\[(\d+)\]$/.exec(part)?.[1];
    if (!isNotes && number && noteMap?.[number]) {
      return <button key={i} type="button" className="kfa-reader-note-link"
        title={`Read endnote ${number}`} onClick={() => onNote(number)}>{part}</button>;
    }
    return part;
  });
}

function speechChunks(text) {
  // Short utterances are more reliable than sending an entire chapter at once.
  const words = text.replace(/_/g, "").replace(/\[\d+\]/g, "").replace(/\s+/g, " ").trim().split(" ");
  const chunks = [];
  let current = "";
  for (const word of words) {
    if (current && current.length + word.length + 1 > 220) {
      chunks.push(current);
      current = "";
    }
    current += (current ? " " : "") + word;
  }
  if (current) chunks.push(current);
  return chunks;
}

function Reader({ book, mode, initialProgress }) {
  const { preferences,source,ready } = usePreferences();
  const [initial] = useState(() => readSaved(book.bookId, book.chapters, preferences, mode, initialProgress));
  const [chapter, setChapter] = useState(initial.chapter);
  const [position, setPosition] = useState(initial.block);
  const [bookmarks, setBookmarks] = useState(initial.bookmarks);
  const [fontSize, setFontSize] = useState(initial.fontSize);
  const [theme, setTheme] = useState(initial.theme);
  const [rate, setRate] = useState(initial.rate);
  const [audio, setAudio] = useState("idle");
  const [audioError, setAudioError] = useState("");
  const [speakingBlock, setSpeakingBlock] = useState(null);
  const [noteReturn, setNoteReturn] = useState(null);

  const chapterData = book.chapters[chapter];
  const articleRef = useRef(null);
  const restoreBlock = useRef(initial.block);
  const speechGeneration = useRef(0);
  const audioRate = useRef(rate);
  const utteranceRef = useRef(null);
  const supported = typeof window !== "undefined" &&
    "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  const marked = Object.hasOwn(bookmarks, chapter);
  const countBefore = book.chapters.slice(0, chapter).reduce((sum, item) => sum + item.blocks.length, 0);
  const countTotal = book.chapters.reduce((sum, item) => sum + item.blocks.length, 0);
  const progress = Math.round(((countBefore + position) / Math.max(1, countTotal - 1)) * 100);

  useSaveReading(mode, book.bookId, { chapter, block: position, bookmarks },
    { fontSize, theme, rate }, `kfa-reader-v1-${book.bookId}`);

  const scrollToBlock = useCallback((block) => {
    if (block === 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      articleRef.current?.querySelector(`[data-reading-block="${block}"]`)
        ?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, []);

  useLayoutEffect(() => {
    scrollToBlock(restoreBlock.current);
  }, [chapter, scrollToBlock]);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const blocks = articleRef.current?.querySelectorAll("[data-reading-block]");
      if (!blocks?.length) return;
      let active = 0;
      // The first passage intersecting the upper part of the reading viewport.
      const header = document.querySelector(".kfa-reader-header");
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
      const toolbarBottom = document.querySelector(".kfa-reader-tools")?.getBoundingClientRect().bottom ?? 0;
      const threshold = Math.min(window.innerHeight * 0.7, Math.max(headerBottom, toolbarBottom) + 42);
      for (let i = 0; i < blocks.length; i++) {
        if (blocks[i].getBoundingClientRect().top <= threshold) active = i;
        else break;
      }
      if (blocks[blocks.length - 1].getBoundingClientRect().bottom <= window.innerHeight - 20) {
        active = blocks.length - 1;
      }
      setPosition(active);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [chapter, fontSize]);

  useEffect(() => { audioRate.current = rate; }, [rate]);
  useEffect(() => () => {
    speechGeneration.current++;
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  function stopAudio() {
    speechGeneration.current++;
    if (supported) {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    }
    utteranceRef.current = null;
    setAudio("idle");
    setSpeakingBlock(null);
  }

  function navigateChapter(next, block = 0) {
    if (next < 0 || next >= book.chapters.length) return;
    stopAudio();
    setAudioError("");
    const nextBlock = clamp(block, 0, book.chapters[next].blocks.length - 1);
    restoreBlock.current = nextBlock;
    setPosition(nextBlock);
    if (next === chapter) scrollToBlock(nextBlock);
    else setChapter(next);
  }

  function openNote(number, fromBlock) {
    const target = book.noteMap?.[number];
    if (!target) return;
    setNoteReturn({ chapter, block: fromBlock });
    navigateChapter(target.chapter, target.block);
  }
  function returnToPassage() {
    if (!noteReturn) return;
    navigateChapter(noteReturn.chapter, noteReturn.block);
    setNoteReturn(null);
  }

  function toggleBookmark() {
    setBookmarks((previous) => {
      const next = { ...previous };
      if (Object.hasOwn(next, chapter)) delete next[chapter];
      else next[chapter] = position;
      return next;
    });
  }

  function playAudio() {
    if (!supported) return;
    const synth = window.speechSynthesis;
    if (audio === "paused") {
      synth.resume();
      setAudio("playing");
      return;
    }
    if (audio === "playing") {
      synth.pause();
      setAudio("paused");
      return;
    }
    stopAudio();
    setAudioError("");
    const generation = ++speechGeneration.current;
    const units = chapterData.blocks.flatMap((block, index) =>
      index < position ? [] : speechChunks(block.text).map((text) => ({ index, text }))
    );
    let unitIndex = 0;
    function next() {
      if (speechGeneration.current !== generation) return;
      if (unitIndex >= units.length) {
        utteranceRef.current = null;
        setAudio("idle");
        setSpeakingBlock(null);
        return;
      }
      const unit = units[unitIndex++];
      const utterance = new window.SpeechSynthesisUtterance(unit.text);
      utterance.lang = "en-US";
      utterance.rate = audioRate.current;
      utterance.onstart = () => {
        if (speechGeneration.current === generation) {
          setSpeakingBlock(unit.index);
          const paragraph = articleRef.current?.querySelector(`[data-reading-block="${unit.index}"]`);
          const rect = paragraph?.getBoundingClientRect();
          const toolbarBottom = document.querySelector(".kfa-reader-tools")?.getBoundingClientRect().bottom ?? 0;
          if (rect && (rect.top > window.innerHeight - 90 || rect.bottom < toolbarBottom + 20)) {
            paragraph.scrollIntoView({ block: "start", behavior: "instant" });
          }
        }
      };
      utterance.onend = next;
      utterance.onerror = () => {
        if (speechGeneration.current === generation) {
          stopAudio();
          setAudioError("Your browser could not start or continue narration. Try another available browser or voice.");
        }
      };
      utteranceRef.current = utterance;
      try { synth.speak(utterance); }
      catch {
        stopAudio();
        setAudioError("Narration is unavailable on this device.");
      }
    }
    setAudio("playing");
    next();
  }

  return (
    <div className={`kfa-reader kfa-reader--${theme}`}>
      <header className="kfa-reader-header">
        <div className="kfa-reader-header-inner">
          <Link className="kfa-reader-back" to={`/books/${book.bookId}`}>
            <ArrowLeft size={19} aria-hidden="true" /> <span>Back to book</span>
          </Link>
          <Link to="/" className="kfa-reader-brand">
            <BookOpen size={25} strokeWidth={1.65} aria-hidden="true" />
            <span>Knowledge for All</span>
          </Link>
          <button type="button" className={`kfa-reader-bookmark ${marked ? "is-marked" : ""}`}
            onClick={toggleBookmark} aria-pressed={marked}>
            <Bookmark size={19} fill={marked ? "currentColor" : "none"} aria-hidden="true" />
            <span>{marked ? "Bookmarked" : "Bookmark"}</span>
          </button>
        </div>
      </header>

      <div className="kfa-reader-layout">
        <aside className="kfa-reader-sidebar" aria-label="Reading navigation">
          <div className="kfa-reader-sidebar-heading">
            <span className="kfa-reader-eyebrow">Reading now</span>
            <h2>{book.title}</h2>
            <p>{book.author}</p>
          </div>
          <div className="kfa-reader-progress">
            <div><span>Reading position</span><strong>{progress}%</strong></div>
            <progress value={progress} max={100} aria-label="Reading position" />
          </div>
          <nav className="kfa-reader-chapters" aria-label="Table of contents">
            <h3>Contents</h3>
            {book.chapters.map((item, index) => (
              <button key={item.title} type="button"
                aria-current={chapter === index ? "location" : undefined}
                className={chapter === index ? "is-active" : ""}
                onClick={() => navigateChapter(index, bookmarks[index] ?? 0)}
                title={Object.hasOwn(bookmarks, index) ? "Go to saved bookmark" : item.title}>
                <span className="kfa-reader-chapter-no">{item.navNumber ?? (index === 0 ? "—" : String(index).padStart(2, "0"))}</span>
                <span>{item.title}</span>
                {Object.hasOwn(bookmarks, index) && <Bookmark size={14} fill="currentColor" aria-label="Bookmarked" />}
              </button>
            ))}
          </nav>
          <p className="kfa-reader-local-note">{mode === "guest" ? "Your reading position and bookmarks are saved in this browser." : mode === "account" ? "Your account keeps your reading position and bookmarks." : "Reading without saving."}</p>
        </aside>

        <main className="kfa-reader-main">
          <div className="kfa-reader-mobile-nav">
            <label htmlFor="kfa-chapter-select">Contents · {progress}%</label>
            <select id="kfa-chapter-select" value={chapter}
              onChange={(e) => { const index = Number(e.target.value); navigateChapter(index, bookmarks[index] ?? 0); }}>
              {book.chapters.map((item, i) => (
                <option key={item.title} value={i}>{item.navNumber ? "" : i ? `${i}. ` : ""}{item.title}{Object.hasOwn(bookmarks, i) ? " (bookmarked)" : ""}</option>
              ))}
            </select>
          </div>

          <section className="kfa-reader-tools" aria-label="Reading preferences">
            <div className="kfa-reader-theme-options" role="group" aria-label="Reading theme">
              {themes.map((value) => (
                <button key={value} type="button" onClick={() => setTheme(value)}
                  aria-label={`${value} theme`} aria-pressed={theme === value} title={`${value} theme`}
                  className={`kfa-reader-theme-${value} ${theme === value ? "is-selected" : ""}`}>
                  {value === "light" ? <Sun size={17} /> : value === "dark" ? <Moon size={17} /> : <span>Aa</span>}
                </button>
              ))}
            </div>
            <div className="kfa-reader-font-options" role="group" aria-label="Font size">
              <button type="button" disabled={fontSize <= minSize} aria-label="Decrease font size" onClick={() => setFontSize((v) => Math.max(minSize, v - 2))}><Minus size={16} /></button>
              <span>{fontSize}px</span>
              <button type="button" disabled={fontSize >= maxSize} aria-label="Increase font size" onClick={() => setFontSize((v) => Math.min(maxSize, v + 2))}><Plus size={16} /></button>
            </div>
            <div className="kfa-reader-audio" role="group" aria-label="Read aloud">
              <Headphones size={18} aria-hidden="true" className="kfa-reader-audio-icon" />
              <button className="kfa-reader-play" type="button" onClick={playAudio} disabled={!supported}
                title={supported ? "Read aloud from your current reading position" : "Read-aloud is unavailable in this browser"}>
                {audio === "playing" ? <Pause size={16} /> : <Play size={16} />}
                {audio === "playing" ? "Pause" : audio === "paused" ? "Resume" : "Read aloud"}
              </button>
              {audio !== "idle" && <button type="button" aria-label="Stop narration" title="Stop narration" onClick={stopAudio}><Square size={15} /></button>}
              <select aria-label="Narration speed" value={rate} onChange={(e) => setRate(Number(e.target.value))} disabled={!supported}>
                {[0.8, 1, 1.2, 1.5].map((value) => <option key={value} value={value}>{value}×</option>)}
              </select>
            </div>
          </section>
          <ReaderSyncStatus bookId={book.bookId} mode={mode} />
          {source==="account"&&!ready&&<p className="kfa-reader-sync-line" role="status">Account reading defaults unavailable; using device or standard defaults.</p>}
          {noteReturn && chapterData.isNotes && <button type="button" className="kfa-reader-note-return" onClick={returnToPassage}><ArrowLeft size={16} /> Back to passage</button>}
          {audioError && <p role="alert" className="kfa-reader-status">{audioError}</p>}
          {!supported && <p className="kfa-reader-status">Read-aloud is not supported by this browser.</p>}

          <article className="kfa-reader-article" ref={articleRef} aria-labelledby="chapter-heading">
            <div className="kfa-reader-article-heading">
              <p className="kfa-reader-eyebrow">{chapterData.label ?? (chapter === 0 ? book.title : `Chapter ${chapter} of ${book.chapters.length - 1}`)}</p>
              <h1 id="chapter-heading">{chapterData.title}</h1>
              <span className="kfa-reader-heading-rule" aria-hidden="true" />
            </div>
            <div className="kfa-reader-prose" style={{ fontSize: `${fontSize}px` }}>
              {chapterData.blocks.map((block, index) => (
                <p key={`${chapter}-${index}`} data-reading-block={index}
                  className={`kfa-reader-block-${block.kind} ${block.kind === "verse" ? "kfa-reader-verse" : ""} ${speakingBlock === index ? "is-speaking" : ""}`}>
                  {block.kind === "break" ? <span aria-hidden="true">✦</span> : renderText(block.text, (number) => openNote(number, index), book.noteMap, chapterData.isNotes)}
                </p>
              ))}
            </div>

            <div className="kfa-reader-chapter-controls">
              <button type="button" onClick={() => navigateChapter(chapter - 1)} disabled={chapter === 0}><ChevronLeft size={19} /> Previous</button>
              <span>{chapterData.label ?? (chapter === 0 ? "Foreword" : `${chapter} / ${book.chapters.length - 1}`)}</span>
              {chapter === book.chapters.length - 1 ? (
                <Link to={`/books/${book.bookId}`}>Finish reading <ChevronRight size={19} /></Link>
              ) : (
                <button type="button" onClick={() => navigateChapter(chapter + 1)}>Next chapter <ChevronRight size={19} /></button>
              )}
            </div>
          </article>

          <footer className="kfa-reader-source">
            <p>{book.sourceCredit ?? `Original text by ${book.author}. Digitized by Charles Aldarondo; HTML version by Al Haines.`}</p>
            <p>{book.rightsNotice ?? "This eBook is for use in the United States and most other parts of the world at no cost and with almost no restrictions. Check the laws in your country before using it."}</p>
            <p><a href={book.sourceUrl} target="_blank" rel="noreferrer">{book.sourceName}</a>
              <span aria-hidden="true"> · </span>
              <a href={book.licenseUrl} target="_blank" rel="noreferrer">Full license and source notice</a>
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}

function LoadingReader({ message = "Opening your book…", error = false }) {
  return (
    <main className="kfa-reader kfa-reader-unavailable">
      <BookOpen size={36} aria-hidden="true" />
      <h1>{message}</h1>
      {error && <Link className="kfa-reader-back" to="/free-books"><ArrowLeft size={18} /> Browse free books</Link>}
    </main>
  );
}

function TextReaderLoader({ entry, mode, initialProgress }) {
  const {loading}=usePreferences();
  const [book, setBook] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    entry.load().then(data => { if (active) setBook(data); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [entry]);
  if (failed) return <LoadingReader message="Unable to open this book. Please refresh and try again." error />;
  return book&&!loading ? <Reader key={book.bookId} book={book} mode={mode} initialProgress={initialProgress} /> : <LoadingReader />;
}

export default function BookReader() {
  const { id } = useParams();
  const entry = getReaderBook(id);
  if (!entry) return <LoadingReader message="This book is not available in the reader yet." error />;
  return <ReaderGate key={id} bookId={id}>{(mode, initialProgress) => entry.kind === "pdf"
    ? <Suspense fallback={<LoadingReader />}><PdfBookReader key={id} book={entry} mode={mode} initialProgress={initialProgress} /></Suspense>
    : <TextReaderLoader key={id} entry={entry} mode={mode} initialProgress={initialProgress} />
  }</ReaderGate>;
}
