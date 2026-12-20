
import { useMemo } from "react";
import {
  ShieldCheck,
  Clock3,
  Wallet,
  Target,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Activity
} from "lucide-react";

import "./ResponseDecisionSupport.css";

const firstValue = (object, keys, fallback = null) => {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null) {
      return object[key];
    }
  }

  return fallback;
};

const displayNumber = value => {
  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? Number(number.toFixed(2)).toString()
    : String(value);
};

const getActionName = action =>
  firstValue(
    action,
    ["action", "name", "title", "action_name", "label", "id"],
    "Recovery action"
  );

const getActionDescription = action =>
  firstValue(
    action,
    ["reason", "description", "explanation"],
    "Recommended recovery action from the recovery engine."
  );

const getCoveredServices = action =>
  firstValue(
    action,
    [
      "services_recovered",
      "covers",
      "covered_services",
      "affected_services",
      "services"
    ],
    []
  );

const getServiceName = service => {
  if (typeof service === "string") return service;

  return firstValue(
    service,
    ["service", "name", "component", "id"],
    "Affected service"
  );
};

export default function ResponseDecisionSupport({
  recovery,
  analysis
}) {
  const decision = useMemo(() => {
    if (!recovery) return null;

    const rawActions = firstValue(
      recovery,
      ["recommended_actions", "actions", "selected_actions"],
      []
    );

    const actions = Array.isArray(rawActions)
      ? rawActions
      : [];

    const remaining = firstValue(
      recovery,
      [
        "remaining_services",
        "unrecovered_services",
        "still_affected"
      ],
      []
    );

    const recovered = firstValue(
      recovery,
      [
        "recovered_services",
        "restored_services"
      ],
      []
    );

    const beforeRisk = firstValue(
      recovery,
      [
        "risk_before",
        "before_risk",
        "initial_risk"
      ]
    );

    const afterRisk = firstValue(
      recovery,
      [
        "risk_after",
        "after_risk",
        "remaining_risk"
      ]
    );

    const riskReduction = firstValue(
      recovery,
      [
        "risk_reduction_percent",
        "risk_reduction",
        "risk_reduced"
      ]
    );

    const totalCost = actions.reduce((sum, action) => {
      const cost = Number(
        firstValue(
          action,
          [
            "estimated_cost_units",
            "cost",
            "resource_cost",
            "units"
          ],
          0
        )
      );

      return sum + (
        Number.isFinite(cost) ? cost : 0
      );
    }, 0);

    const totalTime = actions.reduce((max, action) => {
      const time = Number(
        firstValue(
          action,
          [
            "estimated_minutes",
            "time_minutes",
            "duration_minutes",
            "estimated_time_minutes"
          ],
          0
        )
      );

      return Math.max(
        max,
        Number.isFinite(time) ? time : 0
      );
    }, 0);

    const hasCost = actions.some(action =>
      firstValue(
        action,
        [
          "estimated_cost_units",
          "cost",
          "resource_cost",
          "units"
        ]
      ) !== null
    );

    const hasTime = actions.some(action =>
      firstValue(
        action,
        [
          "estimated_minutes",
          "time_minutes",
          "duration_minutes",
          "estimated_time_minutes"
        ]
      ) !== null
    );

    const remainingCount = Array.isArray(remaining)
      ? remaining.length
      : Number(remaining || 0);

    const recoveredCount = Array.isArray(recovered)
      ? recovered.length
      : Number(recovered || 0);

    const actionRecoveredCount = actions.reduce(
      (sum, action) => {
        const services = getCoveredServices(action);

        return sum + (
          Array.isArray(services) ? services.length : 0
        );
      },
      0
    );

    return {
      actions,
      remaining,
      recovered,
      beforeRisk,
      afterRisk,
      riskReduction,
      totalCost,
      totalTime,
      hasCost,
      hasTime,
      remainingCount,
      recoveredCount:
        recoveredCount || actionRecoveredCount
    };
  }, [recovery]);

  if (!decision) {
    return (
      <section className="response-decision">
        <div className="rds-empty">
          <Activity size={28} />
          <h3>Response insights awaiting recovery analysis</h3>
          <p>
            Run a failure and recovery analysis to generate
            response priorities.
          </p>
        </div>
      </section>
    );
  }

  const {
    actions,
    remaining,
    recovered,
    beforeRisk,
    afterRisk,
    riskReduction,
    totalCost,
    totalTime,
    hasCost,
    hasTime,
    remainingCount,
    recoveredCount
  } = decision;

  return (
    <section className="response-decision">

      <div className="rds-heading">
        <div>
          <span className="rds-eyebrow">
            OPERATIONS / RESPONSE PLANNING
          </span>
          <h2>Response Decision Support</h2>
          <p>
            Recovery priorities and residual impact from the
            current scenario.
          </p>
        </div>

        <div className="rds-heading-icon">
          <ShieldCheck size={23} />
        </div>
      </div>

      <div className="rds-metrics">

        <article className="rds-metric">
          <span>Recommended actions</span>
          <strong>{actions.length}</strong>
          <small>Actions in the recovery plan</small>
        </article>

        <article className="rds-metric">
          <span>Recovered services</span>
          <strong>{recoveredCount}</strong>
          <small>Reported recovery coverage</small>
        </article>

        <article className="rds-metric">
          <span>Remaining impacts</span>
          <strong>{remainingCount}</strong>
          <small>Services still at risk</small>
        </article>

        <article className="rds-metric">
          <span>Risk reduction</span>
          <strong>
            {riskReduction === null
              ? "—"
              : displayNumber(riskReduction)}
          </strong>
          <small>Reported risk reduction</small>
        </article>

      </div>

      <div className="rds-two-column">

        <article className="rds-panel">

          <div className="rds-panel-heading">
            <div>
              <span className="rds-eyebrow">
                PRIORITY QUEUE
              </span>
              <h3>Recommended recovery actions</h3>
            </div>

            <span className="rds-count">
              {actions.length} actions
            </span>
          </div>

          {actions.length > 0 ? (
            <div className="rds-action-list">

              {actions.map((action, index) => {
                const name = getActionName(action);
                const description = getActionDescription(action);
                const covered = getCoveredServices(action);

                const serviceList = Array.isArray(covered)
                  ? covered
                  : [];

                const time = firstValue(
                  action,
                  [
                    "estimated_minutes",
                    "time_minutes",
                    "duration_minutes",
                    "estimated_time_minutes"
                  ]
                );

                const cost = firstValue(
                  action,
                  [
                    "estimated_cost_units",
                    "cost",
                    "resource_cost",
                    "units"
                  ]
                );

                return (
                  <div
                    className="rds-action"
                    key={`${name}-${index}`}
                  >

                    <div className="rds-action-number">
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div className="rds-action-content">

                      <div className="rds-action-title">
                        <h4>{name}</h4>
                        <span>Priority {index + 1}</span>
                      </div>

                      <p>{description}</p>

                      <div className="rds-action-meta">
                        <span>
                          <Clock3 size={13} />
                          {time === null
                            ? "Time unavailable"
                            : `${displayNumber(time)} min`}
                        </span>

                        <span>
                          <Wallet size={13} />
                          {cost === null
                            ? "Cost unavailable"
                            : `${displayNumber(cost)} units`}
                        </span>
                      </div>

                      {serviceList.length > 0 && (
                        <div className="rds-coverage">
                          <small>Services covered</small>

                          <div className="rds-tags">
                            {serviceList.map(
                              (service, serviceIndex) => (
                                <span key={`${name}-${serviceIndex}`}>
                                  {getServiceName(service)}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      )}

                    </div>

                  </div>
                );
              })}

            </div>
          ) : (
            <div className="rds-empty compact">
              <AlertTriangle size={23} />
              <h3>No recovery actions available</h3>
              <p>
                The current recovery result contains no
                recommended actions.
              </p>
            </div>
          )}

        </article>

        <div className="rds-side-stack">

          <article className="rds-panel">

            <div className="rds-panel-heading">
              <div>
                <span className="rds-eyebrow">
                  RECOVERY OUTCOME
                </span>
                <h3>Risk comparison</h3>
              </div>

              <Target size={19} />
            </div>

            <div className="rds-risk-row">
              <span>Initial risk</span>
              <strong>
                {beforeRisk === null
                  ? "Not available"
                  : displayNumber(beforeRisk)}
              </strong>
            </div>

            <div className="rds-risk-arrow">
              <ArrowRight size={17} />
            </div>

            <div className="rds-risk-row">
              <span>Risk after recovery</span>
              <strong>
                {afterRisk === null
                  ? "Not available"
                  : displayNumber(afterRisk)}
              </strong>
            </div>

            <div className="rds-risk-reduction">
              <span>Reported reduction</span>
              <strong>
                {riskReduction === null
                  ? "Not available"
                  : displayNumber(riskReduction)}
              </strong>
            </div>

          </article>

          <article className="rds-panel">

            <div className="rds-panel-heading">
              <h3>Plan resource summary</h3>
            </div>

            <div className="rds-resource-row">
              <Clock3 size={17} />
              <div>
                <span>Estimated completion time</span>
                <strong>
                  {hasTime
                    ? `${totalTime} minutes`
                    : "Not provided"}
                </strong>
              </div>
            </div>

            <div className="rds-resource-row">
              <Wallet size={17} />
              <div>
                <span>Combined action cost</span>
                <strong>
                  {hasCost
                    ? `${totalCost} units`
                    : "Not provided"}
                </strong>
              </div>
            </div>

            <p className="rds-note">
              Completion time uses the longest individual action
              duration, assuming actions can run in parallel.
              Combined cost sums the reported action costs.
            </p>

          </article>

        </div>

      </div>

      <div className="rds-panel">

        <div className="rds-panel-heading">
          <div>
            <span className="rds-eyebrow">
              POST-RECOVERY MONITORING
            </span>
            <h3>Residual service impact</h3>
          </div>

          <span className="rds-count">
            {remainingCount} remaining
          </span>
        </div>

        {Array.isArray(remaining) && remaining.length > 0 ? (
          <div className="rds-service-list">
            {remaining.map((service, index) => (
              <div className="rds-service" key={index}>
                <AlertTriangle size={15} />
                <span>{getServiceName(service)}</span>
                <strong>Monitor</strong>
              </div>
            ))}
          </div>
        ) : remainingCount === 0 ? (
          <div className="rds-success">
            <CheckCircle2 size={19} />
            No remaining services were reported by the recovery engine.
          </div>
        ) : (
          <p className="rds-muted">
            Residual service details were not included in this
            recovery result.
          </p>
        )}

        {Array.isArray(recovered) && recovered.length > 0 && (
          <>
            <div className="rds-recovered-heading">
              <CheckCircle2 size={15} />
              Recovered services
            </div>

            <div className="rds-tags">
              {recovered.map((service, index) => (
                <span key={index}>
                  {getServiceName(service)}
                </span>
              ))}
            </div>
          </>
        )}

      </div>

      <p className="rds-disclaimer">
        Action order reflects the order returned by the recovery engine.
        Time and cost totals are planning estimates, not live dispatch
        confirmations.
      </p>

    </section>
  );
}
