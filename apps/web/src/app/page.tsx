import Link from "next/link";

const stages = [
  "Agreement",
  "Obligations",
  "Execution",
  "Evidence",
  "Reconciliation",
  "Resolution",
  "Settlement handoff",
];

export default function Home() {
  return (
    <main className="shell">
      <header className="topbar">
        <Link className="wordmark" href="/" aria-label="AccordRail home">
          <span className="mark" aria-hidden="true">
            A
          </span>
          <span>AccordRail</span>
        </Link>
        <span className="environment">PLATFORM PREVIEW</span>
      </header>

      <section className="hero" aria-labelledby="intro-title">
        <p className="eyebrow">COMMERCIAL TRANSACTION INFRASTRUCTURE</p>
        <h1 id="intro-title">
          From agreement
          <br />
          to completed transaction.
        </h1>
        <p className="intro">
          AccordRail connects what organizations agree to with what happens
          next: obligations, execution, evidence, reconciliation, and an
          authorized settlement handoff.
        </p>
        <div className="rule" />
        <p className="section-label">A traceable transaction lifecycle</p>
        <ol className="lifecycle" aria-label="AccordRail transaction lifecycle">
          {stages.map((stage, index) => (
            <li key={stage}>
              <span className="stage-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{stage}</span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="footer">
        <span>Infrastructure for accountable commercial execution.</span>
        <a href="https://github.com/Raizeo/AccordRail">
          Engineering repository <span aria-hidden="true">↗</span>
        </a>
      </footer>
    </main>
  );
}
