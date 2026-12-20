import { API_BASE_URL } from "./config";

import { useMemo, useState } from "react";
import {
  Activity,
  ClipboardList,
  RefreshCw,
  Siren
} from "lucide-react";

import "./IncidentCommandCenter.css";

const API = API_BASE_URL;

const STATUSES = [
  "Detected",
  "Investigating",
  "Mitigating",
  "Resolved"
];

export default function IncidentCommandCenter({
  infrastructure,
  analysis,
  recovery,
  incidents = [],
  incidentsLoading = false,
  incidentsError = "",
  refreshIncidents
}) {
  const [filter, setFilter] = useState("All");
  const [sortBy, setSortBy] = useState("Newest");
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  const registerIncident = async () => {
    if (!analysis) {
      setError("Run a failure analysis before registering an incident.");
      return;
    }

    const failedId =
      analysis.failed_id ||
      analysis.failed_component_id ||
      analysis.failed_component;

    const component =
      analysis.failed_component_name ||
      analysis.failed_component ||
      infrastructure?.nodes?.find(
        node => node.id === failedId
      )?.name ||
      failedId;

    const affectedCount =
      analysis.affected_count ??
      analysis.affected_services?.length ??
      0;

    const risk =
      analysis.total_risk_score ??
      analysis.risk_score ??
      0;

    const riskLevel = analysis.risk_level || "Unknown";

    if (!failedId || !component) {
      setError("The current analysis is missing incident information.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch(`${API}/incidents`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          failed_id: String(failedId),
          component: String(component),
          affected_count: Number(affectedCount),
          risk: Number(risk),
          risk_level: String(riskLevel),
          status: "Detected",
          recovery_actions:
            recovery?.recommended_actions?.length || 0
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Incident registration failed."
        );
      }

      await refreshIncidents?.();
    } catch (err) {
      setError(err.message || "Unable to register incident.");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (incidentId, status) => {
    try {
      setUpdatingId(incidentId);
      setError("");

      const response = await fetch(
        `${API}/incidents/${incidentId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Status update failed."
        );
      }

      await refreshIncidents?.();
    } catch (err) {
      setError(err.message || "Unable to update status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredIncidents = useMemo(() => {
    let result = incidents.filter(incident =>
      filter === "All" ? true : incident.status === filter
    );

    result = [...result].sort((a, b) => {
      if (sortBy === "Highest Risk") {
        return Number(b.risk) - Number(a.risk);
      }

      return new Date(b.created_at) - new Date(a.created_at);
    });

    return result;
  }, [incidents, filter, sortBy]);

  const activeCount = incidents.filter(
    incident => incident.status !== "Resolved"
  ).length;

  const criticalCount = incidents.filter(
    incident =>
      incident.risk_level?.toLowerCase() === "critical" &&
      incident.status !== "Resolved"
  ).length;

  const resolvedCount = incidents.filter(
    incident => incident.status === "Resolved"
  ).length;

  const currentComponent =
    analysis?.failed_component_name ||
    analysis?.failed_component ||
    analysis?.failed_id ||
    "No failure analysis selected";

  return (
    <section className="incident-command">

      <div className="incident-command-heading">
        <div>
          <h2>Incident Command Center</h2>
          <p>
            Centralized monitoring and incident response management.
          </p>
        </div>

        <div className="incident-command-icon">
          <Siren size={25} />
        </div>
      </div>

      {(error || incidentsError) && (
        <div className="incident-current-scenario">
          <strong>System notification</strong>
          <p>{error || incidentsError}</p>
        </div>
      )}

      <div className="incident-summary-grid">

        <div className="incident-summary-card">
          <span>Total Incidents</span>
          <strong>{incidents.length}</strong>
        </div>

        <div className="incident-summary-card">
          <span>Active Incidents</span>
          <strong>{activeCount}</strong>
        </div>

        <div className="incident-summary-card">
          <span>Critical Incidents</span>
          <strong>{criticalCount}</strong>
        </div>

        <div className="incident-summary-card">
          <span>Resolved Incidents</span>
          <strong>{resolvedCount}</strong>
        </div>

      </div>

      <div className="incident-register-panel">

        <div className="incident-panel-heading">
          <h3>Register New Incident</h3>
          <Activity size={19} />
        </div>

        <div className="incident-current-scenario">
          <strong>Current failure scenario</strong>
          <p>{currentComponent}</p>
          <p>
            {analysis
              ? "Analysis available for incident registration."
              : "Run a failure analysis in the dashboard first."}
          </p>
        </div>

        <button
          onClick={registerIncident}
          disabled={!analysis || saving}
        >
          {saving ? "Registering..." : "Register Incident"}
        </button>

      </div>

      <div className="incident-queue-panel">

        <div className="incident-panel-heading">
          <h3>Incident Response Queue</h3>

          <button
            className="incident-sort"
            onClick={() => refreshIncidents?.()}
            disabled={incidentsLoading}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>

        <div className="incident-toolbar">

          <div className="incident-filters">
            {["All", ...STATUSES].map(status => (
              <button
                key={status}
                className={`incident-filter ${
                  filter === status ? "active" : ""
                }`}
                onClick={() => setFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>

          <select
            className="incident-sort"
            value={sortBy}
            onChange={event => setSortBy(event.target.value)}
          >
            <option value="Newest">Newest First</option>
            <option value="Highest Risk">Highest Risk</option>
          </select>

        </div>

        {incidentsLoading ? (
          <div className="incident-empty">
            Loading incident records...
          </div>
        ) : filteredIncidents.length === 0 ? (
          <div className="incident-empty">
            <ClipboardList size={30} />
            <p>No incidents found.</p>
          </div>
        ) : (

          <div className="incident-table-wrap">
            <table className="incident-table">

              <thead>
                <tr>
                  <th>Component</th>
                  <th>Affected</th>
                  <th>Risk Score</th>
                  <th>Risk Level</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>

              <tbody>
                {filteredIncidents.map(incident => (
                  <tr key={incident.id}>

                    <td>
                      <strong>{incident.component}</strong>
                    </td>

                    <td>{incident.affected_count}</td>

                    <td>
                      {Number(incident.risk).toFixed(2)}
                    </td>

                    <td>{incident.risk_level}</td>

                    <td>
                      <select
                        value={incident.status}
                        disabled={updatingId === incident.id}
                        onChange={event =>
                          updateStatus(
                            incident.id,
                            event.target.value
                          )
                        }
                      >
                        {STATUSES.map(status => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td>
                      {new Date(
                        incident.created_at
                      ).toLocaleString()}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>

      <p className="incident-command-note">
        Incident records are stored in the local SQLite database.
        Status updates are synchronized with the shared incident data.
      </p>

    </section>
  );
}
