import { API_BASE_URL } from "./config";

import { useState } from "react";
import {
  GitCompareArrows,
  Play,
  AlertTriangle,
  TrendingUp
} from "lucide-react";

const API = API_BASE_URL;

export default function ScenarioComparison({ infrastructure }) {
  const nodes = infrastructure?.nodes || [];

  const [scenarios, setScenarios] = useState([
    { id: "scenario-1", name: "Regional power failure", failed: ["grid"] },
    { id: "scenario-2", name: "Emergency fuel disruption", failed: ["fuel"] },
    { id: "scenario-3", name: "Communication outage", failed: ["comms"] }
  ]);

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateScenario(index, field, value) {
    setScenarios(previous =>
      previous.map((scenario, i) =>
        i === index ? { ...scenario, [field]: value } : scenario
      )
    );
    setResults([]);
  }

  function toggleFailure(index, nodeId) {
    setScenarios(previous =>
      previous.map((scenario, i) => {
        if (i !== index) return scenario;

        const failed = scenario.failed.includes(nodeId)
          ? scenario.failed.filter(id => id !== nodeId)
          : [...scenario.failed, nodeId];

        return { ...scenario, failed };
      })
    );
    setResults([]);
  }

  function addScenario() {
    if (scenarios.length >= 5) return;

    setScenarios(previous => [
      ...previous,
      {
        id: `scenario-${Date.now()}`,
        name: `Scenario ${previous.length + 1}`,
        failed: []
      }
    ]);
    setResults([]);
  }

  function removeScenario(index) {
    setScenarios(previous =>
      previous.filter((_, i) => i !== index)
    );
    setResults([]);
  }

  async function compareScenarios() {
    if (scenarios.length < 2) {
      setError("Add at least two scenarios to compare.");
      return;
    }

    const invalid = scenarios.find(scenario => !scenario.failed.length);

    if (invalid) {
      setError(`Select at least one failed component for ${invalid.name}.`);
      return;
    }

    setLoading(true);
    setError("");
    setResults([]);

    try {
      const comparisons = await Promise.all(
        scenarios.map(async scenario => {
          let response;

          if (scenario.failed.length === 1) {
            response = await fetch(
              `${API}/analyze/${scenario.failed[0]}`
            );
          } else {
            response = await fetch(`${API}/analyze/multiple`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                failed_ids: scenario.failed
              })
            });
          }

          const data = await response.json();

          if (!response.ok) {
            throw new Error(
              data.detail || `Unable to analyse ${scenario.name}`
            );
          }

          return {
            id: scenario.id,
            name: scenario.name,
            failed: scenario.failed,
            riskScore: data.total_risk_score ?? 0,
            affectedCount: data.affected_count ?? 0,
            riskLevel: data.risk_level ?? "low",
            affectedServices: data.affected_services || []
          };
        })
      );

      setResults(
        comparisons.sort((a, b) => b.riskScore - a.riskScore)
      );
    } catch (err) {
      setError(err.message || "Scenario comparison failed.");
    } finally {
      setLoading(false);
    }
  }

  const highest = results[0];

  return (
    <section className="surface scenario-comparison">
      <div className="scenario-comparison-heading">
        <div>
          <span className="section-eyebrow">
            DECISION INTELLIGENCE
          </span>
          <h2>Scenario Comparison Engine</h2>
          <p>
            Compare alternative infrastructure disruptions and
            identify the scenario with the highest downstream impact.
          </p>
        </div>
        <GitCompareArrows size={24} />
      </div>

      <div className="scenario-comparison-notice">
        <AlertTriangle size={17} />
        <span>
          Each scenario is evaluated independently. Risk scores represent
          downstream criticality impact, not probabilities or financial loss.
        </span>
      </div>

      <div className="scenario-builder-heading">
        <h3>Define disruption scenarios</h3>
        <button
          className="secondary-button"
          onClick={addScenario}
          disabled={scenarios.length >= 5}
          type="button"
        >
          + Add scenario
        </button>
      </div>

      <div className="scenario-builder-grid">
        {scenarios.map((scenario, index) => (
          <article className="scenario-builder-card" key={scenario.id}>
            <div className="scenario-builder-card-heading">
              <span>SCENARIO {index + 1}</span>
              {scenarios.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeScenario(index)}
                >
                  Remove
                </button>
              )}
            </div>

            <input
              className="scenario-name-input"
              value={scenario.name}
              onChange={e =>
                updateScenario(index, "name", e.target.value)
              }
              placeholder="Scenario name"
            />

            <p>Failed infrastructure components</p>

            <div className="scenario-component-options">
              {nodes.map(node => (
                <label key={node.id}>
                  <input
                    type="checkbox"
                    checked={scenario.failed.includes(node.id)}
                    onChange={() => toggleFailure(index, node.id)}
                  />
                  <span>{node.name}</span>
                </label>
              ))}
            </div>

            <small>
              {scenario.failed.length} component(s) selected
            </small>
          </article>
        ))}
      </div>

      <button
        className="primary-button scenario-compare-button"
        onClick={compareScenarios}
        disabled={loading}
        type="button"
      >
        <Play size={15} />
        {loading ? "Comparing scenarios..." : "Compare all scenarios"}
      </button>

      {error && <p className="forecast-error">{error}</p>}

      {results.length > 0 && (
        <div className="scenario-comparison-results">
          <div className="scenario-results-title">
            <div>
              <span className="section-eyebrow">COMPARISON RESULTS</span>
              <h3>Impact ranking</h3>
            </div>
            <TrendingUp size={20} />
          </div>

          {highest && (
            <div className="scenario-winner">
              <span>HIGHEST DOWNSTREAM IMPACT</span>
              <h3>{highest.name}</h3>
              <p>
                {highest.affectedCount} affected services ·
                Risk score {highest.riskScore}
              </p>
            </div>
          )}

          <div className="scenario-result-list">
            {results.map((result, index) => (
              <article className="scenario-result-card" key={result.id}>
                <div className="scenario-result-rank">
                  #{index + 1}
                </div>

                <div className="scenario-result-main">
                  <strong>{result.name}</strong>
                  <small>
                    {result.failed.length} initiating component(s)
                    {" · "}
                    {result.affectedCount} downstream services
                  </small>

                  <div className="scenario-result-bar">
                    <span
                      style={{
                        width: `${
                          highest.riskScore > 0
                            ? (result.riskScore / highest.riskScore) * 100
                            : 0
                        }%`
                      }}
                    />
                  </div>
                </div>

                <div className="scenario-result-score">
                  <strong>{result.riskScore}</strong>
                  <small>{result.riskLevel}</small>
                </div>
              </article>
            ))}
          </div>

          <div className="scenario-result-table-wrap">
            <table className="probability-table">
              <thead>
                <tr>
                  <th>Scenario</th>
                  <th>Risk score</th>
                  <th>Affected services</th>
                  <th>Risk classification</th>
                </tr>
              </thead>
              <tbody>
                {results.map(result => (
                  <tr key={result.id}>
                    <td>{result.name}</td>
                    <td>{result.riskScore}</td>
                    <td>{result.affectedCount}</td>
                    <td>{result.riskLevel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
