
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Network,
  ShieldCheck,
  Zap
} from "lucide-react";

import "./UnifiedOperationsDashboard.css";

function getNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function getServiceCount(analysis, key) {
  if (Array.isArray(analysis?.[key])) return analysis[key].length;
  return getNumber(analysis?.[key]);
}

function Metric({ icon: Icon, label, value, detail, tone = "blue" }) {
  return (
    <article className={`uo-metric ${tone}`}>
      <div className="uo-metric-top">
        <span>{label}</span>
        <div className="uo-metric-icon"><Icon size={19} /></div>
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

export default function UnifiedOperationsDashboard({
  infrastructure,
  analysis,
  recovery,
  incidents = []
}) {
  const nodes = infrastructure?.nodes || [];
  const edges = infrastructure?.edges || [];
  const affected = getServiceCount(analysis, "affected_services");
  const protectedCount = getServiceCount(analysis, "protected_services");

  const totalRisk = getNumber(
    analysis?.total_risk_score ?? analysis?.risk_score
  );

  const riskLevel = analysis?.risk_level || "Not assessed";
  const recommendedActions = recovery?.recommended_actions || [];
  const recovered = recovery?.recovered_services || [];
  const remaining = recovery?.remaining_affected_services ||
    recovery?.remaining_services || [];

  const activeIncidents = incidents.filter(
    item => item.status !== "Resolved"
  ).length;

  const riskTone =
    String(riskLevel).toLowerCase().includes("critical") ||
    String(riskLevel).toLowerCase().includes("high")
      ? "red"
      : String(riskLevel).toLowerCase().includes("moderate")
        ? "amber"
        : "green";

  const scenarioName =
    infrastructure?.scenario ||
    infrastructure?.scenario_name ||
    "Winter infrastructure resilience scenario";

  const failedName =
    analysis?.failed_component ||
    analysis?.failed_component_name ||
    analysis?.failed_id ||
    "No failure selected";

  const healthPercent = nodes.length
    ? Math.max(0, Math.round(((nodes.length - affected) / nodes.length) * 100))
    : 0;

  return (
    <section className="uo-dashboard">
      <div className="uo-heading">
        <div>
          <span className="uo-eyebrow">WINTERPULSE / SITUATIONAL AWARENESS</span>
          <h2>Unified Operations Overview</h2>
          <p>One operational view of infrastructure dependencies, cascading impact and recovery readiness.</p>
        </div>
        <div className="uo-live-status">
          <span className="uo-status-dot" />
          Scenario workspace
        </div>
      </div>

      <div className="uo-scenario">
        <div className="uo-scenario-symbol"><Activity size={23} /></div>
        <div className="uo-scenario-copy">
          <span>ACTIVE SCENARIO</span>
          <h3>{scenarioName}</h3>
          <p>Initiating component: <strong>{failedName}</strong></p>
        </div>
        <div className={`uo-risk-pill ${riskTone}`}>
          <span>RISK LEVEL</span>
          <strong>{riskLevel}</strong>
        </div>
      </div>

      <div className="uo-metrics">
        <Metric
          icon={Network}
          label="Infrastructure nodes"
          value={nodes.length}
          detail={`${edges.length} dependency connections`}
        />
        <Metric
          icon={AlertTriangle}
          label="Affected services"
          value={affected}
          detail="Services impacted by this analysis"
          tone="red"
        />
        <Metric
          icon={ShieldCheck}
          label="Protected services"
          value={protectedCount}
          detail="Services with surviving alternatives"
          tone="green"
        />
        <Metric
          icon={Zap}
          label="Total risk score"
          value={totalRisk.toFixed(1)}
          detail="Current scenario assessment"
          tone="amber"
        />
      </div>

      <div className="uo-lower-grid">
        <article className="uo-panel">
          <div className="uo-panel-heading">
            <div>
              <span>INFRASTRUCTURE STATUS</span>
              <h3>Service resilience snapshot</h3>
            </div>
            <strong>{healthPercent}%</strong>
          </div>

          <div className="uo-health-track">
            <div style={{ width: `${healthPercent}%` }} />
          </div>

          <div className="uo-health-legend">
            <span><i className="uo-dot green-dot" /> Not identified as affected</span>
            <span><i className="uo-dot red-dot" /> Affected</span>
          </div>

          <div className="uo-status-summary">
            <div>
              <strong>{Math.max(0, nodes.length - affected)}</strong>
              <span>Not affected</span>
            </div>
            <div>
              <strong>{affected}</strong>
              <span>Affected</span>
            </div>
            <div>
              <strong>{nodes.length}</strong>
              <span>Total nodes</span>
            </div>
          </div>
          <p className="uo-note">
            This is an analysis-based snapshot, not live telemetry from physical infrastructure.
          </p>
        </article>

        <article className="uo-panel">
          <div className="uo-panel-heading">
            <div>
              <span>RECOVERY READINESS</span>
              <h3>Response plan overview</h3>
            </div>
            <ShieldCheck size={21} />
          </div>

          <div className="uo-recovery-number">
            <strong>{recommendedActions.length}</strong>
            <span>recommended recovery actions</span>
          </div>

          <div className="uo-recovery-stats">
            <div>
              <span>Recovered services</span>
              <strong>{Array.isArray(recovered) ? recovered.length : 0}</strong>
            </div>
            <div>
              <span>Remaining affected</span>
              <strong>{Array.isArray(remaining) ? remaining.length : 0}</strong>
            </div>
          </div>

          <div className="uo-recovery-footer">
            <CheckCircle2 size={17} />
            <span>
              {recommendedActions.length
                ? "A recovery plan is available for this scenario."
                : "Run a scenario analysis to generate recovery recommendations."}
            </span>
          </div>
        </article>

        <article className="uo-panel uo-incident-panel">
          <div className="uo-panel-heading">
            <div>
              <span>INCIDENT MANAGEMENT</span>
              <h3>Operational incident snapshot</h3>
            </div>
            <AlertTriangle size={21} />
          </div>

          <div className="uo-incident-number">
            <strong>{activeIncidents}</strong>
            <span>unresolved incidents</span>
          </div>

          <p>
            Incident records are managed through the Incident Command workspace.
            Register an analyzed failure there to track its response status.
          </p>
        </article>
      </div>
    </section>
  );
}
