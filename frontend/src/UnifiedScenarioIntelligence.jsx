
import {
  Activity,
  AlertTriangle,
  ShieldCheck,
  TrendingDown,
  Network,
  Wallet,
  CheckCircle2,
  Clock3
} from "lucide-react";

export default function UnifiedScenarioIntelligence({
  analysis,
  recovery,
  recoveryResult
}) {
  if (!analysis) {
    return (
      <section className="surface unified-empty">
        <Activity size={22} />
        <div>
          <h3>Scenario Intelligence</h3>
          <p>
            Run a failure analysis to generate the unified
            infrastructure intelligence report.
          </p>
        </div>
      </section>
    );
  }

  const affected = analysis.affected_services || [];
  const plannedActions =
    recovery?.recommended_actions ||
    recovery?.actions ||
    [];

  const appliedActions =
    recoveryResult?.selected_actions || [];

  const recovered =
    recoveryResult?.recovered_services || [];

  const remaining =
    recoveryResult?.remaining_affected || [];

  const initialRisk = Number(
    recoveryResult?.before_risk ??
    analysis.total_risk_score ??
    0
  );

  const finalRisk = Number(
    recoveryResult?.after_risk ??
    initialRisk
  );

  const reduction = Math.max(
    0,
    initialRisk - finalRisk
  );

  const reductionPercent = initialRisk > 0
    ? (reduction / initialRisk) * 100
    : 0;

  const serviceName = item =>
    typeof item === "string"
      ? item
      : item.service || item.name || item.id;

  const riskLevel =
    recoveryResult?.risk_level ||
    analysis.risk_level ||
    "Unknown";

  return (
    <section className="unified-intelligence">

      <div className="unified-heading">
        <div>
          <span className="section-eyebrow">
            WINTERPULSE / SCENARIO INTELLIGENCE
          </span>

          <h2>Unified Infrastructure Intelligence</h2>

          <p>
            A consolidated view of failure propagation,
            intervention planning and simulated recovery.
          </p>
        </div>

        <div className="unified-heading-icon">
          <Network size={24} />
        </div>
      </div>

      <article className="surface unified-scenario-banner">
        <div>
          <span>ACTIVE FAILURE SCENARIO</span>
          <h3>
            {analysis.failed_component ||
              analysis.failed_id ||
              "Infrastructure failure"}
          </h3>
          <p>
            Risk classification: {riskLevel}
          </p>
        </div>

        <div className="unified-scenario-status">
          <AlertTriangle size={19} />
          Failure analyzed
        </div>
      </article>

      <div className="unified-stage-grid">

        <article className="surface unified-stage">
          <div className="unified-stage-icon">
            <Network size={20} />
          </div>

          <span>STAGE 01</span>
          <h3>Failure propagation</h3>

          <strong>{affected.length}</strong>

          <p>
            Affected dependent services identified
          </p>
        </article>

        <article className="surface unified-stage">
          <div className="unified-stage-icon">
            <Wallet size={20} />
          </div>

          <span>STAGE 02</span>
          <h3>Recovery planning</h3>

          <strong>{plannedActions.length}</strong>

          <p>
            Recommended recovery interventions
          </p>
        </article>

        <article className="surface unified-stage">
          <div className="unified-stage-icon">
            <ShieldCheck size={20} />
          </div>

          <span>STAGE 03</span>
          <h3>Recovery simulation</h3>

          <strong>{recovered.length}</strong>

          <p>
            Services recovered in the simulation
          </p>
        </article>

      </div>

      <article className="surface unified-risk-panel">

        <div className="unified-panel-heading">
          <div>
            <h3>Risk transformation</h3>
            <p>
              {recoveryResult
                ? "Before and after the selected recovery interventions"
                : "Recovery simulation has not been run yet"}
            </p>
          </div>

          {recoveryResult && (
            <span className="unified-risk-badge">
              <TrendingDown size={15} />
              {reductionPercent.toFixed(1)}% reduction
            </span>
          )}
        </div>

        <div className="unified-risk-values">
          <div>
            <span>Initial risk</span>
            <strong>{initialRisk.toFixed(1)}</strong>
          </div>

          <div>
            <span>Remaining risk</span>
            <strong>{finalRisk.toFixed(1)}</strong>
          </div>

          <div>
            <span>Risk reduced</span>
            <strong>{reduction.toFixed(1)}</strong>
          </div>
        </div>

        <div className="unified-risk-track">
          <div
            className="unified-risk-fill"
            style={{
              width: `${Math.min(100, finalRisk)}%`
            }}
          />
        </div>

        <div className="unified-risk-caption">
          Remaining risk after simulated intervention
        </div>

      </article>

      <div className="unified-detail-grid">

        <article className="surface unified-detail-card">
          <div className="unified-panel-heading">
            <h3>Recovery outcome</h3>
            <CheckCircle2 size={19} />
          </div>

          <div className="unified-outcome-row">
            <span>Recovered services</span>
            <strong>{recovered.length}</strong>
          </div>

          <div className="unified-outcome-row">
            <span>Remaining affected</span>
            <strong>{remaining.length}</strong>
          </div>

          <div className="unified-outcome-row">
            <span>Applied interventions</span>
            <strong>{appliedActions.length}</strong>
          </div>

          <div className="unified-outcome-row">
            <span>Resource cost</span>
            <strong>
              {Number(
                recoveryResult?.total_cost || 0
              )} units
            </strong>
          </div>
        </article>

        <article className="surface unified-detail-card">
          <div className="unified-panel-heading">
            <h3>Outstanding risks</h3>
            <AlertTriangle size={19} />
          </div>

          {remaining.length ? (
            remaining.map((item, index) => (
              <div
                className="unified-service-row"
                key={item.id || index}
              >
                <AlertTriangle size={15} />
                {serviceName(item)}
              </div>
            ))
          ) : (
            <p className="unified-no-data">
              {recoveryResult
                ? "No remaining affected services reported."
                : "Run recovery simulation to identify unresolved services."}
            </p>
          )}
        </article>

      </div>

      <article className="surface unified-action-panel">
        <div className="unified-panel-heading">
          <h3>Intervention execution summary</h3>
          <span>
            {appliedActions.length} applied
          </span>
        </div>

        {appliedActions.length ? (
          appliedActions.map((action, index) => (
            <div
              className="unified-action-row"
              key={action.id || index}
            >
              <div>
                <strong>{action.name || action.id}</strong>
                <small>
                  <Clock3 size={13} />
                  {action.minutes || 0} minutes
                </small>
              </div>

              <span>
                {action.cost || 0} units
              </span>
            </div>
          ))
        ) : (
          <p className="unified-no-data">
            No recovery interventions have been simulated yet.
          </p>
        )}
      </article>

      <div className="unified-disclaimer">
        <AlertTriangle size={15} />
        This report consolidates model outputs. Recovery outcomes
        are simulated using the configured dependency graph and
        recovery catalogue, not live infrastructure telemetry.
      </div>

    </section>
  );
}
