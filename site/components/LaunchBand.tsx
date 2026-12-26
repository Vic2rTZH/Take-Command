/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { countdown, daysToLaunch } from "@/lib/launch";

/** Home page strip for the March launch. Disappears after launch day. */
export default function LaunchBand() {
  const days = daysToLaunch();
  if (days < 0) return null;
  return (
    <section className="lb" aria-labelledby="lb-h">
      <div className="wrap lb-in">
        <div className="ln-mark">
          <img src="/brand/tc-emblem-3d.jpg" alt="Take Command emblem" width={1100} height={1100} />
          <p className="ln-by">by Victor Simz</p>
        </div>
        <div className="lb-text stack">
          <p className="eyebrow">20 March 2027 · {countdown(days)}</p>
          <h2 id="lb-h" className="serif">
            Something new is <i>taking command.</i>
          </h2>
          <p className="lede">Live demonstrations, a masterclass and a Playbook you can work through, with AI as a thinking partner and you in charge.</p>
          <Link className="btn" href="/launch">
            See what&apos;s coming
          </Link>
        </div>
      </div>
    </section>
  );
}
