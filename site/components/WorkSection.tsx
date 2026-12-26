import Link from "next/link";
import { CONTACT_EMAIL, PRODUCT_PATH, Z_HISTORIAN_PATH } from "@/lib/site";

const WORK = [
  { k: "The method", title: "Take Command", text: "A practical way to lead your own life: the book, monthly demonstrations, a masterclass and the Playbook.", href: PRODUCT_PATH, go: "Explore Take Command" },
  { k: "The writing", title: "Essays", text: "One idea at a time on self-command, judgement, leadership and living deliberately.", href: "/blog", go: "Read the essays" },
  { k: "The history", title: "The Z Historian", text: "Documentaries and stories from Zambia's past, researched and told on film and in writing.", href: Z_HISTORIAN_PATH, go: "Explore the history" },
  { k: "In person", title: "Speaking and training", text: "Talks and workshops on leadership, strategy and practical AI for teams and institutions.", href: `mailto:${CONTACT_EMAIL}?subject=Speaking%20or%20training%20enquiry`, go: "Send an enquiry" },
];

/** Home page: the four parts of Victor's work, as equal cards. */
export default function WorkSection() {
  return (
    <section className="wrap section">
      <div className="series-head stack">
        <p className="eyebrow">One Mission</p>
        <h2 className="serif">Four Lines of Effort</h2>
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
