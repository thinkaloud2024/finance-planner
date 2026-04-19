import Link from "next/link";

export default function Home() {
  return (
    <main className="shell">
      <div className="container">
        <section className="hero heroHome">
          <div>
            <span className="badge">Professional Version</span>
            <h1 className="title">Personal Finance Planner</h1>
            <p className="subtitle">
              Plan retirement, understand spending, and decide when buying a home makes sense — all in one polished dashboard that recalculates instantly.
            </p>
            <div className="actions">
              <Link href="/dashboard" className="btn primary">Open Planner</Link>
              <Link href="/import" className="btn">View Data Model</Link>
            </div>
          </div>
          <div className="heroPanel">
            <div className="heroPanelLabel">What this app does</div>
            <div className="heroPanelTitle">Turn inputs into decisions</div>
            <div className="heroPanelText">
              It transforms raw financial inputs into clear recommendations for retirement readiness, spending control, and home-buying timing.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
