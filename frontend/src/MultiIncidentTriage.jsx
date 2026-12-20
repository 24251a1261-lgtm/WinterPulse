import { API_BASE_URL } from "./config";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  Siren,
  TrendingUp
} from "lucide-react";

const API = API_BASE_URL;

export default function MultiIncidentTriage({ infrastructure }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadTriage() {
    if (!infrastructure?.nodes?.length) return;

    setLoading(true);
    setError("");

    try {
      const results = await Promise.all(
        infrastructure.nodes.map(async (node) => {
          const response = await fetch(
            `${API}/analyze/${encodeURIComponent(node.id)}`
          );

          if (!response.ok) {
            throw new Error(`Analysis failed for ${node.name}`);
          }

          const data = await response.json();

          const risk = Number(data.total_risk_score || 0);
          const affected = Number(data.affected_count || 0);
          const criticality = Number(node.criticality || 1);

          const priorityScore =
            risk * 0.55 +
            affected * 5 * 0.25 +
            criticality * 2 * 0.20;

          return {
            id: node.id,
            name: node.name,
            category: node.category || "Infrastructure",
            criticality,
            risk,
            affected,
            priorityScore,
            riskLevel: data.risk_level || "Unknown"
          };
        })
      );

      setIncidents(
        results.sort((a, b) => b.priorityScore - a.priorityScore)
      );
    } catch (err) {
      setError(err.message || "Unable to generate incident priorities.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTriage();
  }, [infrastructure]);

  const topIncident = incidents[0];

  const totalExposure = useMemo(
    () => incidents.reduce((sum, item) => sum + item.risk, 0),
    [incidents]
  );

  function priorityLabel(index) {
    if (index === 0) return "Immediate";
    if (index <= 2) return "High";
    if (index <= 5) return "Moderate";
    return "Monitor";
  }

  return (
    <section className="triage-section">
      <div className="triage-heading">
        <div>
          <span className="section-eyebrow">INCIDENT COMMAND / RESPONSE</span>
          <h2>Multi-Incident Triage Center</h2>
          <p>
            Rank infrastructure incidents by modeled downstream impact
            to guide response prioritisation.
          </p>
        </div>

        <button
          className="triage-refresh"
          onClick={loadTriage}
          disabled={loading}
        >
          <RefreshCw size={15} />
          {loading ? "Analyzing..." : "Refresh analysis"}
        </button>
      </div>

      {error && <div className="triage-error">{error}</div>}

      {loading && incidents.length === 0 ? (
        <div className="triage-loading">Analyzing infrastructure scenarios...</div>
      ) : incidents.length > 0 ? (
        <>
          <div className="triage-summary-grid">
            <article className="triage-summary-card">
              <span>Scenarios analyzed</span>
              <strong>{incidents.length}</strong>
              <small>Single-component failure scenarios</small>
            </article>

            <article className="triage-summary-card">
              <span>Highest priority incident</span>
              <strong>{topIncident?.name}</strong>
              <small>Top-ranked modeled scenario</small>
            </article>

            <article className="triage-summary-card">
              <span>Combined risk exposure</span>
              <strong>{totalExposure}</strong>
              <small>Sum across independent scenarios</small>
            </article>
          </div>

          <article className="surface triage-table-card">
            <div className="triage-table-heading">
              <div>
                <h3>Incident response queue</h3>
                <p>Higher priority scores appear first.</p>
              </div>
              <span className="triage-live-label">
                <span /> MODEL OUTPUT
              </span>
            </div>

            <div className="triage-table-wrap">
              <table className="triage-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Incident source</th>
                    <th>Criticality</th>
                    <th>Risk score</th>
                    <th>Affected</th>
                    <th>Priority</th>
                    <th>Score</th>
                  </tr>
                </thead>

                <tbody>
                  {incidents.map((incident, index) => (
                    <tr key={incident.id}>
                      <td>
                        <span className="triage-rank">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </td>
                      <td>
                        <strong>{incident.name}</strong>
                        <small>{incident.category}</small>
                      </td>
                      <td>{incident.criticality}/10</td>
                      <td>{incident.risk}</td>
                      <td>{incident.affected}</td>
                      <td>
                        <span className={`triage-priority priority-${priorityLabel(index).toLowerCase()}`}>
                          {priorityLabel(index)}
                        </span>
                      </td>
                      <td>
                        <strong>{incident.priorityScore.toFixed(1)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          {topIncident && (
            <article className="triage-recommendation">
              <div className="triage-recommendation-icon">
                <Siren size={22} />
              </div>
              <div>
                <span>FIRST RESPONSE RECOMMENDATION</span>
                <h3>Investigate {topIncident.name}</h3>
                <p>
                  Its modeled failure scenario ranks highest with a risk
                  score of {topIncident.risk} and {topIncident.affected}
                  {" "}downstream affected services. Review its recovery
                  plan before prioritising field response.
                </p>
              </div>
            </article>
          )}

          <div className="triage-note">
            <ShieldAlert size={16} />
            <span>
              These are independent hypothetical failure scenarios, not
              simultaneous live incidents. The priority formula uses
              illustrative weights and should be validated before real
              operational use.
            </span>
          </div>
        </>
      ) : (
        <div className="triage-loading">
          No incident scenarios are currently available.
        </div>
      )}
    </section>
  );
}
