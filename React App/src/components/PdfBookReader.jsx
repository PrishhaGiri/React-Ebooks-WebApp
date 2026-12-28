import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BookOpen, Bookmark, ChevronLeft, ChevronRight, ExternalLink, Minus, Plus } from "lucide-react";
import { getDocument, GlobalWorkerOptions, TextLayer } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import contents from "../data/reader/open-data-structures-contents.json";
import "./BookReader.css";
import { ReaderSyncStatus, useSaveReading } from "./ReaderSync";

GlobalWorkerOptions.workerSrc = workerUrl;

const clamp = (number, min, max) => Math.min(max, Math.max(min, number));
const storageKey = "kfa-pdf-reader-v1-10";

function storedPreferences(mode, initialProgress) {
  try {
    let saved = JSON.parse(localStorage.getItem(mode === "guest" ? storageKey : "kfa-reader-display-v1-10")) || {};
    if (mode !== "guest") saved = {zoom: saved.zoom, ...(initialProgress || {})};
    return {
      page: Number.isInteger(saved.page) ? Math.max(1, saved.page) : 1,
      bookmarks: Array.isArray(saved.bookmarks) ? saved.bookmarks.filter(n => Number.isInteger(n) && n > 0) : [],
      zoom: Number.isFinite(saved.zoom) ? clamp(saved.zoom, 0.75, 2) : 1,
    };
  } catch { return { page: initialProgress?.page || 1, bookmarks: initialProgress?.bookmarks || [], zoom: 1 }; }
}

