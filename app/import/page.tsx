import { defaults } from "../../lib/defaults";

export default function ImportPage() {
  return (
    <main className="shell">
      <div className="container">
        <section className="hero">
          <span className="badge">Structured Inputs</span>
          <h1 className="title">Planner data model</h1>
          <p className="subtitle">
            This page shows the structured input model behind the professional planner.
          </p>
        </section>
        <section className="card" style={{ marginTop: 18 }}>
          <pre className="codeBox">{JSON.stringify(defaults, null, 2)}</pre>
        </section>
      </div>
    </main>
  );
}
