
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ShieldCheck,
  Target,
  Zap
} from "lucide-react";

import "./ExecutiveDecisionBriefing.css";

function getRiskTone(level = "") {
  const value = String(level).toLowerCase();

  if (value.includes("critical") || value.includes("high")) return "critical";
  if (value.includes("moderate") || value.includes("medium")) return "moderate";
  if (value.includes("low")) return "low";

  return "unknown";
}

function getActionName(action) {
  return (
    action?.name ||
    action?.action ||
    action?.title ||
    action?.action_name ||
    action?.label ||
    action?.id ||
    "Recovery action"
  );
}

function getActionReason(action) {
  return (
    action?.reason ||
    action?.description ||
    action?.explanation ||
    "Recommended by the recovery planning engine."
  );
}

function getActionTime(action) {
  return (
    action?.estimated_minutes ??
    action?.time_minutes ??
    action?.duration_minutes ??
    null
  );
}

function getActionCost(action) {
  return (
    action?.estimated_cost_units ??
    action?.cost ??
    action?.resource_cost ??
    action?.units ??
    null
  );
}

export default function ExecutiveDecisionBriefing({
  infrastructure,
  analysis,
  recovery,
  simulation
}) {
  const nodes = infrastructure?.nodes || [];
  const actions = recovery?.recommended_actions || [];

  const affectedServices = analysis?.affected_services || [];
  const protectedServices = analysis?.protected_services || [];

  const affectedCount =
    analysis?.affected_count ??
    affectedServices.length ??
    0;

  const riskScore = Number(
    analysis?.total_risk_score ??
    analysis?.risk_score ??
    0
  );

  const riskLevel = analysis?.risk_level || "Awaiting analysis";
  const tone = getRiskTone(riskLevel);

  const failedComponent =
    analysis?.failed_component ||
    analysis?.failed_component_name ||
    analysis?.failed_id ||
    "No failure selected";

  const recoveredServices =
    simulation?.recovered_services ||
    recovery?.recovered_services ||
    [];

  const remainingServices =
    simulation?.remaining_affected_services ||
    recovery?.remaining_affected_services ||
    recovery?.remaining_services ||
    [];

  const totalMinutes = actions.reduce((total, action) => {
    return total + Number(getActionTime(action) || 0);
  }, 0);

  const totalCost = actions.reduce((total, action) => {
    return total + Number(getActionCost(action) || 0);
  }, 0);

  const hasAnalysis = Boolean(analysis);
  const hasRecovery = actions.length > 0;

  const priority =
    tone === "critical" || tone === "moderate"
      ? "Prioritize critical service restoration and protect essential operations."
      : "Maintain readiness and monitor infrastructure dependencies.";

  const scenario =
    infrastructure?.scenario ||
    infrastructure?.scenario_name ||
    "Winter infrastructure disruption scenario";

  const formatList = items => {
    if (!Array.isArray(items)) return [];
    return items.map(item => {
      if (typeof item === "string") return item;
      return item?.service || item?.name || item?.id || "Service";
    });
  };

  const affectedNames = formatList(affectedServices);
  const protectedNames = formatList(protectedServices);
  const recoveredNames = formatList(recoveredServices);
  const remainingNames = formatList(remainingServices);

  return (
    <section className="edb">
      <div className="edb-header">
        <div>
          <span className="edb-eyebrow">
            EXECUTIVE INTELLIGENCE / DECISION SUPPORT
          </span>
          <h2>Executive Decision Briefing</h2>
          <p>
            A consolidated operational assessment generated from the selected
            infrastructure failure scenario.
          </p>
        </div>

        <div className="edb-document-icon">
          <ClipboardList size={22} />
        </div>
      </div>

      {!hasAnalysis ? (
        <div className="edb-empty">
          <Activity size={24} />
          <h3>Analysis required</h3>
          <p>
            Run an infrastructure failure analysis to generate an executive
            briefing and recovery priorities.
          </p>
        </div>
      ) : (
        <>
          <div className="edb-summary">
            <div className="edb-summary-top">
              <div>
                <span>SCENARIO ASSESSMENT</span>
                <h3>{scenario}</h3>
              </div>

              <div className={`edb-risk-badge ${tone}`}>
                {riskLevel}
              </div>
            </div>

            <div className="edb-summary-bottom">
              <div>
                <span>Initiating failure</span>
                <strong>{failedComponent}</strong>
              </div>

              <div>
                <span>Risk score</span>
                <strong>{Number.isFinite(riskScore) ? riskScore.toFixed(1) : "—"}</strong>
              </div>

              <div>
                <span>Planning horizon</span>
                <strong>{analysis?.horizon_hours ?? 72} hours</strong>
              </div>
            </div>
          </div>

          <div className="edb-kpis">
            <div>
              <AlertTriangle size={18} />
              <span>Affected services</span>
              <strong>{affectedCount}</strong>
            </div>

            <div>
              <ShieldCheck size={18} />
              <span>Protected services</span>
              <strong>{protectedNames.length}</strong>
            </div>

            <div>
              <CheckCircle2 size={18} />
              <span>Recovered services</span>
              <strong>{recoveredNames.length}</strong>
            </div>

            <div>
              <Target size={18} />
              <span>Recovery actions</span>
              <strong>{actions.length}</strong>
            </div>
          </div>

          <div className="edb-columns">
            <article className="edb-card">
              <div className="edb-card-heading">
                <AlertTriangle size={18} />
                <h3>Impact assessment</h3>
              </div>

              <p>
                The selected failure is associated with {affectedCount} affected
                service(s) in the current dependency analysis.
              </p>

              <div className="edb-list-heading">Affected services</div>

              {affectedNames.length ? (
                <ul className="edb-service-list">
                  {affectedNames.slice(0, 6).map((name, index) => (
                    <li key={`${name}-${index}`}>
                      <i className="edb-list-dot danger" />
                      {name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="edb-muted">No affected service details available.</p>
              )}

              {affectedNames.length > 6 && (
                <small className="edb-muted">
                  And {affectedNames.length - 6} more affected services.
                </small>
              )}
            </article>

            <article className="edb-card">
              <div className="edb-card-heading">
                <Zap size={18} />
                <h3>Recommended response</h3>
              </div>

              {hasRecovery ? (
                <div className="edb-actions">
                  {actions.slice(0, 4).map((action, index) => (
                    <div className="edb-action" key={action?.id || index}>
                      <div className="edb-action-number">{index + 1}</div>
                      <div>
                        <strong>{getActionName(action)}</strong>
                        <p>{getActionReason(action)}</p>
                        <div className="edb-action-meta">
                          {getActionTime(action) !== null && (
                            <span>
                              <Clock3 size={12} />
                              {getActionTime(action)} min
                            </span>
                          )}
                          {getActionCost(action) !== null && (
                            <span>
                              Resource units: {getActionCost(action)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="edb-muted">
                  No recovery recommendations are available yet. Generate a
                  recovery plan from the Recovery Planning workspace.
                </p>
              )}
            </article>
          </div>

          <div className="edb-decision">
            <div className="edb-decision-icon">
              <Target size={20} />
            </div>

            <div>
              <span>EXECUTIVE PRIORITY</span>
              <h3>{priority}</h3>
              <p>
                Validate resource availability and operational constraints
                before executing the recommended actions.
              </p>
            </div>
          </div>

          <div className="edb-outcome">
            <div>
              <span>RECOVERY PLAN ESTIMATE</span>
              <strong>{totalMinutes ? `${totalMinutes} min` : "Not available"}</strong>
              <small>Sum of listed action durations; actions may run in parallel.</small>
            </div>

            <div>
              <span>RESOURCE ESTIMATE</span>
              <strong>{totalCost ? `${totalCost} units` : "Not available"}</strong>
              <small>Sum of estimated resource units, when supplied.</small>
            </div>

            <div>
              <span>POST-RECOVERY STATUS</span>
              <strong>
                {simulation?.recovery_complete === true
                  ? "Complete"
                  : simulation
                    ? "Simulation available"
                    : "Not simulated"}
              </strong>
              <small>
                {remainingNames.length
                  ? `${remainingNames.length} service(s) remain affected in the supplied simulation.`
                  : "Run recovery simulation to assess remaining impact."}
              </small>
            </div>
          </div>

          <div className="edb-footnote">
            <Activity size={14} />
            <span>
              Decision support is based on the current simulated dataset and
              model assumptions. It is not a live emergency-management system
              or an automatic dispatch instruction.
            </span>
          </div>
        </>
      )}
    </section>
  );
}
