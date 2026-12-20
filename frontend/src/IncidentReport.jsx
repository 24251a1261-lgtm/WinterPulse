
import { useState } from "react";
import {
  Download,
  FileText,
  FileJson,
  FilePdf,
  AlertTriangle,
  CheckCircle2
} from "lucide-react";

export default function IncidentReport({
  analysis,
  recovery,
  simulation
}) {
  const [message, setMessage] = useState("");

  const getReport = () => ({
    report_title: "WinterPulse Infrastructure Incident Report",
    generated_at: new Date().toLocaleString(),
    scenario: {
      failed_component: analysis.failed_component,
      failed_id: analysis.failed_id,
      risk_level: analysis.risk_level,
      total_risk_score: analysis.total_risk_score,
      affected_count: analysis.affected_count,
      planning_horizon_hours: analysis.horizon_hours
    },
    affected_services: analysis.affected_services || [],
    protected_services: analysis.protected_services || [],
    cascade_order: analysis.cascade_order || [],
    recovery_recommendations: recovery?.recommended_actions || [],
    recovery_simulation: simulation || null,
    assumptions: analysis.assumptions || [],
    disclaimer:
      "This report contains simulated infrastructure analysis. " +
      "It is not a live operational assessment."
  });

  const downloadJSON = () => {
    if (!analysis) {
      setMessage("Run a failure analysis first.");
      return;
    }

    const blob = new Blob(
      [JSON.stringify(getReport(), null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "WinterPulse_Incident_Report.json";
    link.click();

    URL.revokeObjectURL(url);
    setMessage("JSON report downloaded.");
  };

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);

  const downloadPDF = () => {
    if (!analysis) {
      setMessage("Run a failure analysis first.");
      return;
    }

    const report = getReport();

    const affectedRows = report.affected_services.map(item => `
      <tr>
        <td>${escapeHTML(item.service)}</td>
        <td>${escapeHTML(item.criticality)}</td>
        <td>${escapeHTML(item.fails_at_hours)} hours</td>
      </tr>
    `).join("");

    const recoveryRows = report.recovery_recommendations.map(item => `
      <tr>
        <td>${escapeHTML(item.action)}</td>
        <td>${escapeHTML(item.estimated_minutes)} min</td>
        <td>${escapeHTML(item.estimated_cost_units)}</td>
        <td>${escapeHTML(item.criticality_restored)}</td>
      </tr>
    `).join("");

    const protectedRows = report.protected_services.map(item => `
      <tr>
        <td>${escapeHTML(item.service)}</td>
        <td>${escapeHTML(item.criticality)}</td>
      </tr>
    `).join("");

    const assumptions = report.assumptions.map(item =>
      `<li>${escapeHTML(item)}</li>`
    ).join("");

    const simulationSection = report.recovery_simulation
      ? `
        <h2>Recovery simulation</h2>
        <div class="metrics">
          <div><small>Risk before</small><strong>${escapeHTML(report.recovery_simulation.risk_before)}</strong></div>
          <div><small>Risk after</small><strong>${escapeHTML(report.recovery_simulation.risk_after)}</strong></div>
          <div><small>Risk reduction</small><strong>${escapeHTML(report.recovery_simulation.risk_reduction_percent)}%</strong></div>
        </div>
        <p>Recovery complete: ${report.recovery_simulation.recovery_complete ? "Yes" : "No"}</p>
        <p>Remaining affected services: ${
          escapeHTML(
            (report.recovery_simulation.remaining_affected_services || [])
              .map(item => typeof item === "string" ? item : item.service)
              .join(", ") || "None"
          )
        }</p>
      `
      : "<p>No recovery simulation has been performed.</p>";

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      setMessage("Allow pop-ups in your browser to generate the PDF.");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>WinterPulse Incident Report</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: Arial, sans-serif;
            color: #1b2935;
            padding: 35px;
            line-height: 1.5;
          }
          header {
            border-bottom: 3px solid #167c75;
            padding-bottom: 18px;
            margin-bottom: 25px;
          }
          h1 { margin: 0; color: #123c4b; font-size: 26px; }
          h2 {
            color: #176b68;
            font-size: 17px;
            margin-top: 28px;
            border-bottom: 1px solid #d7e1e5;
            padding-bottom: 8px;
          }
          p, li { font-size: 11px; }
          .subtitle { color: #617482; font-size: 11px; }
          .metrics {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            margin: 18px 0;
          }
          .metrics div {
            padding: 15px;
            border: 1px solid #d7e1e5;
            border-radius: 7px;
          }
          .metrics small { display: block; color: #617482; }
          .metrics strong {
            display: block;
            font-size: 21px;
            margin-top: 6px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 12px;
            font-size: 10px;
          }
          th, td {
            border: 1px solid #d7e1e5;
            padding: 9px;
            text-align: left;
          }
          th { background: #edf4f5; color: #174b52; }
          .risk {
            display: inline-block;
            padding: 5px 10px;
            border-radius: 5px;
            background: #fff0e9;
            color: #b44b2e;
            font-weight: bold;
            text-transform: uppercase;
          }
          .footer {
            margin-top: 35px;
            border-top: 1px solid #d7e1e5;
            padding-top: 12px;
            color: #617482;
            font-size: 9px;
          }
          @media print {
            body { padding: 10px; }
            @page { size: A4; margin: 15mm; }
          }
        </style>
      </head>
      <body>
        <header>
          <h1>WINTERPULSE</h1>
          <div class="subtitle">Infrastructure Resilience & Incident Intelligence</div>
          <h2>Infrastructure Incident Report</h2>
          <p>Generated: ${escapeHTML(report.generated_at)}</p>
        </header>

        <h2>1. Incident overview</h2>
        <p><b>Failed component:</b> ${escapeHTML(report.scenario.failed_component)}</p>
        <p><b>Component ID:</b> ${escapeHTML(report.scenario.failed_id)}</p>
        <p><b>Risk classification:</b> <span class="risk">${escapeHTML(report.scenario.risk_level)}</span></p>

        <div class="metrics">
          <div><small>Total risk score</small><strong>${escapeHTML(report.scenario.total_risk_score)}</strong></div>
          <div><small>Affected services</small><strong>${escapeHTML(report.scenario.affected_count)}</strong></div>
          <div><small>Planning horizon</small><strong>${escapeHTML(report.scenario.planning_horizon_hours)}h</strong></div>
        </div>

        <h2>2. Cascade impact timeline</h2>
        <table>
          <thead><tr><th>Service</th><th>Criticality</th><th>Projected failure</th></tr></thead>
          <tbody>
            <tr>
              <td>${escapeHTML(report.scenario.failed_component)}</td>
              <td>Initiating failure</td>
              <td>0 hours</td>
            </tr>
            ${affectedRows || "<tr><td colspan='3'>No downstream services affected.</td></tr>"}
          </tbody>
        </table>

        <h2>3. Protected services</h2>
        <table>
          <thead><tr><th>Service</th><th>Criticality</th></tr></thead>
          <tbody>
            ${protectedRows || "<tr><td colspan='2'>No protected services recorded.</td></tr>"}
          </tbody>
        </table>

        <h2>4. Recovery recommendations</h2>
        <table>
          <thead><tr><th>Action</th><th>Estimated time</th><th>Cost units</th><th>Criticality restored</th></tr></thead>
          <tbody>
            ${recoveryRows || "<tr><td colspan='4'>No recovery recommendations available.</td></tr>"}
          </tbody>
        </table>

        <h2>5. Recovery simulation</h2>
        ${simulationSection}

        <h2>6. Model assumptions</h2>
        <ul>${assumptions}</ul>

        <div class="footer">
          ${escapeHTML(report.disclaimer)}
          <br/>WinterPulse — Infrastructure Resilience Intelligence
        </div>

        <script>
          window.onload = () => {
            window.print();
          };
        <\/script>
      </body>
      </html>
    `);

    printWindow.document.close();
    setMessage("PDF print window opened. Choose Save as PDF.");
  };

  return (
    <article className="surface incident-report">
      <div className="section-head">
        <div>
          <div className="eyebrow">DOCUMENTATION / INCIDENT MANAGEMENT</div>
          <h2>Automated incident report</h2>
          <p>
            Generate structured incident documentation in PDF or JSON format.
          </p>
        </div>
        <span className="round-icon">
          <FileText size={19} />
        </span>
      </div>

      <div className="incident-report-status">
        <div>
          <span className="report-status-dot" />
          <span>
            {analysis
              ? `Analysis available: ${analysis.failed_component}`
              : "Waiting for failure analysis"}
          </span>
        </div>
        <div>
          {simulation ? (
            <>
              <CheckCircle2 size={15} />
              Recovery simulation included
            </>
          ) : (
            <>
              <AlertTriangle size={15} />
              No recovery simulation available
            </>
          )}
        </div>
      </div>

      <div className="report-actions">
        <button className="primary-button" onClick={downloadPDF}>
          <Download size={16} />
          Export PDF
        </button>

        <button className="secondary-button" onClick={downloadJSON}>
          <FileJson size={16} />
          Export JSON
        </button>
      </div>

      {message && (
        <p className="report-message">{message}</p>
      )}
    </article>
  );
}