export default function PdfBookReader({ book, mode, initialProgress }) {
  const [initial] = useState(() => storedPreferences(mode, initialProgress));
  const [doc, setDoc] = useState(null);
  const [page, setPage] = useState(initial.page);
  const [pageInput, setPageInput] = useState(String(initial.page));
  const [zoom, setZoom] = useState(initial.zoom);
  const [bookmarks, setBookmarks] = useState(initial.bookmarks);
  const [fitWidth, setFitWidth] = useState(0);
  const [loadingError, setLoadingError] = useState(false);
  const [pageError, setPageError] = useState(false);
  const [rendering, setRendering] = useState(true);
  const viewerRef = useRef(null);
  const pageRef = useRef(null);
  const total = doc?.numPages ?? 334;
  const currentSection = contents.reduce((selected, section, index) => section.page <= page ? index : selected, 0);
  const marked = bookmarks.includes(page);
  const progress = Math.round(((page - 1) / Math.max(1, total - 1)) * 100);

  useEffect(() => {
    let active = true;
    const task = getDocument({ url: book.pdfUrl, isEvalSupported: false });
    task.promise.then(pdf => {
      if (!active) return;
      setDoc(pdf);
      const next = clamp(initial.page, 1, pdf.numPages);
      setPage(next);
      setPageInput(String(next));
    }).catch(() => { if (active) setLoadingError(true); });
    return () => { active = false; task.destroy().catch(() => {}); };
  }, [book.pdfUrl, initial.page]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const measure = () => setFitWidth(Math.max(100, Math.min(690, viewer.clientWidth - 24)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewer);
    return () => observer.disconnect();
  }, []);

  useSaveReading(mode, book.bookId, { page, bookmarks }, { zoom }, storageKey);

  useEffect(() => {
    const target = pageRef.current;
    if (!doc || !fitWidth || !target) return;
    let active = true;
    let renderTask;
    let textTask;
    setPageError(false);
    setRendering(true);
    target.replaceChildren();

    async function display() {
      const pdfPage = await doc.getPage(page);
      if (!active) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const scale = fitWidth * zoom / base.width;
      const viewport = pdfPage.getViewport({ scale });
      const outputScale = Math.min(window.devicePixelRatio || 1, 2);
      const sheet = document.createElement("div");
      sheet.className = "kfa-pdf-sheet";
      sheet.style.width = `${viewport.width}px`;
      sheet.style.height = `${viewport.height}px`;
      sheet.style.setProperty("--total-scale-factor", String(scale));
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      canvas.setAttribute("aria-hidden", "true");
      sheet.appendChild(canvas);

      renderTask = pdfPage.render({
        canvas, viewport,
        transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
      });
      await renderTask.promise;
      if (!active) return;
      target.replaceChildren(sheet);
      setRendering(false);

      // PDF.js text layer keeps the underlying page text selectable.
      // The untouched PDF is also available for native readers/assistive tools.
      try {
        const text = document.createElement("div");
        text.className = "kfa-pdf-text-layer";
        sheet.appendChild(text);
        textTask = new TextLayer({ textContentSource: pdfPage.streamTextContent(), container: text, viewport });
        await textTask.render();
      } catch { /* Page image stays available if text extraction is limited. */ }
    }

    display().catch(() => {
      if (active) { setRendering(false); setPageError(true); }
    });
    return () => {
      active = false;
      renderTask?.cancel();
      textTask?.cancel();
    };
  }, [doc, page, fitWidth, zoom]);

  function goTo(value) {
    if (!Number.isFinite(value)) { setPageInput(String(page)); return; }
    const next = clamp(Math.round(value), 1, total);
    setPage(next);
    setPageInput(String(next));
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function toggleBookmark() {
    setBookmarks(previous => previous.includes(page) ? previous.filter(n => n !== page) : [...previous, page].sort((a, b) => a - b));
  }

  return (
    <div className="kfa-reader">
      <header className="kfa-reader-header">
        <div className="kfa-reader-header-inner">
          <Link className="kfa-reader-back" to={`/books/${book.bookId}`}><ArrowLeft size={19} /> <span>Back to book</span></Link>
          <Link to="/" className="kfa-reader-brand"><BookOpen size={25} strokeWidth={1.65} /><span>Knowledge for All</span></Link>
          <button type="button" className={`kfa-reader-bookmark ${marked ? "is-marked" : ""}`} aria-pressed={marked} onClick={toggleBookmark}>
            <Bookmark size={19} fill={marked ? "currentColor" : "none"} /><span>{marked ? "Bookmarked" : "Bookmark"}</span>
          </button>
        </div>
      </header>

      <div className="kfa-reader-layout">
        <aside className="kfa-reader-sidebar" aria-label="Textbook contents">
          <div className="kfa-reader-sidebar-heading">
            <span className="kfa-reader-eyebrow">Reading now</span>
            <h2>{book.title}</h2><p>{book.author}</p><p>{book.edition}</p>
          </div>
          <div className="kfa-reader-progress">
            <div><span>Reading position</span><strong>{progress}%</strong></div>
            <progress value={progress} max={100} aria-label="Reading position" />
          </div>
          <nav className="kfa-reader-chapters" aria-label="Table of contents">
            <h3>Contents</h3>
            {contents.map((section, i) => (
              <button key={section.title} type="button" aria-current={currentSection === i ? "location" : undefined}
                className={currentSection === i ? "is-active" : ""} onClick={() => goTo(section.page)}>
                <span className="kfa-pdf-contents-page">{section.page}</span><span>{section.title}</span>
              </button>
            ))}
          </nav>
          {bookmarks.length > 0 && <nav className="kfa-reader-chapters" aria-label="Saved bookmarks"><h3>Bookmarks</h3>
            {bookmarks.map(n => <button key={n} type="button" onClick={() => goTo(n)}><Bookmark size={14} /><span>PDF page {n}</span></button>)}
          </nav>}
          <p className="kfa-reader-local-note">{mode === "guest" ? "Your PDF page and bookmarks are saved in this browser." : mode === "account" ? "Your account keeps your PDF position and bookmarks." : "Reading without saving."}</p>
        </aside>

        <main className="kfa-reader-main">
          <div className="kfa-reader-mobile-nav">
            <label htmlFor="kfa-pdf-contents">Contents · {progress}%</label>
            <select id="kfa-pdf-contents" value={currentSection} onChange={e => goTo(contents[Number(e.target.value)].page)}>
              {contents.map((section, i) => <option value={i} key={section.title}>{section.title}</option>)}
            </select>
            {bookmarks.length > 0 && <select aria-label="Go to saved bookmark" value="" onChange={e => { if(e.target.value) goTo(Number(e.target.value)); }}>
              <option value="">Go to a saved bookmark</option>
              {bookmarks.map(n => <option key={n} value={n}>PDF page {n}</option>)}
            </select>}
          </div>

          <section className="kfa-reader-tools kfa-pdf-tools" aria-label="PDF reading controls">
            <form className="kfa-pdf-page-control" onSubmit={e => { e.preventDefault(); goTo(Number(pageInput)); }}>
              <button type="button" disabled={page <= 1} aria-label="Previous PDF page" onClick={() => goTo(page - 1)}><ChevronLeft size={18} /></button>
              <input type="number" min="1" max={total} aria-label="PDF page number" value={pageInput} onChange={e => setPageInput(e.target.value)} onBlur={() => { if (pageInput === "") setPageInput(String(page)); }} />
              <span> / {total}</span>
              <button type="submit" className="kfa-pdf-go">Go</button>
              <button type="button" disabled={page >= total} aria-label="Next PDF page" onClick={() => goTo(page + 1)}><ChevronRight size={18} /></button>
            </form>
            <div className="kfa-reader-font-options" role="group" aria-label="Page zoom">
              <button type="button" disabled={zoom <= .75} aria-label="Zoom out" onClick={() => setZoom(v => Math.max(.75, v - .25))}><Minus size={16} /></button>
              <button type="button" title="Reset to fit width" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
              <button type="button" disabled={zoom >= 2} aria-label="Zoom in" onClick={() => setZoom(v => Math.min(2, v + .25))}><Plus size={16} /></button>
            </div>
            <a className="kfa-pdf-open" href={book.pdfUrl} target="_blank" rel="noreferrer">Open PDF <ExternalLink size={14} /></a>
          </section>
          <ReaderSyncStatus bookId={book.bookId} mode={mode} />
          <div className="kfa-pdf-viewer" ref={viewerRef} aria-label={`Textbook page ${page} of ${total}`}>
            {loadingError || pageError ? (
              <div className="kfa-pdf-message" role="alert">
                This PDF page could not load here. <a href={book.pdfUrl} target="_blank" rel="noreferrer">Open the original PDF</a>.
              </div>
            ) : rendering ? <p role="status" className="kfa-pdf-message">Loading page {page}…</p> : null}
            <div className="kfa-pdf-page" ref={pageRef} />
          </div>
          <div className="kfa-reader-chapter-controls kfa-pdf-bottom">
            <button type="button" disabled={page <= 1} onClick={() => goTo(page - 1)}><ChevronLeft size={19} /> Previous page</button>
            <span>PDF page {page} of {total}</span>
            <button type="button" disabled={page >= total} onClick={() => goTo(page + 1)}>Next page <ChevronRight size={19} /></button>
          </div>
          <footer className="kfa-reader-source">
            <p>{book.title} (in Java), Edition 0.1G by Pat Morin. Original unmodified PDF from the Open Data Structures project.</p>
            <p>PDF layout preserves the diagrams, equations, code and printed pages. Narration and reflowable text themes are not provided for this format.</p>
            <p><a href={book.sourceUrl} target="_blank" rel="noreferrer">Author’s website</a> · <a href={book.licenseUrl} target="_blank" rel="noreferrer">CC BY 2.5 Canada</a></p>
          </footer>
        </main>
      </div>
    </div>
  );
}
