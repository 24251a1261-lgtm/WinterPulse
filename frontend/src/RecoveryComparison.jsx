
import {
  Activity,
  ShieldCheck,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Wallet
} from "lucide-react";

const firstValue = (object, keys, fallback = null) => {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null) {
      return object[key];
    }
  }

  return fallback;
};

const getName = item => {
  if (typeof item === "string") return item;

  return firstValue(
    item,
    ["name", "service", "component", "action", "id"],
    "Unknown item"
  );
};

const getNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

export default function RecoveryComparison({ recoveryResult }) {
  if (!recoveryResult) {
    return (
      <section className="surface recovery-comparison-empty">
        <Activity size={22} />
        <div>
          <h3>Recovery Impact Comparison</h3>
          <p>
            Select recovery interventions and run a simulation
            to compare infrastructure risk before and after recovery.
          </p>
        </div>
      </section>
    );
  }

  const before = getNumber(
    firstValue(recoveryResult, [
      "risk_before",
      "before_risk",
      "initial_risk"
    ])
  );

  const after = getNumber(
    firstValue(recoveryResult, [
      "risk_after",
      "after_risk",
      "remaining_risk"
    ])
  );

  const reportedReduction = firstValue(
    recoveryResult,
    [
      "risk_reduction",
      "risk_reduction_percent",
      "risk_reduced"
    ]
  );

  const reduction = reportedReduction !== null
    ? getNumber(reportedReduction)
    : Math.max(0, before - after);

  const reductionPercent = before > 0
    ? Math.max(
        0,
        Math.min(100, ((before - after) / before) * 100)
      )
    : 0;

  const recovered = firstValue(
    recoveryResult,
    [
      "recovered_services",
      "restored_services"
    ],
    []
  );

  const remaining = firstValue(
    recoveryResult,
    [
      "remaining_services",
      "remaining_affected",
      "unrecovered_services",
      "still_affected"
    ],
    []
  );

  const actions = firstValue(
    recoveryResult,
    [
      "selected_actions",
      "recommended_actions",
      "actions"
    ],
    []
  );

  const recoveredList = Array.isArray(recovered)
    ? recovered
    : [];

  const remainingList = Array.isArray(remaining)
    ? remaining
    : [];

  const actionList = Array.isArray(actions)
    ? actions
    : [];

  const totalCost = actionList.reduce((sum, action) => {
    const cost = getNumber(
      firstValue(action, [
        "estimated_cost_units",
        "cost",
        "resource_cost",
        "units"
      ]),
      0
    );

    return sum + cost;
  }, 0);

  const reportedTotalCost = firstValue(
    recoveryResult,
    ["total_cost", "total_cost_units"]
  );

  const finalCost = reportedTotalCost !== null
    ? getNumber(reportedTotalCost)
    : totalCost;

  const totalTime = actionList.reduce((maximum, action) => {
    const minutes = getNumber(
      firstValue(action, [
        "estimated_minutes",
        "minutes",
        "time_minutes",
        "duration_minutes"
      ]),
      0
    );

    return Math.max(maximum, minutes);
  }, 0);

  const formatNumber = value =>
    getNumber(value).toFixed(2).replace(/\.00$/, "");

  return (
    <section className="recovery-comparison-section">

      <div className="recovery-comparison-heading">
        <div>
          <span className="section-eyebrow">
            RECOVERY INTELLIGENCE / IMPACT
          </span>

          <h2>Recovery Impact Comparison</h2>

          <p>
            Measure the simulated improvement after applying
            the selected emergency interventions.
          </p>
        </div>

        <div className="recovery-comparison-icon">
          <ShieldCheck size={23} />
        </div>
      </div>

      <div className="recovery-comparison-metrics">

        <article className="recovery-comparison-metric">
          <span>Initial risk</span>
          <strong>{formatNumber(before)}</strong>
          <small>Before intervention</small>
        </article>

        <article className="recovery-comparison-metric">
          <span>Remaining risk</span>
          <strong>{formatNumber(after)}</strong>
          <small>After intervention</small>
        </article>

        <article className="recovery-comparison-metric">
          <span>Risk reduction</span>
          <strong>{formatNumber(reduction)}</strong>
          <small>{reductionPercent.toFixed(1)}% improvement</small>
        </article>

        <article className="recovery-comparison-metric">
          <span>Services recovered</span>
          <strong>{recoveredList.length}</strong>
          <small>Simulated recovery</small>
        </article>

      </div>

      <article className="surface recovery-risk-comparison">

        <div className="recovery-risk-heading">
          <div>
            <h3>Infrastructure risk transformation</h3>
            <p>Comparison of simulated risk scores</p>
          </div>

          <span className="recovery-risk-status">
            <TrendingDown size={15} />
            {reductionPercent.toFixed(1)}% reduced
          </span>
        </div>

        <div className="recovery-risk-row">
          <div>
            <span>Before recovery</span>
            <strong>{formatNumber(before)}</strong>
          </div>

          <div className="recovery-risk-track">
            <div
              className="recovery-risk-before"
              style={{
                width: `${Math.max(0, Math.min(100, before))}%`
              }}
            />
          </div>
        </div>

        <div className="recovery-risk-row">
          <div>
            <span>After recovery</span>
            <strong>{formatNumber(after)}</strong>
          </div>

          <div className="recovery-risk-track">
            <div
              className="recovery-risk-after"
              style={{
                width: `${Math.max(0, Math.min(100, after))}%`
              }}
            />
          </div>
        </div>

      </article>

      <div className="recovery-detail-grid">

        <article className="surface recovery-detail-card">
          <div className="recovery-detail-heading">
            <CheckCircle2 size={19} />
            <h3>Recovered services</h3>
            <span>{recoveredList.length}</span>
          </div>

          {recoveredList.length > 0 ? (
            recoveredList.map((service, index) => (
              <div
                className="recovery-service-item"
                key={index}
              >
                <ShieldCheck size={15} />
                {getName(service)}
              </div>
            ))
          ) : (
            <p className="recovery-no-items">
              No services recovered in this simulation.
            </p>
          )}
        </article>

        <article className="surface recovery-detail-card">
          <div className="recovery-detail-heading warning">
            <AlertTriangle size={19} />
            <h3>Remaining affected</h3>
            <span>{remainingList.length}</span>
          </div>

          {remainingList.length > 0 ? (
            remainingList.map((service, index) => (
              <div
                className="recovery-service-item remaining"
                key={index}
              >
                <AlertTriangle size={15} />
                {getName(service)}
              </div>
            ))
          ) : (
            <p className="recovery-no-items">
              No remaining affected services were reported.
            </p>
          )}
        </article>

      </div>

      <article className="surface recovery-actions-summary">

        <div className="recovery-detail-heading">
          <Activity size={19} />
          <h3>Applied interventions</h3>
          <span>{actionList.length}</span>
        </div>

        {actionList.length > 0 ? (
          actionList.map((action, index) => {
            const name = getName(action);

            const minutes = firstValue(action, [
              "estimated_minutes",
              "minutes",
              "time_minutes",
              "duration_minutes"
            ]);

            const cost = firstValue(action, [
              "estimated_cost_units",
              "cost",
              "resource_cost",
              "units"
            ]);

            return (
              <div
                className="recovery-applied-action"
                key={action.id || index}
              >
                <div>
                  <strong>{name}</strong>
                  <small>
                    <Clock3 size={13} />
                    {minutes === null
                      ? "Time unavailable"
                      : `${formatNumber(minutes)} minutes`}
                  </small>
                </div>

                <span>
                  <Wallet size={13} />
                  {cost === null
                    ? "Cost unavailable"
                    : `${formatNumber(cost)} units`}
                </span>
              </div>
            );
          })
        ) : (
          <p className="recovery-no-items">
            No applied interventions were reported.
          </p>
        )}

        <div className="recovery-total-cost">
          <span>Total simulated resource cost</span>
          <strong>{formatNumber(finalCost)} units</strong>
        </div>

        <div className="recovery-total-cost">
          <span>Longest individual action duration</span>
          <strong>
            {totalTime > 0 ? `${totalTime} minutes` : "Not provided"}
          </strong>
        </div>

      </article>

      <div className="recovery-comparison-disclaimer">
        Results represent dependency-model simulation outputs,
        not guaranteed real-world restoration or measured
        infrastructure performance. Recovery time is the longest
        individual action duration, not a confirmed completion time.
      </div>

    </section>
  );
}
