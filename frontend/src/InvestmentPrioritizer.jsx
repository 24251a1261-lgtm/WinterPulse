import { API_BASE_URL } from "./config";

import { useState } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  TrendingUp,
  Clock3
} from "lucide-react";

const API = API_BASE_URL;

export default function InvestmentPrioritizer({ infrastructure }) {
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);

  const calculatePriorities = async () => {
    if (!infrastructure?.nodes?.length) {
      setError("Infrastructure data is unavailable.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setRankings([]);
      setSummary(null);

      const plans = await Promise.all(
        infrastructure.nodes.map(async (node) => {
          try {
            const response = await fetch(
              `${API}/recover/${encodeURIComponent(node.id)}`
            );

            const result = await response.json();

            if (!response.ok) {
              return {
                failedComponent: node.name,
                recommendations: [],
                failed: true
              };
            }

            return {
              failedComponent: node.name,
              recommendations: result.recommended_actions || [],
              failed: false
            };
          } catch {
            return {
              failedComponent: node.name,
              recommendations: [],
              failed: true
            };
          }
        })
      );

      const aggregated = new Map();
      let successfulScenarios = 0;

      plans.forEach((plan) => {
        if (plan.failed) return;

        successfulScenarios++;

        plan.recommendations.forEach((action) => {
          const cost = Number(
            action.estimated_cost_units ?? action.cost
          );

          // API returns risk_reduction, not criticality_restored.
          const reduction = Number(
            action.risk_reduction ??
            action.criticality_restored ??
            0
          );

          if (
            !action.id ||
            !action.action ||
            !Number.isFinite(cost) ||
            !Number.isFinite(reduction) ||
            cost <= 0 ||
            reduction <= 0
          ) {
            return;
          }

          if (!aggregated.has(action.id)) {
            aggregated.set(action.id, {
              id: action.id,
              action: action.action,
              cost,
              minutes: Number(
                action.estimated_minutes ?? action.minutes
              ) || 0,
              totalRiskReduction: 0,
              scenarios: [],
              reason: action.reason || "Simulated recovery capability"
            });
          }

          const item = aggregated.get(action.id);

          item.totalRiskReduction += reduction;

          item.scenarios.push({
            component: plan.failedComponent,
            reduction
          });
        });
      });

      const results = [...aggregated.values()]
        .map((item) => ({
          ...item,
          scenarioCount: item.scenarios.length,
          efficiency: Number(
            (item.totalRiskReduction / item.cost).toFixed(2)
          )
        }))
        .filter((item) => item.efficiency > 0)
        .sort((a, b) => b.efficiency - a.efficiency);

      setRankings(results);

      setSummary({
        total: infrastructure.nodes.length,
        successful: successfulScenarios,
        failed: infrastructure.nodes.length - successfulScenarios
      });

      if (results.length === 0) {
        setError(
          "No valid recovery recommendations were returned. Check the backend recovery catalogue."
        );
      }
    } catch (err) {
      setError(
        err.message || "Unable to calculate investment priorities."
      );
    } finally {
      setLoading(false);
    }
  };

  const best = rankings[0];

  return (
    <article className="surface investment-panel">
      <div className="section-head">
        <div>
          <div className="eyebrow">
            STRATEGIC PLANNING / RESOURCE ALLOCATION
          </div>
          <h2>Recovery investment prioritizer</h2>
          <p>
            Identify recovery capabilities with the greatest
            simulated risk reduction per estimated cost unit.
          </p>
        </div>

        <span className="round-icon">
          <ShieldCheck size={19} />
        </span>
      </div>

      <button
        className="primary-button"
        onClick={calculatePriorities}
        disabled={loading || !infrastructure?.nodes?.length}
      >
        <RefreshCw
          size={15}
          className={loading ? "spin" : ""}
        />
        {loading
          ? "Evaluating investment priorities..."
          : "Calculate investment priorities"}
      </button>

      {error && (
        <div className="error-banner" style={{ marginTop: 16 }}>
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <div className="investment-footnote" style={{ marginTop: 16 }}>
          <p>
            Evaluated {summary.successful} of {summary.total} failure
            scenarios successfully.
            {summary.failed > 0 &&
              ` ${summary.failed} scenarios could not be evaluated.`}
          </p>
        </div>
      )}

      {best && (
        <>
          <div className="investment-highlight">
            <div className="investment-highlight-icon">
              <TrendingUp size={22} />
            </div>

            <div>
              <div className="eyebrow">
                TOP PRIORITY CAPABILITY
              </div>
              <h3>{best.action}</h3>
              <p>
                Highest aggregated simulated risk reduction
                per estimated cost unit.
              </p>
            </div>

            <strong>{best.efficiency}</strong>
          </div>

          <div className="metric-grid" style={{ marginTop: 20 }}>
            <div className="metric-card">
              <div className="metric-heading">
                CAPABILITIES RANKED
              </div>
              <strong className="metric-value">
                {rankings.length}
              </strong>
              <span className="metric-note">
                Recovery options
              </span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">
                TOP EFFICIENCY
              </div>
              <strong className="metric-value">
                {best.efficiency}
              </strong>
              <span className="metric-note">
                Risk points per cost unit
              </span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">
                SCENARIOS COVERED
              </div>
              <strong className="metric-value">
                {best.scenarioCount}
              </strong>
              <span className="metric-note">
                By top-ranked capability
              </span>
            </div>
          </div>

          <div className="investment-list">
            <div className="eyebrow">
              PRIORITY RANKING
            </div>

            {rankings.map((item, index) => (
              <div className="investment-row" key={item.id}>
                <div className="investment-rank">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div className="investment-details">
                  <b>{item.action}</b>

                  <small>
                    {item.scenarioCount} scenarios · {item.reason}
                  </small>

                  <div className="investment-bar">
                    <span
                      style={{
                        width: `${
                          (item.efficiency / best.efficiency) * 100
                        }%`
                      }}
                    />
                  </div>
                </div>

                <div className="investment-values">
                  <strong>{item.efficiency}</strong>
                  <small>points / unit</small>
                </div>
              </div>
            ))}
          </div>

          <div className="investment-footnote">
            <Clock3 size={16} />
            <p>
              Cost and recovery-time estimates are illustrative.
              Aggregated reductions count each scenario separately;
              they are not additive guarantees of real-world benefit.
              This ranking supports planning and is not a financial
              ROI estimate.
            </p>
          </div>
        </>
      )}
    </article>
  );
}
