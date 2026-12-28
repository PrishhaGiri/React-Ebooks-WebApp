import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, HandHeart, Info } from "lucide-react";
import { BackLink, CommercePage } from "./CommerceUI";

const content = {
  about: {
    title: "About Knowledge for All",
    description: "Read More. Invest in Yourself. Grow Beyond Limits.",
    sections: [
      {
        title: "Our mission",
        body: "Knowledge for All was created with a simple idea: the opportunity to learn should not depend on how much someone can afford. We aim to make discovering books, reading and personal growth more accessible.",
      },
      {
        title: "What you can explore",
        body: "Discover e-books across personal development, technology, philosophy, literature and business. Read our available free collection, try the adjustable reader and explore an example price-comparison experience.",
      },
      {
        title: "Looking ahead",
        body: "The long-term goal is to offer affordable licensed e-books and explore a responsible sponsored access program for readers who face financial barriers. This is currently a portfolio project demonstrating that idea, not a live bookstore.",
      },
    ],
  },
  privacy: {
    title: "Privacy & demo information",
    description: "Understand how this portfolio demonstration handles your activity.",
    sections: [
      {
        title: "Browser storage",
        body: "Signed-in demo orders, fictional sponsored access requests, wishlist, saved library, reading positions, bookmarks, default reading preferences and notification read status are saved to your individual MongoDB account. Guest reading and wishlist activity, the shopping cart, device-specific book display preferences remain in the browser. Other people sharing that browser may see local activity. Previously stored browser-only demo receipts, requests, preferences and read markers are not imported into accounts.",
      },
      {
        title: "Login and personal information",
        body: "Sign-in and signup use the project's existing authentication system. Use fictional test details when trying the demo and do not submit payment information, identity documents, financial records or other sensitive information. The sponsored access form uses fictional scenarios only.",
      },
      {
        title: "No real commerce",
        body: "Example prices, checkout confirmations and sponsored requests are demonstrations. No money is collected and a demo order does not grant access to a premium title. Administrator review decisions are simulated and no actual sponsorship decision is made. Notifications are in-app activity only.",
      },
      {
        title: "External sources",
        body: "The catalogue may use external cover-image, book and audiobook sources. Following an external link takes you to another service, which may have its own privacy and usage terms. Check the source and edition before downloading or redistributing books.",
      },
    ],
  },
};

const questions = [
  { q: "Do I need an account to read free e-books?", a: "No. Open the free collection, select a book and use the Read Free button where an authorized reading edition is available." },
  { q: "Can I listen to a book?", a: "The text reader offers read-aloud controls when supported by your browser. Some book pages also link to recordings from external audiobook sources." },
  { q: "Will I be charged at checkout?", a: "No. Checkout creates a demo receipt only. No payment details are requested, no money is charged and premium titles are not unlocked." },
  { q: "Are the comparison prices live?", a: "No. The comparison feature displays illustrative prices to demonstrate how comparing stores could work. Check a retailer directly for its actual prices and availability." },
  { q: "How does sponsored access work?", a: "This demo lets signed-in users submit a fictional request using preset options. It does not collect supporting documents or provide real approval, funding or premium-book access. Review decisions are simulated." },
  { q: "Can I keep my reading progress?", a: "Reading progress and bookmarks sync to the signed-in account across devices. Account reading defaults also sync; guest progress and per-book device display preferences remain local to the browser." },
];

export default function SiteInformation({ page }) {
  const help = page === "help";
  const data = help ? {
    title: "Help & FAQ",
    description: "Answers to common questions about the Knowledge for All demo.",
  } : content[page];

  return (
    <CommercePage>
      <BackLink to="/">Back to Home</BackLink>
      <div className="kfa-commerce-heading">
        <h1>{data.title}</h1>
        <p>{data.description}</p>
      </div>
      <div className="kfa-info-layout">
        <section className="kfa-commerce-panel kfa-info-content" aria-label={help ? "Frequently asked questions" : data.title}>
          {help ? questions.map(({ q, a }) => (
            <details className="kfa-info-question" key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          )) : data.sections.map(({ title, body }) => (
            <section className="kfa-info-section" key={title}>
              <h2>{title}</h2>
              <p>{body}</p>
            </section>
          ))}
        </section>
        <aside className="kfa-commerce-panel kfa-info-side">
          <BookOpen size={28} strokeWidth={1.6} aria-hidden="true" />
          <h2>Start exploring</h2>
          <p>Discover the free collection or try the sponsored access demonstration.</p>
          <Link to="/free-books" className="kfa-commerce-primary kfa-commerce-block">View free books <ArrowRight size={17} aria-hidden="true" /></Link>
          <Link to="/sponsored-access" className="kfa-info-secondary"><HandHeart size={18} aria-hidden="true" /> Sponsored access demo</Link>
        </aside>
      </div>
      {page === "privacy" && <div className="kfa-demo-notice kfa-info-notice"><Info size={19} aria-hidden="true" /><p>This is information about the portfolio demo, not a finalized privacy policy for a commercial service.</p></div>}
    </CommercePage>
  );
}
