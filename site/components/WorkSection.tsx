import Link from "next/link";
import { CONTACT_EMAIL, PRODUCT_PATH, Z_HISTORIAN_PATH } from "@/lib/site";

/** Four steps towards one mission, in order: the past, thinking, yourself, others. */
const WORK = [
  { k: "The Z Historian", title: "Learn from the past", text: "Documentaries and stories from Zambia's history, and what they teach us about people, power and choices.", href: Z_HISTORIAN_PATH, go: "Explore the history" },
  { k: "Writing", title: "Think clearly", text: "Essays, articles and books on judgement, character and living deliberately.", href: "/blog", go: "Read the writing" },
  { k: "Take Command", title: "Lead yourself", text: "A practical method for your own life: the book, videos, masterclass, Playbook and tools.", href: PRODUCT_PATH, go: "Explore Take Command" },
  { k: "In person", title: "Lead others", text: "Talks and workshops on leadership, strategy and practical AI for teams and institutions.", href: `mailto:${CONTACT_EMAIL}?subject=Speaking%20or%20training%20enquiry`, go: "Send an enquiry" },
];

/** Home page: the four parts of Victor's work, as equal cards. */
export default function WorkSection() {
  return (
    <section className="wrap section">
      <div className="series-head stack">
        <p className="eyebrow">One Mission</p>
        <h2 className="serif">Four Lines of Effort</h2>
        <p className="lede mission">To help people learn from the past, think clearly, and lead themselves and others well.</p>
      </div>
      <div className="series work">
        {WORK.map((w) => (
          <div key={w.title}>
            <div className="ln-when">{w.k}</div>
            <h3>{w.title}</h3>
            <p>{w.text}</p>
            {w.href.startsWith("/") ? (
              <Link className="readmore" href={w.href}>
                {w.go} <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <a className="readmore" href={w.href}>
                {w.go} <span aria-hidden="true">→</span>
              </a>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
