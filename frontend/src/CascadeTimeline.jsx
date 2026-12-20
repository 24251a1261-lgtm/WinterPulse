
import {
  Clock3,
  AlertTriangle,
  CheckCircle2,
  Activity
} from "lucide-react";

export default function CascadeTimeline({ analysis }) {
  if (!analysis) {
    return (
      <article className="surface">
        <h2>Cascade failure timeline</h2>
        <p>Run a failure analysis to view the projected cascade.</p>
      </article>
    );
  }

  const events = [
    {
      id: analysis.failed_id,
      service: analysis.failed_component,
      hours: 0,
      criticality: 10,
      initial: true
    },
    ...(analysis.affected_services || []).map(item => ({
      id: item.id,
      service: item.service,
      hours: item.fails_at_hours,
      criticality: item.criticality,
      initial: false
    }))
  ].sort((a, b) => a.hours - b.hours);

  const horizon = analysis.horizon_hours || 72;
  const maxHours = Math.max(
    horizon,
    ...events.map(event => event.hours)
  );

  return (
    <article className="surface cascade-timeline">
      <div className="section-head">
        <div>
          <div className="eyebrow">FAILURE PROPAGATION / 72-HOUR WINDOW</div>
          <h2>Cascade failure timeline</h2>
          <p>
            Projected service disruptions following the initiating failure.
          </p>
        </div>
        <span className="round-icon">
          <Clock3 size={19} />
        </span>
      </div>

      <div className="cascade-summary">
        <div>
          <AlertTriangle size={17} />
          <span>
            <b>{events.length - 1}</b> downstream services projected to fail
          </span>
        </div>
        <div>
          <Activity size={17} />
          <span>
            Planning horizon: <b>{horizon} hours</b>
          </span>
        </div>
      </div>

      <div className="cascade-axis">
        <span>Failure event</span>
        <span>Time after initial failure</span>
      </div>

      <div className="cascade-events">
        {events.map((event, index) => {
          const position = Math.min(
            100,
            (event.hours / maxHours) * 100
          );

          return (
            <div className="cascade-event" key={event.id}>
              <div className="cascade-event-info">
                <span
                  className={`cascade-dot ${
                    event.initial ? "initial" : "downstream"
                  }`}
                />
                <div>
                  <b>{event.service}</b>
                  <small>
                    {event.initial
                      ? "Initiating infrastructure failure"
                      : `Criticality ${event.criticality}/10`}
                  </small>
                </div>
              </div>

              <div className="cascade-track">
                <div
                  className={`cascade-marker ${
                    event.initial ? "initial" : "downstream"
                  }`}
                  style={{ left: `${position}%` }}
                  title={`${event.hours} hours`}
                />
              </div>

              <strong className="cascade-time">
                {event.initial ? "T+0" : `T+${event.hours}h`}
              </strong>
            </div>
          );
        })}
      </div>

      {analysis.protected_services?.length > 0 && (
        <div className="cascade-protected">
          <CheckCircle2 size={18} />
          <div>
            <b>
              {analysis.protected_services.length} services retain protection
            </b>
            <p>
              These services have dependencies exposed to the failure but
              remain operational within the current planning assumptions.
            </p>
          </div>
        </div>
      )}

      <p className="cascade-note">
        Timeline values are model projections based on dependency relationships
        and configured buffer hours, not live infrastructure measurements.
      </p>
    </article>
  );
}
