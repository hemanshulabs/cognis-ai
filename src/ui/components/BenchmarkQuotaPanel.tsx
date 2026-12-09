import { useEffect, useState } from "react";
import type { QuotaSnapshot } from "../../shared/types";

export function BenchmarkQuotaPanel() {
  const [quotas, setQuotas] = useState<QuotaSnapshot | null>(null);

  useEffect(() => {
    fetch("/api/admin/quotas")
      .then((res) => res.json() as Promise<QuotaSnapshot>)
      .then((data) => setQuotas(data))
      .catch(() => setQuotas(null));
  }, []);

  return (
    <section className="card">
      <h2 style={{ marginTop: 0 }}>Free-Tier Quota Monitor & Benchmarks</h2>
      <div className="grid">
        <div className="card">
          <div style={{ color: "var(--muted)", fontSize: "12px" }}>Gemini Requests (Daily)</div>
          <div className="metric-value">
            {quotas ? `${quotas.geminiRequests.used} / ${quotas.geminiRequests.cap}` : "—"}
          </div>
        </div>
        <div className="card">
          <div style={{ color: "var(--muted)", fontSize: "12px" }}>Workers AI Neurons (Daily)</div>
          <div className="metric-value">
            {quotas ? `${quotas.workersAiNeurons.used} / ${quotas.workersAiNeurons.cap}` : "—"}
          </div>
        </div>
        <div className="card">
          <div style={{ color: "var(--muted)", fontSize: "12px" }}>Queue Ops (Daily)</div>
          <div className="metric-value">
            {quotas ? `${quotas.queueOps.used} / ${quotas.queueOps.cap}` : "—"}
          </div>
        </div>
      </div>
    </section>
  );
}
