import { API_BASE_URL } from "./config";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  RefreshCw,
  ShieldAlert,
  TrendingUp
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const API = API_BASE_URL;

function defaultProbability(criticality) {
  if (criticality >= 10) return 12;
  if (criticality >= 9) return 10;
  if (criticality >= 8) return 8;
  return 6;
}

export default function ProbabilityForecast({ infrastructure }) {
  const nodes = infrastructure?.nodes || [];

  const [probabilities, setProbabilities] = useState({});
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setProbabilities(previous => {
      const next = { ...previous };

      nodes.forEach(node => {
        if (next[node.id] === undefined) {
          next[node.id] = defaultProbability(node.criticality);
        }
      });

      return next;
    });
  }, [infrastructure]);

  useEffect(() => {
    if (!nodes.length) return;

    let cancelled = false;

    async function loadScenarios() {
      setLoading(true);
      setError("");

      try {
        const results = await Promise.all(
          nodes.map(async node => {
            const response = await fetch(
              `${API}/analyze/${node.id}`
            );

            if (!response.ok) {
              throw new Error(`Could not analyse ${node.name}`);
            }

            const data = await response.json();

            return {
              id: node.id,
              name: node.name,
              criticality: node.criticality,
              affectedCount: data.affected_count ?? 0,
              riskScore: data.total_risk_score ?? 0,
              riskLevel: data.risk_level ?? "low"
            };
          })
        );

        if (!cancelled) {
          setScenarios(results);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load forecast data.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadScenarios();

    return () => {
      cancelled = true;
    };
  }, [infrastructure]);

  const forecast = useMemo(() => {
    return scenarios
      .map(scenario => {
        const probability = probabilities[scenario.id] ?? 0;

        return {
          ...scenario,
          probability,
          weightedRisk: Number(
            (scenario.riskScore * probability / 100).toFixed(2)
          )
        };
      })
      .sort((a, b) => b.weightedRisk - a.weightedRisk);
  }, [scenarios, probabilities]);

  const totalWeightedRisk = forecast.reduce(
    (total, item) => total + item.weightedRisk,
    0
  );

  const highestRisk = forecast[0];

  function updateProbability(id, value) {
    setProbabilities(previous => ({
      ...previous,
      [id]: Number(value)
    }));
  }

  function resetProbabilities() {
    const reset = {};

    nodes.forEach(node => {
      reset[node.id] = defaultProbability(node.criticality);
    });

    setProbabilities(reset);
  }

  if (!nodes.length) {
    return null;
  }

  return (
    <section className="surface probability-forecast">
      <div className="probability-heading">
        <div>
          <span className="section-eyebrow">PREDICTIVE INTELLIGENCE</span>
          <h2>Failure Probability Forecast</h2>
          <p>
            Prioritise infrastructure risks using configurable
            scenario probabilities and simulated downstream impact.
          </p>
        </div>

        <button
          className="secondary-button"
          onClick={resetProbabilities}
          type="button"
        >
          <RefreshCw size={15} />
          Reset assumptions
        </button>
      </div>

      <div className="probability-notice">
        <AlertTriangle size={17} />
        <span>
          Default probabilities are illustrative assumptions for this
          demonstration. They are not measured failure rates or
          statistically trained predictions.
        </span>
      </div>

      {loading && (
        <p className="forecast-status">Calculating scenario impacts...</p>
      )}

      {error && (
        <p className="forecast-error">{error}</p>
      )}

      {!loading && !error && forecast.length > 0 && (
        <>
          <div className="probability-metrics">
            <article>
              <span>Scenarios evaluated</span>
              <strong>{forecast.length}</strong>
            </article>

            <article>
              <span>Combined weighted risk</span>
              <strong>{totalWeightedRisk.toFixed(2)}</strong>
            </article>

            <article>
              <span>Highest-priority scenario</span>
              <strong>{highestRisk?.name || "—"}</strong>
            </article>
          </div>

          <div className="probability-chart-section">
            <div className="forecast-subheading">
              <div>
                <h3>Probability-weighted risk ranking</h3>
                <p>Expected impact score = probability × simulated impact</p>
              </div>
              <BarChart3 size={19} />
            </div>

            <div className="probability-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={forecast.slice(0, 8)}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 15, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                  />
                  <XAxis type="number" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={145}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="weightedRisk"
                    name="Weighted risk"
                    fill="#d97706"
                    radius={[0, 5, 5, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="forecast-subheading">
            <div>
              <h3>Scenario probability controls</h3>
              <p>
                Adjust the assumed probability for each component.
                The ranking updates automatically.
              </p>
            </div>
            <ShieldAlert size={19} />
          </div>

          <div className="probability-table-wrap">
            <table className="probability-table">
              <thead>
                <tr>
                  <th>Infrastructure component</th>
                  <th>Impact score</th>
                  <th>Assumed probability</th>
                  <th>Weighted risk</th>
                </tr>
              </thead>

              <tbody>
                {forecast.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      <small>
                        {item.affectedCount} downstream services affected
                      </small>
                    </td>

                    <td>{item.riskScore}</td>

                    <td>
                      <div className="probability-control">
                        <input
                          type="range"
                          min="1"
                          max="50"
                          step="1"
                          value={item.probability}
                          onChange={event =>
                            updateProbability(item.id, event.target.value)
                          }
                        />
                        <strong>{item.probability}%</strong>
                      </div>
                    </td>

                    <td>
                      <strong>{item.weightedRisk.toFixed(2)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="forecast-method">
            <TrendingUp size={17} />
            <div>
              <strong>Forecast methodology</strong>
              <p>
                Each scenario's downstream impact is obtained from the
                existing dependency simulation. Its weighted risk is
                calculated as (assumed probability ÷ 100) × impact score.
                Scenario probabilities are independent inputs and are
                not required to add up to 100%.
              </p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
