
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  ShieldCheck,
  Clock3,
  Database
} from "lucide-react";

import "./Reports.css";
import { API_BASE_URL } from "./config";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString();
}

function serviceName(item) {
  return item?.service || item?.name || item?.id || "Unknown service";
}

function actionName(item) {
  return item?.action || item?.name || item?.title || item?.id || "Recovery action";
}

function createList(items, renderItem) {
  if (!Array.isArray(items) || !items.length) {
    return "<p class='empty'>No records available.</p>";
  }

  return `<ul>${items.map(renderItem).join("")}</ul>`;
}

export default function Reports({
  infrastructure,
  analysis,
  recovery,
  simulation,
  incidents = [],
  incidentsLoading = false,
  incidentsError = ""
}) {
  const affected = analysis?.affected_services || [];
  const protectedServices = analysis?.protected_services || [];
  const recommendedActions = recovery?.recommended_actions || [];
  const recovered = simulation?.recovered_services || [];
  const remaining = simulation?.remaining_affected_services || [];

  const riskBefore =
    simulation?.risk_before ??
    analysis?.total_risk_score ??
    "N/A";

  const riskAfter =
    simulation?.risk_after ??
    recovery?.risk_after ??
    "N/A";

  const generatedAt = useMemo(
    () => new Date().toISOString(),
    []
  );

  const [uploading, setUploading] = useState(false);
  const [storageMessage, setStorageMessage] = useState("");
  const [storageError, setStorageError] = useState("");

  const createJsonContent = () => {
    const report = {
      project: "WinterPulse",
      report_type: "Winter Infrastructure Resilience Report",
      generated_at: generatedAt,
      data_mode: "Simulated",
      scenario: {
        failed_id: analysis?.failed_id ?? null,
        failed_component: analysis?.failed_component ?? null,
        risk_level: analysis?.risk_level ?? null,
        total_risk_score: analysis?.total_risk_score ?? null,
        affected_services: affected,
        protected_services: protectedServices
      },
      recovery_plan: recovery,
      recovery_simulation: simulation,
      incident_history: incidents
    };

    return JSON.stringify(report, null, 2);
  };

  const createCsvContent = () => {
    const columns = [
      "Incident ID",
      "Failed Component ID",
      "Component",
      "Affected Services",
      "Risk Score",
      "Risk Level",
      "Status",
      "Created At",
      "Recovery Actions"
    ];

    const rows = incidents.map(item => [
      item.id,
      item.failed_id,
      item.component,
      item.affected_count,
      item.risk,
      item.risk_level,
      item.status,
      item.created_at,
      item.recovery_actions
    ]);

    const csvCell = value =>
      `"${String(value ?? "").replaceAll('"', '""')}"`;

    const csv = [
      columns.map(csvCell).join(","),
      ...rows.map(row => row.map(csvCell).join(","))
    ].join("\\n");

    return "\\uFEFF" + csv;
  };

  const exportJson = () => {
    downloadFile(
      createJsonContent(),
      "WinterPulse-Operational-Report.json",
      "application/json"
    );
  };

  const exportCsv = () => {
    downloadFile(
      createCsvContent(),
      "WinterPulse-Incident-History.csv",
      "text/csv;charset=utf-8"
    );
  };

  const uploadToStorage = async (filename, content, contentType) => {
    setUploading(true);
    setStorageMessage("");
    setStorageError("");

    try {
      const response = await fetch(`${API_BASE_URL}/reports/upload`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          filename,
          content_type: contentType,
          content
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || `Upload failed (${response.status})`);
      }

      setStorageMessage(
        `Uploaded ${result.key} to bucket ${result.bucket} (${result.storage}).`
      );
    } catch (error) {
      setStorageError(
        error.message || "Could not upload the report to LocalStack S3."
      );
    } finally {
      setUploading(false);
    }
  };

  const uploadJson = () => {
    uploadToStorage(
      "WinterPulse-Operational-Report.json",
      createJsonContent(),
      "application/json"
    );
  };

  const uploadCsv = () => {
    if (!incidents.length) return;

    uploadToStorage(
      "WinterPulse-Incident-History.csv",
      createCsvContent(),
      "text/csv;charset=utf-8"
    );
  };

  const exportPrintableReport = () => {
    const affectedHtml = createList(
      affected,
      item => `
        <li>
          <strong>${escapeHtml(serviceName(item))}</strong>
          <span>Failure after ${escapeHtml(item.fails_at_hours ?? "N/A")} hours</span>
          <span>Criticality: ${escapeHtml(item.criticality ?? "N/A")}/10</span>
        </li>
      `
    );

    const protectedHtml = createList(
      protectedServices,
      item => `
        <li>
          <strong>${escapeHtml(serviceName(item))}</strong>
          <span>Criticality: ${escapeHtml(item.criticality ?? "N/A")}/10</span>
        </li>
      `
    );

    const actionsHtml = createList(
      recommendedActions,
      item => `
        <li>
          <strong>${escapeHtml(actionName(item))}</strong>
          <p>${escapeHtml(item.reason || item.description || "No description available.")}</p>
          <span>Estimated time: ${escapeHtml(item.estimated_minutes ?? "N/A")} minutes</span>
          <span>Estimated cost: ${escapeHtml(item.estimated_cost_units ?? "N/A")} units</span>
        </li>
      `
    );

    const recoveredHtml = createList(
      recovered,
      item => `<li>${escapeHtml(serviceName(item))}</li>`
    );

    const remainingHtml = createList(
      remaining,
      item => `<li>${escapeHtml(serviceName(item))}</li>`
    );

    const incidentHtml = createList(
      incidents,
      item => `
        <li>
          <strong>${escapeHtml(item.component)}</strong>
          <span>Status: ${escapeHtml(item.status)}</span>
          <span>Risk: ${escapeHtml(item.risk)} (${escapeHtml(item.risk_level)})</span>
          <span>Created: ${escapeHtml(formatDate(item.created_at))}</span>
        </li>
      `
    );

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>WinterPulse Operational Report</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 42px;
    background: #f1f5f9;
    color: #172b40;
    font-family: Arial, sans-serif;
    line-height: 1.6;
  }
  .page {
    max-width: 950px;
    margin: auto;
    padding: 42px;
    background: white;
    border-radius: 12px;
  }
  header {
    padding-bottom: 24px;
    border-bottom: 3px solid #1c647e;
  }
  .brand {
    color: #147d9b;
    font-size: 13px;
    font-weight: bold;
    letter-spacing: 3px;
  }
  h1 { margin: 10px 0 4px; font-size: 30px; }
  h2 {
    margin-top: 32px;
    padding-bottom: 9px;
    border-bottom: 1px solid #dbe5ed;
    color: #174d68;
    font-size: 19px;
  }
  .muted { color: #64748b; font-size: 12px; }
  .summary {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-top: 24px;
  }
  .metric {
    padding: 17px;
    background: #edf5f9;
    border-radius: 8px;
  }
  .metric span { display: block; font-size: 11px; color: #52677b; }
  .metric strong { font-size: 23px; }
  ul { padding-left: 22px; }
  li { margin: 10px 0; }
  li span { display: block; color: #52677b; font-size: 12px; }
  li p { margin: 4px 0; }
  .note {
    margin-top: 30px;
    padding: 15px;
    background: #fff7e8;
    border-left: 4px solid #d79b3f;
    font-size: 12px;
  }
  footer {
    margin-top: 35px;
    padding-top: 15px;
    border-top: 1px solid #dbe5ed;
    color: #64748b;
    font-size: 11px;
  }
  @media print {
    body { padding: 0; background: white; }
    .page { max-width: none; padding: 15px; }
    h2 { break-after: avoid; }
    li { break-inside: avoid; }
  }
</style>
</head>
<body>
<div class="page">
<header>
  <div class="brand">WINTERPULSE / RESILIENCE PLATFORM</div>
  <h1>Winter Infrastructure Operational Report</h1>
  <div class="muted">Generated: ${escapeHtml(formatDate(generatedAt))}</div>
  <div class="muted">Environment: Simulated planning environment</div>
</header>

<section class="summary">
  <div class="metric">
    <span>FAILED COMPONENT</span>
    <strong>${escapeHtml(analysis?.failed_component || "N/A")}</strong>
  </div>
  <div class="metric">
    <span>AFFECTED SERVICES</span>
    <strong>${escapeHtml(affected.length)}</strong>
  </div>
  <div class="metric">
    <span>INITIAL RISK</span>
    <strong>${escapeHtml(riskBefore)}</strong>
  </div>
</section>

<h2>1. Executive Summary</h2>
<p>
  This report summarises a simulated winter infrastructure disruption,
  its predicted cascading impact, and the recovery interventions
  evaluated by WinterPulse.
</p>

<h2>2. Failure Analysis</h2>
<p><strong>Failed component:</strong> ${escapeHtml(analysis?.failed_component || "Not analysed")}</p>
<p><strong>Risk classification:</strong> ${escapeHtml(analysis?.risk_level || "N/A")}</p>
<p><strong>Total risk score:</strong> ${escapeHtml(analysis?.total_risk_score ?? "N/A")}</p>
<p><strong>Planning horizon:</strong> ${escapeHtml(analysis?.horizon_hours ?? "N/A")} hours</p>

<h3>Affected Services</h3>
${affectedHtml}

<h3>Protected Services</h3>
${protectedHtml}

<h2>3. Recovery Recommendations</h2>
${actionsHtml}

<h2>4. Recovery Simulation</h2>
<p><strong>Risk before:</strong> ${escapeHtml(riskBefore)}</p>
<p><strong>Risk after:</strong> ${escapeHtml(riskAfter)}</p>
<p><strong>Risk reduction:</strong> ${escapeHtml(simulation?.risk_reduction ?? recovery?.risk_reduction_percent ?? "N/A")}</p>
<p><strong>Recovery complete:</strong> ${simulation ? (simulation.recovery_complete ? "Yes" : "No") : "Simulation not executed"}</p>

<h3>Recovered Services</h3>
${recoveredHtml}

<h3>Remaining Affected Services</h3>
${remainingHtml}

<h2>5. Incident History</h2>
${incidentHtml}

<div class="note">
  <strong>Important:</strong> This report contains simulated planning
  outputs based on the configured infrastructure dependency model.
  It does not represent verified live infrastructure telemetry and
  must not be used as a substitute for official emergency-response
  procedures or operational authority.
</div>

<footer>
  WinterPulse ┬À Winter Infrastructure Resilience Platform ┬À Demonstration Report
</footer>
</div>
</body>
</html>`;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Allow pop-ups for WinterPulse to generate the printable report.");
      return;
    }

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
  };

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <div className="eyebrow">INSIGHTS / DOCUMENTATION</div>
          <h2>Operational Reports</h2>
          <p>
            Generate structured reports from failure analysis,
            recovery planning and persistent incident records.
          </p>
        </div>
        <span className="reports-heading-icon">
          <FileText size={24} />
        </span>
      </div>

      <div className="report-metrics">
        <article>
          <Activity />
          <span>Initial risk</span>
          <strong>{analysis?.total_risk_score ?? "ÔÇö"}</strong>
        </article>

        <article>
          <AlertTriangle />
          <span>Affected services</span>
          <strong>{affected.length}</strong>
        </article>

        <article>
          <ShieldCheck />
          <span>Recovered services</span>
          <strong>{recovered.length}</strong>
        </article>

        <article>
          <Database />
          <span>Stored incidents</span>
          <strong>{incidents.length}</strong>
        </article>
      </div>

      <section className="report-export-grid">
        <article className="surface report-export-card">
          <div className="report-export-icon">
            <FileText size={23} />
          </div>
          <h3>Executive operational report</h3>
          <p>
            Create a formatted report containing the scenario,
            dependency impact, recovery plan and incident history.
          </p>
          <button
            className="primary-button"
            onClick={exportPrintableReport}
          >
            <Download size={15} />
            Generate printable report
          </button>
          <small>Use the browser print dialog to save as PDF.</small>
        </article>

        <article className="surface report-export-card">
          <div className="report-export-icon">
            <Database size={23} />
          </div>
          <h3>Structured scenario data</h3>
          <p>
            Export the complete analysis, recovery recommendations,
            simulation and incident records in JSON format.
          </p>
          <button
            className="secondary-button"
            onClick={exportJson}
          >
            <Download size={15} />
            Export JSON
          </button>
          <button
  type="button"
  className="secondary-button"
  onClick={uploadJson}
  disabled={uploading}
>
            <Database size={15} />
            {uploading ? "Uploading..." : "Upload JSON to S3"}
          </button>
          <small>Machine-readable report. S3 upload uses your LocalStack instance.</small>
        </article>

        <article className="surface report-export-card">
          <div className="report-export-icon">
            <Activity size={23} />
          </div>
          <h3>Incident history</h3>
          <p>
            Export persistent incident records with their status,
            risk score, affected service count and creation time.
          </p>
          <button
            className="secondary-button"
            onClick={exportCsv}
            disabled={!incidents.length}
          >
            <Download size={15} />
            Export incident CSV
          </button>
          <button
  type="button"
  className="secondary-button"
  onClick={uploadCsv}
  disabled={!incidents.length || uploading}
>
            <Database size={15} />
            {uploading ? "Uploading..." : "Upload CSV to S3"}
          </button>
          <small>Spreadsheet-compatible CSV. Upload stores the file in LocalStack S3.</small>
        </article>
      </section>

      {(storageMessage || storageError) && (
        <div
          role="status"
          className="disclaimer"
          style={{ marginTop: "16px" }}
        >
          {storageMessage && <p>{storageMessage}</p>}
          {storageError && <p>{storageError}</p>}
        </div>
      )}

      <section className="surface report-history">
        <div className="section-head">
          <div>
            <div className="eyebrow">PERSISTENT RECORDS</div>
            <h2>Incident history</h2>
            <p>Records retrieved from the WinterPulse backend.</p>
          </div>
          <Clock3 size={21} />
        </div>

        {incidentsLoading ? (
          <p className="report-empty">Loading incident records...</p>
        ) : incidentsError ? (
          <p className="report-empty">{incidentsError}</p>
        ) : incidents.length ? (
          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Risk</th>
                  <th>Affected</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.component}</strong>
                      <small>{item.failed_id}</small>
                    </td>
                    <td>
                      {item.risk} ┬À {item.risk_level}
                    </td>
                    <td>{item.affected_count}</td>
                    <td>
                      <span className="report-status">
                        {item.status}
                      </span>
                    </td>
                    <td>{formatDate(item.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="report-empty">
            <CheckCircle2 size={25} />
            <p>No incidents have been registered yet.</p>
          </div>
        )}
      </section>

      <div className="disclaimer">
        <AlertTriangle size={17} />
        <p>
          Reports are generated from simulated model outputs and stored
          incident records. They are not live emergency-system reports.
        </p>
      </div>
    </div>
  );
}