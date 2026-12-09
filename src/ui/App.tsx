import { useEffect, useState } from "react";
import { NotificationFeed } from "./components/NotificationFeed";
import { PipelineXray } from "./components/PipelineXray";
import { ScenarioLab } from "./components/ScenarioLab";
import { BenchmarkQuotaPanel } from "./components/BenchmarkQuotaPanel";

type TabId = "feed" | "xray" | "scenarios" | "benchmarks";

interface HealthStatus {
  ok: boolean;
  environment: string;
  llmProvider: string;
  ragEnabled: boolean;
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>("feed");
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json() as Promise<HealthStatus>)
      .then((data) => setHealth(data))
      .catch(() => setHealth(null));
  }, []);

  return (
    <div className="layout">
      <header className="header">
        <div>
          <h1 style={{ margin: 0, fontSize: "22px" }}>Cognis AI — Notification Engine</h1>
          <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: "13px" }}>
            Sensis → Memoris → Auguris → Arbis → Lexis → Nuntis → Vigilis
          </p>
        </div>
        <span className="badge">
          {health ? `${health.environment} · ${health.llmProvider}` : "Connecting..."}
        </span>
      </header>

      <nav className="tabs" aria-label="Dashboard sections">
        <button
          type="button"
          className={`tab-btn ${activeTab === "feed" ? "active" : ""}`}
          onClick={() => setActiveTab("feed")}
        >
          Notification Feed
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "xray" ? "active" : ""}`}
          onClick={() => setActiveTab("xray")}
        >
          Pipeline X-Ray
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "scenarios" ? "active" : ""}`}
          onClick={() => setActiveTab("scenarios")}
        >
          Scenario Lab
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "benchmarks" ? "active" : ""}`}
          onClick={() => setActiveTab("benchmarks")}
        >
          Benchmarks & Quotas
        </button>
      </nav>

      <main>
        {activeTab === "feed" && <NotificationFeed />}
        {activeTab === "xray" && <PipelineXray />}
        {activeTab === "scenarios" && <ScenarioLab />}
        {activeTab === "benchmarks" && <BenchmarkQuotaPanel />}
      </main>
    </div>
  );
}
