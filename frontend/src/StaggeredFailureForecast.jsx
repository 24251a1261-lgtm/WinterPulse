import { API_BASE_URL } from "./config";

import { useEffect, useState } from "react";
import {
  Clock3,
  Plus,
  Play,
  RefreshCw,
  ShieldAlert,
  Trash2
} from "lucide-react";

const API = API_BASE_URL;
const HORIZON = 72;

export default function StaggeredFailureForecast({ infrastructure }) {
  const nodes = infrastructure?.nodes || [];

  const [events, setEvents] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (nodes.length && events.length === 0) {
      setEvents([{ id: nodes[0].id, hour: 0 }]);
    }
  }, [nodes]);

  const availableNodes = nodes.filter(
    node => !events.some(event => event.id === node.id)
  );

  function addEvent() {
    const nextNode = availableNodes[0];
    if (!nextNode) return;

    setEvents(previous => [
      ...previous,
      {
        id: nextNode.id,
        hour: 6
      }
    ]);
    setResult(null);
  }

  function updateEvent(index, field, value) {
    setEvents(previous =>
      previous.map((event, i) =>
        i === index
          ? {
              ...event,
              [field]: field === "hour" ? Number(value) : value
            }
          : event
      )
    );
    setResult(null);
  }

  function removeEvent(index) {
    setEvents(previous =>
      previous.filter((_, i) => i !== index)
    );
    setResult(null);
  }

  async function runForecast() {
    if (!events.length) {
      setError("Add at least one scheduled failure.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${API}/analyze/staggered`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          events: events.map(event => ({
            id: event.id,
            hour: Number(event.hour)
          }))
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to calculate the failure timeline."
        );
      }

      setResult(data);
    } catch (err) {
      setError(err.message || "Forecast request failed.");
    } finally {
      setLoading(false);
    }
  }

  function resetForecast() {
    setEvents(
      nodes.length ? [{ id: nodes[0].id, hour: 0 }] : []
    );
    setResult(null);
    setError("");
  }

  if (!nodes.length) return null;

  return (
    <section className="surface staggered-forecast">
      <div className="staggered-heading">
        <div>
          <span className="section-eyebrow">
            TEMPORAL RESILIENCE ENGINE
          </span>
          <h2>72-Hour Cascade Forecast</h2>
          <p>
            Schedule infrastructure disruptions at different hours
            and forecast their downstream consequences.
          </p>
        </div>

        <Clock3 size={23} />
      </div>

      <div className="staggered-notice">
        <ShieldAlert size={17} />
        <span>
          Scheduled failures are scenario inputs. Cascading failure
          times are calculated from dependency relationships and
          configured buffer hours.
        </span>
      </div>

      <div className="staggered-events-heading">
        <div>
          <h3>Failure schedule</h3>
          <p>Choose a component and the hour it becomes unavailable.</p>
        </div>

        <button
          className="secondary-button"
          type="button"
          onClick={addEvent}
          disabled={!availableNodes.length}
        >
          <Plus size={15} />
          Add failure
        </button>
      </div>

      <div className="staggered-event-list">
        {events.map((event, index) => (
          <div className="staggered-event-row" key={index}>
            <div className="staggered-event-number">
              {String(index + 1).padStart(2, "0")}
            </div>

            <label>
              <span>Component</span>
              <select
                value={event.id}
                onChange={e =>
                  updateEvent(index, "id", e.target.value)
                }
              >
                {nodes
                  .filter(node =>
                    node.id === event.id ||
                    !events.some(
                      (other, otherIndex) =>
                        other.id === node.id && otherIndex !== index
                    )
                  )
                  .map(node => (
                    <option key={node.id} value={node.id}>
                      {node.name}
                    </option>
                  ))}
              </select>
            </label>

            <label>
              <span>Failure hour</span>
              <input
                type="number"
                min="0"
                max={HORIZON}
                step="1"
                value={event.hour}
                onChange={e =>
                  updateEvent(index, "hour", e.target.value)
                }
              />
            </label>

            <button
              className="staggered-remove"
              type="button"
              onClick={() => removeEvent(index)}
              aria-label="Remove scheduled failure"
              title="Remove failure"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      <div className="staggered-actions">
        <button
          className="primary-button"
          type="button"
          onClick={runForecast}
          disabled={loading || !events.length}
        >
          <Play size={15} />
          {loading ? "Forecasting..." : "Run 72-hour forecast"}
        </button>

        <button
          className="secondary-button"
          type="button"
          onClick={resetForecast}
        >
          <RefreshCw size={15} />
          Reset
        </button>
      </div>

      {error && (
        <p className="forecast-error">{error}</p>
      )}

      {result && (
        <div className="staggered-results">
          <div className="staggered-results-heading">
            <div>
              <span className="section-eyebrow">FORECAST OUTPUT</span>
              <h3>Infrastructure failure timeline</h3>
            </div>
            <span className="staggered-risk">
              {result.risk_level} risk
            </span>
          </div>

          <div className="staggered-metrics">
            <article>
              <span>Scheduled failures</span>
              <strong>{result.scheduled_failure_count}</strong>
            </article>
            <article>
              <span>Cascading failures</span>
              <strong>{result.cascade_failure_count}</strong>
            </article>
            <article>
              <span>Downstream risk score</span>
              <strong>{result.total_risk_score}</strong>
            </article>
          </div>

          <div className="staggered-scale">
            <span>Hour 0</span>
            <span>Hour 24</span>
            <span>Hour 48</span>
            <span>Hour 72</span>
          </div>

          <div className="staggered-timeline">
            {result.timeline.map(item => (
              <div className="staggered-timeline-row" key={item.id}>
                <div className="staggered-service">
                  <strong>{item.service}</strong>
                  <small>
                    {item.failure_type === "scheduled"
                      ? "Scheduled disruption"
                      : "Cascading disruption"}
                  </small>
                </div>

                <div className="staggered-track">
                  <div
                    className={`staggered-marker ${
                      item.failure_type === "scheduled"
                        ? "scheduled"
                        : "cascading"
                    }`}
                    style={{
                      left: `${Math.min(
                        100,
                        (item.failure_hour / HORIZON) * 100
                      )}%`
                    }}
                    title={`Failure at hour ${item.failure_hour}`}
                  />
                </div>

                <strong className="staggered-hour">
                  T+{item.failure_hour}h
                </strong>
              </div>
            ))}
          </div>

          <div className="staggered-legend">
            <span>
              <i className="scheduled-dot" />
              Scheduled failure
            </span>
            <span>
              <i className="cascading-dot" />
              Cascading failure
            </span>
          </div>

          <div className="staggered-assumptions">
            <strong>Model assumptions</strong>
            {result.assumptions.map((assumption, index) => (
              <p key={index}>• {assumption}</p>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
