
import { useMemo, useState } from "react";
import {
  Wallet,
  ShieldCheck,
  Clock3,
  Target,
  TrendingUp,
  AlertTriangle,
  Activity,
  CheckCircle2
} from "lucide-react";

export default function ResourceAllocationPlanner({
  infrastructure,
  analysis
}) {
  const [budget, setBudget] = useState(70);

  const nodes = infrastructure?.nodes || [];
  const options = infrastructure?.recovery_options || {};

  const affectedServices = analysis?.affected_services || [];

  const affectedIds = useMemo(
    () => new Set(affectedServices.map(item => item.id)),
    [affectedServices]
  );

  const allocation = useMemo(() => {
    if (!analysis) {
      return {
        selected: [],
        coveredNodes: [],
        uncoveredNodes: [],
        totalCost: 0,
        totalBenefit: 0,
        remainingBudget: budget,
        coveragePercent: 0
      };
    }

    const actions = Object.entries(options).map(([id, action]) => ({
      id,
      name: action.name || id.replaceAll("_", " "),
      covers: action.covers || [],
      cost: Number(action.cost || 0),
      minutes: Number(action.minutes || 0)
    }));

    const criticality = Object.fromEntries(
      nodes.map(node => [
        node.id,
        Number(node.criticality || 1)
      ])
    );

    const selected = [];
    const protectedServices = new Set();

    let remainingBudget = budget;

    while (true) {
      let bestAction = null;
      let bestScore = 0;

      for (const action of actions) {
        if (
          selected.some(item => item.id === action.id) ||
          action.cost <= 0 ||
          action.cost > remainingBudget
        ) {
          continue;
        }

        const newlyCovered = action.covers.filter(
          id =>
            affectedIds.has(id) &&
            !protectedServices.has(id)
        );

        const benefit = newlyCovered.reduce(
          (sum, id) => sum + (criticality[id] || 1),
          0
        );

        const score = benefit / action.cost;

        if (score > bestScore) {
          bestScore = score;

          bestAction = {
            ...action,
            newlyCovered,
            benefit,
            efficiency: score
          };
        }
      }

      if (!bestAction || bestScore <= 0) break;

      selected.push(bestAction);

      bestAction.newlyCovered.forEach(
        id => protectedServices.add(id)
      );

      remainingBudget -= bestAction.cost;
    }

    const totalCost = selected.reduce(
      (sum, action) => sum + action.cost,
      0
    );

    const totalBenefit = selected.reduce(
      (sum, action) => sum + action.benefit,
      0
    );

    const coveredNodes = affectedServices.filter(
      node => protectedServices.has(node.id)
    );

    const uncoveredNodes = affectedServices.filter(
      node => !protectedServices.has(node.id)
    );

    return {
      selected,
      coveredNodes,
      uncoveredNodes,
      totalCost,
      totalBenefit,
      remainingBudget,
      coveragePercent: affectedServices.length
        ? (coveredNodes.length / affectedServices.length) * 100
        : 0
    };
  }, [
    nodes,
    options,
    budget,
    analysis,
    affectedIds,
    affectedServices
  ]);

  return (
    <section className="allocation-section">

      <div className="allocation-heading">
        <div>
          <span className="section-eyebrow">
            RESOURCE COMMAND / OPTIMIZATION
          </span>

          <h2>Scenario-Aware Resource Allocation</h2>

          <p>
            Optimize emergency intervention selection against the
            affected services in the active failure scenario.
          </p>
        </div>

        <div className="allocation-icon">
          <Wallet size={23} />
        </div>
      </div>

      {!analysis ? (
        <article className="surface allocation-empty">
          <AlertTriangle size={20} />
          Run a failure analysis to generate a scenario-specific
          resource allocation plan.
        </article>
      ) : (
        <>
          <article className="surface allocation-budget">
            <div className="allocation-budget-heading">
              <div>
                <span>AVAILABLE RESOURCE BUDGET</span>
                <h3>{budget} units</h3>
              </div>

              <Target size={23} />
            </div>

            <input
              type="range"
              min="10"
              max="200"
              step="5"
              value={budget}
              onChange={event =>
                setBudget(Number(event.target.value))
              }
            />

            <div className="allocation-range-labels">
              <span>10 units</span>
              <span>200 units</span>
            </div>
          </article>

          <div className="allocation-metrics">
            <article className="allocation-metric">
              <span>Allocated resources</span>
              <strong>{allocation.totalCost}</strong>
              <small>Resource units</small>
            </article>

            <article className="allocation-metric">
              <span>Remaining budget</span>
              <strong>{allocation.remainingBudget}</strong>
              <small>Available units</small>
            </article>

            <article className="allocation-metric">
              <span>Affected services covered</span>
              <strong>
                {allocation.coveredNodes.length}/
                {affectedServices.length}
              </strong>
              <small>Scenario-specific coverage</small>
            </article>

            <article className="allocation-metric">
              <span>Criticality benefit</span>
              <strong>{allocation.totalBenefit}</strong>
              <small>Covered service weights</small>
            </article>
          </div>

          <article className="surface allocation-plan">
            <div className="allocation-plan-heading">
              <div>
                <h3>Recommended intervention portfolio</h3>
                <p>
                  Greedy selection based on newly covered
                  affected-service criticality per resource unit.
                </p>
              </div>

              <span className="allocation-count">
                {allocation.selected.length} actions
              </span>
            </div>

            {allocation.selected.length ? (
              <div className="allocation-action-list">
                {allocation.selected.map((action, index) => (
                  <div
                    className="allocation-action"
                    key={action.id}
                  >
                    <div className="allocation-action-number">
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div className="allocation-action-content">
                      <strong>{action.name}</strong>

                      <div className="allocation-action-meta">
                        <span>
                          <Wallet size={13} />
                          {action.cost} units
                        </span>

                        <span>
                          <Clock3 size={13} />
                          {action.minutes} min
                        </span>

                        <span>
                          <TrendingUp size={13} />
                          {action.efficiency.toFixed(2)}
                          {" "}benefit/unit
                        </span>
                      </div>

                      <div className="allocation-covered">
                        Newly covered:{" "}
                        {action.newlyCovered.join(", ")}
                      </div>
                    </div>

                    <ShieldCheck
                      className="allocation-check"
                      size={19}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="allocation-empty">
                <AlertTriangle size={19} />
                No eligible recovery action fits the current
                budget for the affected services.
              </div>
            )}
          </article>

          <article className="allocation-coverage">
            <div className="allocation-coverage-heading">
              <strong>Affected-service coverage</strong>
              <strong>
                {allocation.coveragePercent.toFixed(1)}%
              </strong>
            </div>

            <div className="allocation-progress">
              <div
                style={{
                  width: `${allocation.coveragePercent}%`
                }}
              />
            </div>

            <div className="allocation-covered-nodes">
              {affectedServices.map(node => {
                const covered = allocation.coveredNodes.some(
                  item => item.id === node.id
                );

                return (
                  <span
                    key={node.id}
                    className={
                      covered ? "covered" : "not-covered"
                    }
                  >
                    {covered ? "✓" : "○"}{" "}
                    {node.service || node.id}
                  </span>
                );
              })}
            </div>
          </article>

          <article className="surface allocation-plan">
            <div className="allocation-plan-heading">
              <div>
                <h3>Uncovered affected services</h3>
                <p>
                  Services not covered by the selected intervention
                  portfolio.
                </p>
              </div>

              <span className="allocation-count">
                {allocation.uncoveredNodes.length} remaining
              </span>
            </div>

            {allocation.uncoveredNodes.length ? (
              <div className="allocation-action-list">
                {allocation.uncoveredNodes.map(node => (
                  <div className="allocation-action" key={node.id}>
                    <AlertTriangle size={18} color="#e8ad55" />

                    <div className="allocation-action-content">
                      <strong>{node.service || node.id}</strong>
                      <div className="allocation-covered">
                        Criticality: {node.criticality}/10
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="allocation-empty">
                <CheckCircle2 size={19} />
                All affected services are covered by the
                selected intervention portfolio.
              </div>
            )}
          </article>

          <div className="allocation-disclaimer">
            <Activity size={16} />
            This is a planning heuristic based on configured
            recovery catalogue coverage and service criticality.
            Catalogue coverage does not guarantee actual recovery.
            The greedy algorithm does not guarantee a globally
            optimal portfolio.
          </div>
        </>
      )}
    </section>
  );
}
