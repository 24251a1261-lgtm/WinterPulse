import { API_BASE_URL } from "./config";

import { useState } from "react";
import {
  AlertTriangle,
  Zap,
  Play,
  RefreshCw,
  ShieldCheck
} from "lucide-react";

const API = API_BASE_URL;

export default function MultiFailureSimulator({ infrastructure }) {
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const nodes = infrastructure?.nodes || [];

  const toggleNode = id => {
    setSelected(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );

    setResult(null);
    setError("");
  };

  const runSimulation = async () => {
    if (selected.length < 2) {
      setError("Select at least two infrastructure components.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const response = await fetch(`${API}/analyze/multiple`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          failed_ids: selected
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Multi-failure simulation failed."
        );
      }

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setSelected([]);
    setResult(null);
    setError("");
  };

  return (
    <article className="surface multi-failure-panel">
      <div className="section-head">
        <div>
          <div className="eyebrow">
            ADVANCED SIMULATION / COMPOUND FAILURE ANALYSIS
          </div>
          <h2>Multi-failure what-if simulator</h2>
          <p>
            Simulate simultaneous infrastructure failures and
            examine their combined cascading consequences.
          </p>
        </div>

        <span className="round-icon">
          <Zap size={19} />
        </span>
      </div>

      <div className="multi-failure-instructions">
        <AlertTriangle size={17} />
        <p>
          Select two or more components. All selected components
          will be treated as unavailable at the same time.
        </p>
      </div>

      <div className="multi-failure-selection-head">
        <div>
          <div className="eyebrow">INFRASTRUCTURE COMPONENTS</div>
          <h3>Select failure combination</h3>
        </div>

        <span className="selection-count">
          {selected.length} selected
        </span>
      </div>

      <div className="failure-component-grid">
        {nodes.map(node => {
          const active = selected.includes(node.id);

          return (
            <button
              type="button"
              key={node.id}
              className={`failure-component ${active ? "selected" : ""}`}
              onClick={() => toggleNode(node.id)}
              aria-pressed={active}
            >
              <span className="failure-component-check">
                {active ? "✓" : "+"}
              </span>

              <span className="failure-component-info">
                <b>{node.name}</b>
                <small>
                  Criticality: {node.criticality}/10
                </small>
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="error-banner" style={{ marginTop: 18 }}>
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="multi-failure-actions">
        <button
          className="primary-button"
          onClick={runSimulation}
          disabled={loading || selected.length < 2}
        >
          {loading ? (
            <RefreshCw size={15} className="spin" />
          ) : (
            <Play size={15} />
          )}

          {loading ? "Simulating failures..." : "Run combined simulation"}
        </button>

        <button
          className="secondary-button"
          onClick={reset}
          disabled={loading}
        >
          Reset
        </button>
      </div>

      {result && (
        <div className="multi-failure-results">
          <div className="multi-result-heading">
            <div>
              <div className="eyebrow">SIMULATION RESULTS</div>
              <h3>Combined failure impact</h3>
            </div>

            <span className={`risk-${result.risk_level}`}>
              {result.risk_level.toUpperCase()}
            </span>
          </div>

          <div className="metric-grid">
            <div className="metric-card">
              <div className="metric-heading">FAILED COMPONENTS</div>
              <strong className="metric-value">
                {result.failed_count}
              </strong>
              <span className="metric-note">
                Simultaneous failures
              </span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">AFFECTED SERVICES</div>
              <strong className="metric-value">
                {result.affected_count}
              </strong>
              <span className="metric-note">
                Downstream disruptions
              </span>
            </div>

            <div className="metric-card">
              <div className="metric-heading">COMBINED RISK SCORE</div>
              <strong className="metric-value">
                {result.total_risk_score}
              </strong>
              <span className="metric-note">
                Criticality points
              </span>
            </div>
          </div>

          <div className="multi-failed-list">
            <div className="eyebrow">INITIATING FAILURES</div>

            {result.failed_components.map(item => (
              <span key={item.id} className="failed-chip">
                <AlertTriangle size={13} />
                {item.name}
              </span>
            ))}
          </div>

          <div className="multi-affected-list">
            <div className="eyebrow">DOWNSTREAM FAILURE PROPAGATION</div>

            {result.affected_services.length > 0 ? (
              result.affected_services.map(item => (
                <div className="multi-affected-row" key={item.id}>
                  <div>
                    <b>{item.service}</b>
                    <small>
                      Criticality {item.criticality}/10
                    </small>
                  </div>

                  <strong>
                    T+{item.fails_at_hours}h
                  </strong>
                </div>
              ))
            ) : (
              <p className="metric-note">
                No downstream failures within the planning horizon.
              </p>
            )}
          </div>

          {result.protected_services.length > 0 && (
            <div className="multi-protected">
              <ShieldCheck size={17} />
              <div>
                <b>Protected services</b>
                <p>
                  {result.protected_services
                    .map(item => item.service)
                    .join(", ")}
                </p>
              </div>
            </div>
          )}

          <div className="disclaimer">
            <AlertTriangle size={17} />
            <p>
              All selected components are assumed to fail simultaneously.
              Results use the configured dependency groups, criticality
              weights and buffer hours. This is a model-based scenario,
              not a live infrastructure prediction.
            </p>
          </div>
        </div>
      )}
    </article>
  );
}
