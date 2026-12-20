import { API_BASE_URL } from "./config";

import { useState } from "react";
import {
  AlertTriangle,
  Activity,
  BarChart3,
  RefreshCw,
  Trophy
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

export default function ScenarioIntelligence({ infrastructure }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runComparison = async () => {
    if (!infrastructure?.nodes?.length) {
      setError("Infrastructure data is not available.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResults([]);

      const comparisons = await Promise.all(
        infrastructure.nodes.map(async node => {
          const response = await fetch(
            `${API}/analyze/${node.id}`
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(
              data.detail || `Could not analyse ${node.name}`
            );
          }

          return {
            id: node.id,
            name: node.name,
            risk: data.total_risk_score,
            affected: data.affected_count,
            level: data.risk_level
          };
        })
      );

      comparisons.sort((a, b) => b.risk - a.risk);
      setResults(comparisons);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const highestRisk = results[0];

  return (
    <article className="surface scenario-intelligence">
      <div className="section-head">
        <div>
          <div className="eyebrow">PREDICTIVE RISK / SCENARIO ANALYSIS</div>
          <h2>Scenario intelligence</h2>
          <p>
            Compare the cascading impact of failures across
            infrastructure components.
          </p>
        </div>

        <span className="round-icon">
          <BarChart3 size={19} />
        </span>
      </div>

      <button
        className="primary-button"
        onClick={runComparison}
        disabled={loading || !infrastructure?.nodes?.length}
      >
        <RefreshCw
          size={15}
          className={loading ? "spin" : ""}
        />
        {loading ? "Analysing scenarios..." : "Compare all failure scenarios"}
      </button>

      {error && (
        <div className="error-banner" style={{ marginTop: 16 }}>
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {highestRisk && (
        <>
          <div className="scenario-winner">
            <div className="scenario-winner-icon">
              <Trophy size={22} />
            </div>

            <div>
              <div className="eyebrow">HIGHEST CASCADING RISK</div>
              <h3>{highestRisk.name}</h3>
              <p>
                {highestRisk.affected} downstream services affected
                under the current model.
              </p>
            </div>

            <strong>{highestRisk.risk}</strong>
          </div>

          <div className="metric-grid" style={{ marginTop: 20 }}>
            <div className="metric-card">
              <div className="metric-heading">SCENARIOS ANALYSED</div>
              <strong className="metric-value">
                {results.length}
              </strong>
              <span className="metric-note">
                Infrastructure components
              </span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">MAXIMUM RISK</div>
              <strong className="metric-value">
                {highestRisk.risk}
              </strong>
              <span className="metric-note">
                Criticality points
              </span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">MAXIMUM IMPACT</div>
              <strong className="metric-value">
                {highestRisk.affected}
              </strong>
              <span className="metric-note">
                Affected services
              </span>
            </div>
          </div>

          <div style={{ marginTop: 25 }}>
            <div className="eyebrow">COMPARATIVE ANALYSIS</div>
            <h3>Risk score by failure scenario</h3>

            <div style={{ height: 340, marginTop: 12 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={results}
                  layout="vertical"
                  margin={{
                    top: 5,
                    right: 25,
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
                    name="Risk score"
                    fill="#e8ad55"
                    radius={[0, 5, 5, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="data-table" style={{ marginTop: 20 }}>
            <div className="table-row table-header">
              <span>FAILURE COMPONENT</span>
              <span>RISK SCORE</span>
              <span>AFFECTED</span>
              <span>RISK LEVEL</span>
            </div>

            {results.map((item, index) => (
              <div className="table-row" key={item.id}>
                <span>
                  <b>{index + 1}. {item.name}</b>
                </span>
                <span>{item.risk}</span>
                <span>{item.affected}</span>
                <span className={`risk-${item.level}`}>
                  {item.level.toUpperCase()}
                </span>
              </div>
            ))}
          </div>

          <div className="disclaimer" style={{ marginTop: 18 }}>
            <Activity size={17} />
            <p>
              Rankings are calculated from the configured dependency
              graph, criticality weights and 72-hour planning horizon.
              They represent simulated scenarios, not live forecasts.
            </p>
          </div>
        </>
      )}
    </article>
  );
}
