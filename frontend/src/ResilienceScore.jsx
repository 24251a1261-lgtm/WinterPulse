import { API_BASE_URL } from "./config";

import { useState } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Activity
} from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const API = API_BASE_URL;

export default function ResilienceScore({ infrastructure }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const calculateResilience = async () => {
    if (!infrastructure?.nodes?.length) {
      setError("Infrastructure data is not available.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setData(null);

      const nodes = infrastructure.nodes;

      const scenarios = await Promise.all(
        nodes.map(async node => {
          const response = await fetch(`${API}/analyze/${node.id}`);
          const result = await response.json();

          if (!response.ok) {
            throw new Error(
              result.detail || `Analysis failed for ${node.name}`
            );
          }

          const maximumPossibleRisk = nodes
            .filter(item => item.id !== node.id)
            .reduce((sum, item) => sum + item.criticality, 0);

          const normalizedImpact = maximumPossibleRisk > 0
            ? result.total_risk_score / maximumPossibleRisk
            : 0;

          return {
            id: node.id,
            name: node.name,
            risk: result.total_risk_score,
            affected: result.affected_count,
            normalizedImpact
          };
        })
      );

      const averageImpact =
        scenarios.reduce(
          (sum, item) => sum + item.normalizedImpact,
          0
        ) / scenarios.length;

      const score = Math.max(
        0,
        Math.min(100, Math.round((1 - averageImpact) * 100))
      );

      const sorted = [...scenarios].sort(
        (a, b) => b.normalizedImpact - a.normalizedImpact
      );

      let rating = "Critical";
      if (score >= 85) rating = "Highly resilient";
      else if (score >= 70) rating = "Resilient";
      else if (score >= 50) rating = "Moderately resilient";
      else if (score >= 30) rating = "Vulnerable";

      setData({
        score,
        rating,
        averageImpact: Number((averageImpact * 100).toFixed(1)),
        scenarios: sorted,
        totalScenarios: scenarios.length,
        mostVulnerable: sorted[0]
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = data
    ? data.score >= 70
      ? "#55d9b0"
      : data.score >= 40
        ? "#e8ad55"
        : "#ef6976"
    : "#55d9b0";

  return (
    <article className="surface resilience-panel">
      <div className="section-head">
        <div>
          <div className="eyebrow">NETWORK HEALTH / RESILIENCE INTELLIGENCE</div>
          <h2>System-wide resilience score</h2>
          <p>
            Evaluate network robustness against every single-component
            failure in the configured infrastructure model.
          </p>
        </div>

        <span className="round-icon">
          <ShieldCheck size={19} />
        </span>
      </div>

      <button
        className="primary-button"
        onClick={calculateResilience}
        disabled={loading || !infrastructure?.nodes?.length}
      >
        <RefreshCw
          size={15}
          className={loading ? "spin" : ""}
        />
        {loading ? "Evaluating infrastructure..." : "Calculate resilience"}
      </button>

      {error && (
        <div className="error-banner" style={{ marginTop: 16 }}>
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <>
          <div className="resilience-score-layout">
            <div
              className="resilience-score-circle"
              style={{
                "--score-color": scoreColor,
                "--score-angle": `${data.score * 3.6}deg`
              }}
            >
              <div className="resilience-score-inner">
                <strong>{data.score}</strong>
                <span>OUT OF 100</span>
              </div>
            </div>

            <div className="resilience-description">
              <div className="eyebrow">INFRASTRUCTURE RESILIENCE</div>
              <h3>{data.rating}</h3>
              <p>
                The model estimates an average normalized cascading
                impact of {data.averageImpact}% across all tested
                single-component failure scenarios.
              </p>
              <div className="resilience-stat">
                <Activity size={16} />
                {data.totalScenarios} failure scenarios evaluated
              </div>
            </div>
          </div>

          <div className="metric-grid" style={{ marginTop: 22 }}>
            <div className="metric-card">
              <div className="metric-heading">RESILIENCE SCORE</div>
              <strong className="metric-value">{data.score}/100</strong>
              <span className="metric-note">Higher is better</span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">AVERAGE CASCADE IMPACT</div>
              <strong className="metric-value">
                {data.averageImpact}%
              </strong>
              <span className="metric-note">Normalized impact</span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">MOST VULNERABLE</div>
              <strong className="metric-value resilience-name">
                {data.mostVulnerable.name}
              </strong>
              <span className="metric-note">
                {data.mostVulnerable.affected} services affected
              </span>
            </div>
          </div>

          <div style={{ marginTop: 25 }}>
            <div className="eyebrow">NETWORK VULNERABILITY</div>
            <h3>Highest-impact failure scenarios</h3>

            <div style={{ height: 300, marginTop: 12 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.scenarios.slice(0, 5)}
                  layout="vertical"
                  margin={{
                    top: 5,
                    right: 20,
                    left: 15,
                    bottom: 5
                  }}
                >
                  <CartesianGrid
                    stroke="#294156"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    type="number"
                    stroke="#8199ac"
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={135}
                    stroke="#8199ac"
                    fontSize={10}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#102538",
                      border: "1px solid #31516a",
                      borderRadius: 8,
                      color: "#eaf2f8"
                    }}
                  />
                  <Bar
                    dataKey="risk"
                    name="Cascading risk"
                    fill="#e8ad55"
                    radius={[0, 5, 5, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="disclaimer" style={{ marginTop: 18 }}>
            <AlertTriangle size={17} />
            <p>
              This is a model-derived comparative resilience indicator,
              not a certified engineering standard. It assumes each
              infrastructure component fails individually and uses
              configured criticality weights and the 72-hour horizon.
              Simultaneous failures and real-world operating conditions
              are not included.
            </p>
          </div>
        </>
      )}
    </article>
  );
}
