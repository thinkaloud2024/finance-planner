"use client";

import { useMemo, useState } from "react";
import { defaults } from "../../lib/defaults";
import { calculate } from "../../lib/calculations";

type ProfileKey = keyof typeof defaults.profile;
type RetirementKey = keyof typeof defaults.retirement;
type HousingKey = keyof typeof defaults.housing;
type LivingKey = keyof typeof defaults.living;
type ExpenseKey = keyof typeof defaults.expenses;

function money(v: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(v);
}

function percent(v: number) {
  return `${(v * 100).toFixed(1)}%`;
}

function PieChartCard({ items }: { items: { label: string; value: number }[] }) {
  const total = items.reduce((sum, x) => sum + x.value, 0);
  const radius = 88;
  const cx = 110;
  const cy = 110;
  const colors = [
    "#2563eb","#7c3aed","#0891b2","#059669","#ea580c",
    "#dc2626","#ca8a04","#0f766e","#9333ea","#475569",
    "#db2777","#65a30d"
  ];

  function polarToCartesian(cx2: number, cy2: number, r: number, angleDeg: number) {
    const angleRad = (angleDeg - 90) * Math.PI / 180;
    return { x: cx2 + r * Math.cos(angleRad), y: cy2 + r * Math.sin(angleRad) };
  }

  function describeArc(cx2: number, cy2: number, r: number, startAngle: number, endAngle: number) {
    const start = polarToCartesian(cx2, cy2, r, endAngle);
    const end = polarToCartesian(cx2, cy2, r, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
    return `M ${cx2} ${cy2} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
  }

  let angle = 0;
  const slices = items.map((item, idx) => {
    const sweep = total > 0 ? (item.value / total) * 360 : 0;
    const path = describeArc(cx, cy, radius, angle, angle + sweep);
    const slice = { ...item, path, color: colors[idx % colors.length], pct: total > 0 ? item.value / total : 0 };
    angle += sweep;
    return slice;
  });

  return (
    <div className="card">
      <div className="sectionTitle">Consumption breakdown</div>
      <div className="sectionSub">Monthly spending by category.</div>
      <div className="pieLayout">
        <svg width="220" height="220" viewBox="0 0 220 220" aria-label="Consumption pie chart">
          {slices.map((slice) => (
            <path key={slice.label} d={slice.path} fill={slice.color} stroke="#fff" strokeWidth="2" />
          ))}
          <circle cx="110" cy="110" r="42" fill="#fff" />
          <text x="110" y="104" textAnchor="middle" fontSize="12" fill="#64748b">Monthly</text>
          <text x="110" y="122" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">
            {money(total)}
          </text>
        </svg>

        <div className="legendList">
          {slices.map((slice) => (
            <div key={slice.label} className="legendRow">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="legendSwatch" style={{ background: slice.color }} />
                <span>{slice.label}</span>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 700 }}>{money(slice.value)}</div>
                <div className="smallHint">{(slice.pct * 100).toFixed(1)}%</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ComparisonBars({ buyNow, waitScore }: { buyNow: number; waitScore: number }) {
  const maxVal = Math.max(Math.abs(buyNow), Math.abs(waitScore), 1);
  const buyWidth = Math.max(8, Math.round(Math.abs(buyNow) / maxVal * 100));
  const waitWidth = Math.max(8, Math.round(Math.abs(waitScore) / maxVal * 100));

  return (
    <div className="card">
      <div className="sectionTitle">Buy now vs wait</div>
      <div className="sectionSub">Compare estimated monthly room after housing decisions.</div>
      <div className="barGroup">
        <div className="barLabelRow"><span>Buy now surplus</span><strong>{money(buyNow)}</strong></div>
        <div className="barTrack"><div className="barFill" style={{ width: `${buyWidth}%` }} /></div>

        <div className="barLabelRow" style={{ marginTop: 14 }}><span>Wait scenario surplus</span><strong>{money(waitScore)}</strong></div>
        <div className="barTrack"><div className="barFill alt" style={{ width: `${waitWidth}%` }} /></div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [inputs, setInputs] = useState(JSON.parse(JSON.stringify(defaults)));
  const [activeTab, setActiveTab] = useState("overview");

  const results = useMemo(() => calculate(inputs), [inputs]);

  const profileEntries = Object.entries(inputs.profile) as [ProfileKey, string | number][];
  const retirementEntries = Object.entries(inputs.retirement) as [RetirementKey, number][];
  const housingEntries = Object.entries(inputs.housing) as [HousingKey, number][];
  const livingEntries = Object.entries(inputs.living) as [LivingKey, number][];
  const expenseEntries = Object.entries(inputs.expenses) as [ExpenseKey, number][];

  function updateProfile(key: ProfileKey, value: string) {
    setInputs((prev: typeof defaults) => ({
      ...prev,
      profile: {
        ...prev.profile,
        [key]: key === "name" ? value : (value === "" ? 0 : Number(value))
      }
    }));
  }

  function updateSection(section: "retirement" | "housing" | "living", key: string, value: string) {
    setInputs((prev: typeof defaults) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value === "" ? 0 : Number(value)
      }
    }));
  }

  function updateExpense(key: ExpenseKey, value: string) {
    setInputs((prev: typeof defaults) => ({
      ...prev,
      expenses: {
        ...prev.expenses,
        [key]: value === "" ? 0 : Number(value)
      }
    }));
  }

  function saveLocal() {
    localStorage.setItem("personalFinancePlannerPro", JSON.stringify(inputs));
    alert("Saved in this browser.");
  }

  function loadLocal() {
    const saved = localStorage.getItem("personalFinancePlannerPro");
    if (!saved) {
      alert("No saved data found.");
      return;
    }
    setInputs(JSON.parse(saved));
    alert("Loaded saved data.");
  }

  function resetAll() {
    setInputs(JSON.parse(JSON.stringify(defaults)));
    localStorage.removeItem("personalFinancePlannerPro");
  }

  return (
    <main className="shell">
      <div className="container appGrid">
        <aside className="sidebar">
          <div className="sidebarBrand">Personal Finance</div>
          <div className="sidebarSection">Planner</div>
          <button className={`navItem ${activeTab === "overview" ? "active" : ""}`} onClick={() => setActiveTab("overview")}>Overview</button>
          <button className={`navItem ${activeTab === "retirement" ? "active" : ""}`} onClick={() => setActiveTab("retirement")}>Retirement</button>
          <button className={`navItem ${activeTab === "housing" ? "active" : ""}`} onClick={() => setActiveTab("housing")}>Housing</button>
          <button className={`navItem ${activeTab === "consumption" ? "active" : ""}`} onClick={() => setActiveTab("consumption")}>Consumption</button>
          <button className={`navItem ${activeTab === "timing" ? "active" : ""}`} onClick={() => setActiveTab("timing")}>Buy timing</button>

          <div className="sidebarSection">Actions</div>
          <button className="navGhost" onClick={loadLocal}>Load saved</button>
          <button className="navGhost" onClick={resetAll}>Reset</button>
          <button className="navPrimary" onClick={saveLocal}>Save plan</button>
        </aside>

        <section className="mainContent">
          <section className="hero">
            <span className="badge">Professional Personal Finance App</span>
            <h1 className="title">Hello, {inputs.profile.name}</h1>
            <p className="subtitle">
              Make better retirement, spending, and home-buying decisions with live financial recalculation.
            </p>

            <div className="recommendationBox">
              <div className="recommendationLabel">Recommendation</div>
              <div className="recommendationText">{results.recommendation}</div>
            </div>

            <div className="metrics">
              <div className="card metricCard">
                <div className="metricLabel">Projected assets at retirement</div>
                <div className="metricValue">{money(results.totalProjectedAssetsAtRetirement)}</div>
                <div className="metricHint">Current balance plus future contributions.</div>
              </div>
              <div className="card metricCard">
                <div className="metricLabel">Monthly saving needed</div>
                <div className="metricValue">{money(results.requiredMonthlySavingToCloseGap)}</div>
                <div className="metricHint">Extra saving needed to close the gap.</div>
              </div>
              <div className="card metricCard">
                <div className="metricLabel">Retirement funding gap</div>
                <div className="metricValue">{money(results.retirementFundingGap)}</div>
                <div className="metricHint">Needed assets minus projected assets.</div>
              </div>
              <div className="card metricCard">
                <div className="metricLabel">Annual consumption at retirement</div>
                <div className="metricValue">{money(results.projectedAnnualConsumptionAtRetirement)}</div>
                <div className="metricHint">Inflation-adjusted spending estimate.</div>
              </div>
            </div>

            <div className="progressCard">
              <div className="progressRow">
                <div>
                  <div className="sectionTitle">Retirement funding progress</div>
                  <div className="sectionSub">How close your projected assets are to your estimated retirement need.</div>
                </div>
                <div className="progressPct">{Math.round(results.fundedRatio * 100)}%</div>
              </div>
              <div className="progressTrack">
                <div className="progressFill" style={{ width: `${Math.round(results.fundedRatio * 100)}%` }} />
              </div>
            </div>
          </section>

          {activeTab === "overview" && (
            <div className="overviewGrid">
              <div className="card">
                <div className="sectionTitle">Quick financial snapshot</div>
                <div className="summaryList">
                  <div className="summaryRow"><span>Net monthly income</span><strong>{money(results.netMonthlyIncome)}</strong></div>
                  <div className="summaryRow"><span>Total monthly expenses</span><strong>{money(results.totalExpense)}</strong></div>
                  <div className="summaryRow"><span>Mortgage if buying now</span><strong>{money(results.mortgageMonthlyNow)}</strong></div>
                  <div className="summaryRow"><span>Buy now monthly surplus</span><strong>{money(results.buyNowMonthlySurplus)}</strong></div>
                </div>
              </div>

              <ComparisonBars buyNow={results.buyNowMonthlySurplus} waitScore={results.waitMonthlySurplus} />
              <PieChartCard items={results.expenseBreakdown} />

              <div className="card">
                <div className="sectionTitle">Personal profile</div>
                <div className="sectionSub">Basic details that drive timing and retirement projections.</div>
                <table className="sheetTable compactTable">
                  <thead><tr><th>Field</th><th>Input</th></tr></thead>
                  <tbody>
                    {profileEntries.map(([key, value]) => (
                      <tr key={key}>
                        <td className="cellLabel">{key}</td>
                        <td><input className="cellInput" value={value} onChange={(e) => updateProfile(key, e.target.value)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "retirement" && (
            <div className="contentGrid">
              <section className="sheetWrap">
                <div className="sheetHeader">
                  <div className="sectionTitle">Retirement plan inputs</div>
                  <div className="sectionSub">Adjust growth, inflation, savings, and retirement timing.</div>
                </div>
                <div className="sheetScroller">
                  <table className="sheetTable">
                    <thead><tr><th>Field</th><th>Input</th><th>Display</th></tr></thead>
                    <tbody>
                      {retirementEntries.map(([key, value]) => (
                        <tr key={key}>
                          <td className="cellLabel">{key}</td>
                          <td><input className="cellInput" value={value} onChange={(e) => updateSection("retirement", key, e.target.value)} /></td>
                          <td className="cellInfo">{key.toLowerCase().includes("return") || key.toLowerCase().includes("inflation") ? percent(Number(value)) : money(Number(value))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <aside className="sidePanels">
                <div className="card">
                  <div className="sectionTitle">Retirement results</div>
                  <div className="summaryList">
                    <div className="summaryRow"><span>Years to retirement</span><strong>{results.yearsToRetirement}</strong></div>
                    <div className="summaryRow"><span>Years in retirement</span><strong>{results.yearsInRetirement}</strong></div>
                    <div className="summaryRow"><span>Real return</span><strong>{percent(results.realReturn)}</strong></div>
                    <div className="summaryRow"><span>Retirement need</span><strong>{money(results.retirementNeedAfterSS)}</strong></div>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {activeTab === "housing" && (
            <div className="contentGrid">
              <section className="sheetWrap">
                <div className="sheetHeader">
                  <div className="sectionTitle">Housing plan inputs</div>
                  <div className="sectionSub">Edit income, taxes, home price, and mortgage assumptions.</div>
                </div>
                <div className="sheetScroller">
                  <table className="sheetTable">
                    <thead><tr><th>Field</th><th>Input</th><th>Display</th></tr></thead>
                    <tbody>
                      {housingEntries.map(([key, value]) => (
                        <tr key={key}>
                          <td className="cellLabel">{key}</td>
                          <td><input className="cellInput" value={value} onChange={(e) => updateSection("housing", key, e.target.value)} /></td>
                          <td className="cellInfo">{key.toLowerCase().includes("rate") || key.toLowerCase().includes("pct") ? percent(Number(value)) : money(Number(value))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <aside className="sidePanels">
                <div className="card">
                  <div className="sectionTitle">Housing results</div>
                  <div className="summaryList">
                    <div className="summaryRow"><span>Net monthly income</span><strong>{money(results.netMonthlyIncome)}</strong></div>
                    <div className="summaryRow"><span>Mortgage now</span><strong>{money(results.mortgageMonthlyNow)}</strong></div>
                    <div className="summaryRow"><span>Buy now surplus</span><strong>{money(results.buyNowMonthlySurplus)}</strong></div>
                    <div className="summaryRow"><span>Wait scenario surplus</span><strong>{money(results.waitMonthlySurplus)}</strong></div>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {activeTab === "consumption" && (
            <div className="contentGrid">
              <section className="sheetWrap">
                <div className="sheetHeader">
                  <div className="sectionTitle">Consumption inputs</div>
                  <div className="sectionSub">Edit monthly living costs and category-level spending.</div>
                </div>
                <div className="sheetScroller">
                  <table className="sheetTable">
                    <thead><tr><th>Field</th><th>Input</th><th>Display</th></tr></thead>
                    <tbody>
                      {livingEntries.map(([key, value]) => (
                        <tr key={key}>
                          <td className="cellLabel">{key}</td>
                          <td><input className="cellInput" value={value} onChange={(e) => updateSection("living", key, e.target.value)} /></td>
                          <td className="cellInfo">{money(Number(value))}</td>
                        </tr>
                      ))}
                      {expenseEntries.map(([key, value]) => (
                        <tr key={key}>
                          <td className="cellLabel">{key}</td>
                          <td><input className="cellInput" value={value} onChange={(e) => updateExpense(key, e.target.value)} /></td>
                          <td className="cellInfo">{money(Number(value))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <aside className="sidePanels">
                <PieChartCard items={results.expenseBreakdown} />
              </aside>
            </div>
          )}

          {activeTab === "timing" && (
            <div className="contentGrid">
              <section className="sheetWrap">
                <div className="sheetHeader">
                  <div className="sectionTitle">Buy house timing</div>
                  <div className="sectionSub">See how delaying the purchase affects down payment and affordability.</div>
                </div>
                <div className="sheetScroller">
                  <table className="sheetTable">
                    <thead><tr><th>Decision metric</th><th>Value</th></tr></thead>
                    <tbody>
                      <tr><td className="cellLabel">Wait years</td><td className="cellInfo">{inputs.housing.waitYears}</td></tr>
                      <tr><td className="cellLabel">New down payment after waiting</td><td className="cellInfo">{money(results.newDownPayment)}</td></tr>
                      <tr><td className="cellLabel">New mortgage after waiting</td><td className="cellInfo">{money(results.newMortgageMonthly)}</td></tr>
                      <tr><td className="cellLabel">Buy now monthly surplus</td><td className="cellInfo">{money(results.buyNowMonthlySurplus)}</td></tr>
                      <tr><td className="cellLabel">Wait scenario monthly surplus</td><td className="cellInfo">{money(results.waitMonthlySurplus)}</td></tr>
                    </tbody>
                  </table>
                </div>
              </section>
              <aside className="sidePanels">
                <ComparisonBars buyNow={results.buyNowMonthlySurplus} waitScore={results.waitMonthlySurplus} />
                <div className="card">
                  <div className="sectionTitle">Interpretation</div>
                  <div className="notice" style={{ marginTop: 12 }}>
                    Positive surplus means more monthly breathing room. Compare the two bars to see whether waiting creates a safer housing decision.
                  </div>
                </div>
              </aside>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
