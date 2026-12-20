
import { useMemo } from "react";
import {
  GitBranch,
  AlertTriangle,
  ShieldAlert,
  ArrowDown,
  Network,
  Activity
} from "lucide-react";

import "./IncidentIntelligence.css";

export default function IncidentIntelligence({
  infrastructure,
  analysis
}) {
  const intelligence = useMemo(() => {
    if (!analysis || !infrastructure?.nodes?.length) {
      return null;
    }

    const nodes = infrastructure.nodes;
    const edges = infrastructure.edges || [];

    const nodeMap = new Map(
      nodes.map(node => [node.id, node])
    );

    const failedId = analysis.failed_id;
    const failedNode = nodeMap.get(failedId);

    if (!failedNode) return null;

    const affected = analysis.affected_services || [];

    const adjacency = new Map();

    nodes.forEach(node => adjacency.set(node.id, []));

    edges.forEach(edge => {
      if (adjacency.has(edge.from)) {
        adjacency.get(edge.from).push(edge.to);
      }
    });

    const findPath = targetId => {
      const queue = [[failedId]];
      const visited = new Set([failedId]);

      while (queue.length) {
        const path = queue.shift();
        const current = path[path.length - 1];

        if (current === targetId) {
          return path;
        }

        for (const next of adjacency.get(current) || []) {
          if (!visited.has(next)) {
            visited.add(next);
            queue.push([...path, next]);
          }
        }
      }

      return [];
    };

    const tracedServices = affected.map(service => {
      const path = findPath(service.id);

      return {
        ...service,
        path,
        pathNames: path.map(id => nodeMap.get(id)?.name || id)
      };
    }).sort((a, b) =>
      Number(b.criticality || 0) -
      Number(a.criticality || 0)
    );

    const directImpacts = tracedServices.filter(
      service => service.path.length === 2
    );

    const indirectImpacts = tracedServices.filter(
      service => service.path.length > 2
    );

    const unreachable = tracedServices.filter(
      service => service.path.length === 0
    );

    const highestRisk = tracedServices[0] || null;

    return {
      failedNode,
      tracedServices,
      directImpacts,
      indirectImpacts,
      unreachable,
      highestRisk,
      adjacency
    };
  }, [infrastructure, analysis]);

  if (!analysis || !intelligence) {
    return (
      <section className="incident-intelligence">
        <div className="ii-empty">
          <Network size={30} />
          <h3>Incident intelligence unavailable</h3>
          <p>
            Run a failure analysis to generate dependency traces
            and root cause insights.
          </p>
        </div>
      </section>
    );
  }

  const {
    failedNode,
    tracedServices,
    directImpacts,
    indirectImpacts,
    unreachable,
    highestRisk
  } = intelligence;

  return (
    <section className="incident-intelligence">

      <div className="ii-heading">
        <div>
          <div className="ii-eyebrow">
            INTELLIGENCE / CAUSAL ANALYSIS
          </div>
          <h2>Incident Intelligence</h2>
          <p>
            Dependency-based explanation of the current failure scenario.
          </p>
        </div>

        <div className="ii-heading-icon">
          <GitBranch size={23} />
        </div>
      </div>

      <div className="ii-summary-grid">

        <article className="ii-stat">
          <span>Initiating failure</span>
          <strong>{failedNode.name}</strong>
          <small>Root event selected for analysis</small>
        </article>

        <article className="ii-stat">
          <span>Direct impacts</span>
          <strong>{directImpacts.length}</strong>
          <small>One dependency edge away</small>
        </article>

        <article className="ii-stat">
          <span>Indirect impacts</span>
          <strong>{indirectImpacts.length}</strong>
          <small>Multiple dependency edges away</small>
        </article>

        <article className="ii-stat">
          <span>Highest criticality impact</span>
          <strong>
            {highestRisk?.criticality ?? "—"}/10
          </strong>
          <small>
            {highestRisk?.service || "No affected service"}
          </small>
        </article>

      </div>

      <article className="ii-panel">

        <div className="ii-panel-heading">
          <div>
            <span className="ii-eyebrow">
              ROOT CAUSE
            </span>
            <h3>Initiating failure</h3>
          </div>

          <span className="ii-danger-tag">
            <AlertTriangle size={13} />
            FAILED
          </span>
        </div>

        <div className="ii-root-node">
          <div className="ii-node-icon">
            <ShieldAlert size={22} />
          </div>

          <div>
            <strong>{failedNode.name}</strong>
            <small>
              Component ID: {failedNode.id}
            </small>
          </div>

          <span>
            Criticality {failedNode.criticality}/10
          </span>
        </div>

        <div className="ii-explanation">
          The selected component is the initiating failure in this
          scenario. The dependency model traces its downstream
          relationships to identify services that subsequently
          lose required providers.
        </div>

      </article>

      <article className="ii-panel">

        <div className="ii-panel-heading">
          <div>
            <span className="ii-eyebrow">
              CASCADE TRACE
            </span>
            <h3>Failure propagation paths</h3>
          </div>

          <span className="ii-count">
            {tracedServices.length} affected
          </span>
        </div>

        {tracedServices.length ? (
          <div className="ii-path-list">

            {tracedServices.map((service, index) => (
              <div className="ii-path-card" key={service.id}>

                <div className="ii-path-top">
                  <div>
                    <span className="ii-path-number">
                      IMPACT {String(index + 1).padStart(2, "0")}
                    </span>

                    <h4>{service.service}</h4>
                  </div>

                  <span className="ii-criticality">
                    Criticality {service.criticality}/10
                  </span>
                </div>

                {service.path.length ? (
                  <div className="ii-chain">
                    {service.pathNames.map((name, pathIndex) => (
                      <div
                        className="ii-chain-item"
                        key={`${service.id}-${pathIndex}`}
                      >
                        <span
                          className={
                            pathIndex === 0
                              ? "ii-chain-root"
                              : pathIndex === service.pathNames.length - 1
                                ? "ii-chain-end"
                                : "ii-chain-middle"
                          }
                        >
                          {pathIndex + 1}
                        </span>

                        <strong>{name}</strong>

                        {pathIndex < service.pathNames.length - 1 && (
                          <ArrowDown size={15} />
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="ii-unavailable">
                    No dependency path found in the returned infrastructure graph.
                  </p>
                )}

                <div className="ii-path-footer">
                  <span>
                    {service.path.length === 2
                      ? "Direct dependency impact"
                      : service.path.length > 2
                        ? "Indirect cascading impact"
                        : "Path not established"}
                  </span>

                  <span>
                    {service.fails_at_hours ?? "—"} hours
                  </span>
                </div>

              </div>
            ))}

          </div>
        ) : (
          <div className="ii-empty">
            <Activity size={27} />
            <h3>No downstream impacts identified</h3>
            <p>
              No dependent service was predicted to fail in the
              current planning horizon.
            </p>
          </div>
        )}

      </article>

      <div className="ii-bottom-grid">

        <article className="ii-panel">
          <div className="ii-panel-heading">
            <h3>Direct impact</h3>
            <span className="ii-count">
              {directImpacts.length}
            </span>
          </div>

          {directImpacts.length ? (
            directImpacts.map(item => (
              <div className="ii-service-row" key={item.id}>
                <span>{item.service}</span>
                <strong>{item.criticality}/10</strong>
              </div>
            ))
          ) : (
            <p className="ii-muted">No direct impacts identified.</p>
          )}
        </article>

        <article className="ii-panel">
          <div className="ii-panel-heading">
            <h3>Indirect impact</h3>
            <span className="ii-count">
              {indirectImpacts.length}
            </span>
          </div>

          {indirectImpacts.length ? (
            indirectImpacts.map(item => (
              <div className="ii-service-row" key={item.id}>
                <span>{item.service}</span>
                <strong>{item.criticality}/10</strong>
              </div>
            ))
          ) : (
            <p className="ii-muted">No indirect impacts identified.</p>
          )}
        </article>

      </div>

      {unreachable.length > 0 && (
        <div className="ii-warning">
          <AlertTriangle size={17} />
          {unreachable.length} affected service(s) could not be
          traced through the returned dependency edges. Review the
          infrastructure graph before relying on these paths.
        </div>
      )}

      <p className="ii-disclaimer">
        Root cause here means the initiating component selected in
        the simulation, not an independently verified real-world
        cause. Paths are derived from the infrastructure dependency
        graph; they do not establish physical or operational causation.
      </p>

    </section>
  );
}
