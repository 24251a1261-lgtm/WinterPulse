import { API_BASE_URL } from "./config";

import { useState } from "react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Activity, AlertTriangle, RefreshCw } from "lucide-react";

const API = API_BASE_URL;

export default function RecoveryImpact({
  failedId,
  selectedActions,
  recoveryActions
}) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const compareActions = async () => {
    if (!selectedActions.length) {
      setError("Select recovery actions before comparing their impact.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResults([]);

      const selected = recoveryActions.filter(action =>
        selectedActions.includes(action.id)
      );

      const comparisons = await Promise.all(
        selected.map(async action => {
          const response = await fetch(`${API}/simulate/${failedId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action_ids: [action.id]
            })
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || `Could not evaluate ${action.action}`);
          }

          return {
            id: action.id,
            action: action.action,
            riskReduction: data.risk_reduction,
            reductionPercent: data.risk_reduction_percent,
            recoveredCount: data.recovered_services.length,
            minutes: action.estimated_minutes,
            cost: action.estimated_cost_units,
            efficiency:
              action.estimated_cost_units > 0
                ? Number(
                    (data.risk_reduction / action.estimated_cost_units).toFixed(2)
                  )
                : 0
          };
        })
      );

      setResults(comparisons);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <article className="surface" style={{ marginTop: 22 }}>
      <div className="section-head">
        <div>
          <div className="eyebrow">RECOVERY INTELLIGENCE</div>
          <h2>Intervention impact comparison</h2>
          <p>
            Evaluate each selected recovery action independently
            against the original failure scenario.
          </p>
        </div>
        <span className="round-icon">
          <Activity size={19} />
        </span>
      </div>

      <button
        className="primary-button"
        onClick={compareActions}
        disabled={loading || !selectedActions.length}
      >
        <RefreshCw size={15} className={loading ? "spin" : ""} />
        {loading ? "Comparing interventions..." : "Compare recovery impact"}
      </button>

      {error && (
        <div className="error-banner" style={{ marginTop: 16 }}>
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {results.length > 0 && (
        <>
          <div className="metric-grid" style={{ marginTop: 22 }}>
            <div className="metric-card">
              <div className="metric-heading">ACTIONS COMPARED</div>
              <strong className="metric-value">{results.length}</strong>
              <span className="metric-note">Individual interventions</span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">BEST RISK REDUCTION</div>
              <strong className="metric-value">
                {Math.max(...results.map(item => item.riskReduction))}
              </strong>
              <span className="metric-note">Risk points reduced</span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">BEST COST EFFICIENCY</div>
              <strong className="metric-value">
                {Math.max(...results.map(item => item.efficiency)).toFixed(2)}
              </strong>
              <span className="metric-note">Risk points per cost unit</span>
            </div>
          </div>

          <div style={{ marginTop: 26 }}>
            <div className="eyebrow">INDIVIDUAL RISK REDUCTION</div>
            <h3>Intervention effectiveness</h3>

            <div style={{ width: "100%", height: 300, marginTop: 12 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={results}
                  margin={{ top: 10, right: 15, left: 10, bottom: 55 }}
                >
                  <CartesianGrid
                    stroke="#294156"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="action"
                    stroke="#8199ac"
                    angle={-18}
                    textAnchor="end"
                    interval={0}
                    fontSize={10}
                  />
                  <YAxis stroke="#8199ac" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: "#102538",
                      border: "1px solid #31516a",
                      borderRadius: 8,
                      color: "#eaf2f8"
                    }}
                  />
                  <Bar
                    dataKey="riskReduction"
                    name="Risk reduction"
                    fill="#55d9b0"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="data-table" style={{ marginTop: 18 }}>
            <div className="table-row table-header">
              <span>INTERVENTION</span>
              <span>RISK REDUCTION</span>
              <span>TIME</span>
              <span>EFFICIENCY</span>
            </div>

            {results.map(item => (
              <div className="table-row" key={item.id}>
                <span><b>{item.action}</b></span>
                <span>{item.riskReduction} points</span>
                <span>{item.minutes} min</span>
                <span>{item.efficiency} / unit</span>
              </div>
            ))}
          </div>

          <div className="disclaimer" style={{ marginTop: 18 }}>
            <AlertTriangle size={17} />
            <p>
              Each intervention is evaluated independently against the original
              failure scenario. These results are not additive: combined
              interventions may have different outcomes due to overlapping
              recovery coverage and dependency relationships.
            </p>
          </div>
        </>
      )}
    </article>
  );
}
