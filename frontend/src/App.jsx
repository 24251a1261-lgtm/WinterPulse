import { API_BASE_URL } from "./config";

import "./App.css";

import RecoveryImpact from "./RecoveryImpact";
import CascadeTimeline from "./CascadeTimeline";
import ScenarioIntelligence from "./ScenarioIntelligence";
import ResilienceScore from "./ResilienceScore";
import InvestmentPrioritizer from "./InvestmentPrioritizer";
import ProbabilityForecast from "./ProbabilityForecast";
import ScenarioComparison from "./ScenarioComparison";
import MultiFailureSimulator from "./MultiFailureSimulator";
import ResourceAllocationPlanner from "./ResourceAllocationPlanner";
import MultiIncidentTriage from "./MultiIncidentTriage";
import StaggeredFailureForecast from "./StaggeredFailureForecast";
import RecoveryComparison from "./RecoveryComparison";
import IncidentIntelligence from "./IncidentIntelligence";
import IncidentCommandCenter from "./IncidentCommandCenter";
import ResponseDecisionSupport from "./ResponseDecisionSupport";
import UnifiedOperationsDashboard from "./UnifiedOperationsDashboard";
import ExecutiveDecisionBriefing from "./ExecutiveDecisionBriefing";
import OperationalWorkflow from "./OperationalWorkflow";
import useIncidents from "./useIncidents";
import Reports from "./Reports";
import {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Command,
  Download,
  FileText,
  GitBranch,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Network,
  Play,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  ThermometerSnowflake,
  Zap,
  Clock3,
  Radio,
  Settings,
  XCircle,
  Siren
} from "lucide-react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

const API = API_BASE_URL;

const STATUS_COLORS = {
  failed: "#ef6976",
  affected: "#e8ad55",
  protected: "#4bc99b",
  recovered: "#55d9b0",
  operational: "#39718a"
};

const navItems = [
  {
    id: "overview",
    label: "Overview",
    group: "WORKSPACE",
    icon: LayoutDashboard
  },
  {
    id: "monitor",
    label: "Live Monitor",
    group: "WORKSPACE",
    icon: Activity
  },
  {
    id: "infrastructure",
    label: "Infrastructure",
    group: "WORKSPACE",
    icon: Network
  },
  {
    id: "simulations",
    label: "Failure Simulations",
    group: "OPERATIONS",
    icon: Zap
  },
  {
    id: "recovery",
    label: "Recovery Planning",
    group: "OPERATIONS",
    icon: ShieldCheck
  },
  {
    id: "command",
    label: "Incident Command",
    group: "OPERATIONS",
    icon: Siren
  },
  {
    id: "analytics",
    label: "Risk Analytics",
    group: "INSIGHTS",
    icon: BarChart3
  },
  {
    id: "reports",
    label: "Reports",
    group: "INSIGHTS",
    icon: FileText
  },
  {
    id: "settings",
    label: "Settings",
    group: "SYSTEM",
    icon: Settings
  }
];

function GraphLegend() {
  return (
    <div className="graph-legend">
      <span>
        <i style={{ background: STATUS_COLORS.failed }} />
        Failed
      </span>
      <span>
        <i style={{ background: STATUS_COLORS.affected }} />
        Affected
      </span>
      <span>
        <i style={{ background: STATUS_COLORS.protected }} />
        Protected
      </span>
      <span>
        <i style={{ background: STATUS_COLORS.recovered }} />
        Recovered
      </span>
      <span>
        <i style={{ background: STATUS_COLORS.operational }} />
        Operational
      </span>
    </div>
  );
}

function App() {
  const [page, setPage] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [infrastructure, setInfrastructure] = useState({
    nodes: [],
    edges: [],
    recovery_options: {}
  });

  const [failedId, setFailedId] = useState("grid");
  const [analysis, setAnalysis] = useState(null);
  const [recovery, setRecovery] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const [selectedActions, setSelectedActions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [simulationLoading, setSimulationLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastScenario, setLastScenario] = useState("");
  const {
  incidents,
  incidentsLoading,
  incidentsError,
  refreshIncidents
} = useIncidents();

  const loadInfrastructure = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/infrastructure`);

      if (!response.ok) {
        throw new Error("Could not load infrastructure.");
      }

      const data = await response.json();
      setInfrastructure(data);
    } catch (err) {
      setError(
        `${err.message} Check that the FastAPI server is running.`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const runAnalysis = useCallback(async (id) => {
    try {
      setAnalysisLoading(true);
      setError("");
      setSimulation(null);

      const [analysisResponse, recoveryResponse] =
        await Promise.all([
          fetch(`${API}/analyze/${encodeURIComponent(id)}`),
          fetch(`${API}/recover/${encodeURIComponent(id)}`)
        ]);

      if (!analysisResponse.ok) {
        const body = await analysisResponse.json();
        throw new Error(
          body.detail || "Failure analysis failed."
        );
      }

      if (!recoveryResponse.ok) {
        const body = await recoveryResponse.json();
        throw new Error(
          body.detail || "Recovery planning failed."
        );
      }

      const [analysisData, recoveryData] = await Promise.all([
        analysisResponse.json(),
        recoveryResponse.json()
      ]);

      setAnalysis(analysisData);
      setRecovery(recoveryData);

      setSelectedActions(
        (recoveryData.recommended_actions || []).map(
          action => action.id
        )
      );
    } catch (err) {
      setError(err.message);
      setAnalysis(null);
      setRecovery(null);
      setSimulation(null);
    } finally {
      setAnalysisLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInfrastructure();
  }, [loadInfrastructure]);

  useEffect(() => {
    if (infrastructure.nodes.length) {
      runAnalysis(failedId);
    }
  }, [
    failedId,
    infrastructure.nodes.length,
    runAnalysis
  ]);

  const runSimulation = async () => {
    if (!selectedActions.length) {
      setError("Select at least one recovery action first.");
      return;
    }

    try {
      setSimulationLoading(true);
      setError("");

      const response = await fetch(
        `${API}/simulate/${encodeURIComponent(failedId)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            action_ids: selectedActions
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Simulation could not be completed."
        );
      }

      setSimulation(data);

      setLastScenario(
        `${analysis?.failed_component || failedId} · ${new Date().toLocaleTimeString()}`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSimulationLoading(false);
    }
  };

  const goTo = id => {
    setPage(id);
    setSidebarOpen(false);
    setError("");
  };

  const toggleAction = id => {
    setSelectedActions(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );

    setSimulation(null);
  };

  const nodeStatus = useMemo(() => {
    const map = {};

    if (analysis) {
      map[analysis.failed_id] = "failed";

      (analysis.affected_services || []).forEach(item => {
        map[item.id] = "affected";
      });

      (analysis.protected_services || []).forEach(item => {
        map[item.id] = "protected";
      });
    }

    if (simulation) {
      (
        simulation.remaining_affected_services || []
      ).forEach(item => {
        map[item.id] = "affected";
      });

      (simulation.recovered_services || []).forEach(item => {
        map[item.id] = "recovered";
      });
    }

    if (analysis?.failed_id) {
      map[analysis.failed_id] = "failed";
    }

    return map;
  }, [analysis, simulation]);

  const graphNodes = useMemo(() => {
    const nodes = infrastructure.nodes || [];

    const positions = [
      [330, 30],
      [100, 150],
      [560, 150],
      [80, 310],
      [310, 260],
      [570, 310],
      [100, 470],
      [310, 450],
      [570, 470],
      [100, 630],
      [330, 620],
      [570, 630]
    ];

    return nodes.map((node, index) => {
      const status = nodeStatus[node.id] || "operational";

      const colors = {
        failed: {
          border: "#ef6976",
          background: "#40242e"
        },
        affected: {
          border: "#e8ad55",
          background: "#3b3020"
        },
        protected: {
          border: "#4bc99b",
          background: "#18392f"
        },
        recovered: {
          border: "#55d9b0",
          background: "#124b3b"
        },
        operational: {
          border: "#39718a",
          background: "#153247"
        }
      };

      const color = colors[status];

      return {
        id: node.id,
        position: {
          x: positions[index % positions.length][0],
          y: positions[index % positions.length][1]
        },
        data: {
          label: (
            <div className="flow-node">
              <b>{node.name}</b>
              <small>
                {status} · Criticality {node.criticality}
              </small>
            </div>
          )
        },
        style: {
          width: 175,
          padding: "13px",
          color: "#eaf2f8",
          background: color.background,
          border: `1px solid ${color.border}`,
          borderRadius: 10
        }
      };
    });
  }, [infrastructure.nodes, nodeStatus]);

  const graphEdges = useMemo(
    () =>
      (infrastructure.edges || []).map((edge, index) => ({
        id: `edge-${index}`,
        source: edge.from,
        target: edge.to,
        animated: true,
        style: {
          stroke: "#4c91aa",
          strokeWidth: 1.5
        }
      })),
    [infrastructure.edges]
  );

  const riskHistory = [
    {
      time: "Baseline",
      risk: analysis?.total_risk_score || 0
    },
    {
      time: "Scenario",
      risk: analysis?.total_risk_score || 0
    },
    {
      time: "Recovery",
      risk:
        simulation?.risk_after ??
        recovery?.risk_after ??
        0
    }
  ];

  const Metric = ({
    title,
    value,
    note,
    icon: Icon,
    tone = ""
  }) => (
    <article className="metric-card">
      <div className="metric-heading">
        {title}
        <span className={`metric-symbol ${tone}`}>
          <Icon size={16} />
        </span>
      </div>

      <strong className="metric-value">{value}</strong>
      <span className="metric-note">{note}</span>
    </article>
  );

  const PageIntro = ({ eyebrow, title, desc }) => (
    <section className="page-intro">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <p>{desc}</p>
    </section>
  );

  const ErrorBanner = () =>
    error ? (
      <div className="error-banner">
        <AlertTriangle size={17} />
        <span>{error}</span>

        <button
          onClick={() => setError("")}
          style={{
            marginLeft: "auto",
            background: "none",
            border: 0,
            color: "inherit"
          }}
          aria-label="Dismiss error"
        >
          <XCircle size={16} />
        </button>
      </div>
    ) : null;

  // --------------------------------------------------
  // OVERVIEW
  // --------------------------------------------------
const renderOverview = () => (
  <>
    <section className="welcome-row">
      <div>
        <div className="eyebrow">
          WINTER OPERATIONS / COMMAND CENTRE
        </div>

        <h1>Infrastructure Overview</h1>

        <p>
          Monitor critical winter infrastructure, identify
          cascading risks and plan recovery.
        </p>
      </div>

      <div className="weather-chip">
        <Snowflake size={25} />
        <div>
          <b>WINTER STORM SCENARIO</b>
          <small>72-hour planning horizon · Simulated</small>
        </div>
      </div>
    </section>

    {/* UNIFIED OPERATIONS DASHBOARD */}
    <UnifiedOperationsDashboard
  infrastructure={infrastructure}
  analysis={analysis}
  recovery={recovery}
  incidents={incidents}
/>
    <ExecutiveDecisionBriefing
  infrastructure={infrastructure}
  analysis={analysis}
  recovery={recovery}
  simulation={simulation}
/>
    <div className="metric-grid">
      <Metric
        title="INFRASTRUCTURE NODES"
        value={infrastructure.nodes.length}
        note="Tracked components"
        icon={Network}
      />

      <Metric
        title="AFFECTED SERVICES"
        value={analysis?.affected_count ?? "—"}
        note="Under selected failure"
        icon={AlertTriangle}
        tone="amber"
      />

      <Metric
        title="TOTAL RISK SCORE"
        value={analysis?.total_risk_score ?? "—"}
        note={`Risk level: ${analysis?.risk_level || "Awaiting analysis"}`}
        icon={Activity}
        tone="red"
      />

      <Metric
        title="PROTECTED SERVICES"
        value={analysis?.protected_services?.length ?? "—"}
        note="Redundancy still operational"
        icon={ShieldCheck}
        tone="green"
      />
    </div>

    <div className="content-grid overview-grid">
      <article className="surface">
        <div className="section-head">
          <div>
            <div className="eyebrow">SCENARIO CONTROL</div>
            <h2>Failure analysis</h2>
            <p>
              Choose an infrastructure component to simulate its failure.
            </p>
          </div>

          <span className="round-icon">
            <Zap size={19} />
          </span>
        </div>

        <label className="field-label">FAILED COMPONENT</label>

        <div className="quick-controls">
          <select
            value={failedId}
            onChange={e => setFailedId(e.target.value)}
          >
            {infrastructure.nodes.map(node => (
              <option key={node.id} value={node.id}>
                {node.name}
              </option>
            ))}
          </select>

          <button
            className="primary-button"
            onClick={() => runAnalysis(failedId)}
            disabled={analysisLoading}
          >
            <RefreshCw
              size={15}
              className={analysisLoading ? "spin" : ""}
            />
            Analyse
          </button>
        </div>

        <div className="quick-foot">
          <span>
            <CheckCircle2 size={13} />
            API-connected analysis
          </span>
          <span>Planning horizon: 72 hours</span>
        </div>
      </article>

      <article className="surface incident-card">
        <div className="section-head">
          <div>
            <div className="eyebrow">CURRENT SCENARIO</div>
            <h2>Regional power disruption</h2>
          </div>

          <span className="status-pill warning">
            {analysis?.risk_level || "PENDING"}
          </span>
        </div>

        <p>
          A severe winter storm causes prolonged electricity disruption.
          The model evaluates which dependent services lose all required providers.
        </p>

        <button
          className="text-button"
          onClick={() => goTo("simulations")}
        >
          Explore failure simulation
          <ChevronRight size={14} />
        </button>
      </article>
    </div>

    <div className="content-grid">
      <article className="surface">
        <div className="section-head">
          <div>
            <div className="eyebrow">DEPENDENCY NETWORK</div>
            <h2>Infrastructure status</h2>
            <p>
              Current simulated impact across connected services.
            </p>
          </div>

          <span className="round-icon">
            <GitBranch size={19} />
          </span>
        </div>

        <GraphLegend />

        <div className="large-graph" style={{ height: 390 }}>
          <ReactFlow
            nodes={graphNodes}
            edges={graphEdges}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            nodesDraggable={false}
          >
            <Background color="#29465a" gap={22} />
            <Controls />
          </ReactFlow>
        </div>
      </article>

      <article className="surface status-card">
        <div className="section-head">
          <div>
            <div className="eyebrow">IMPACT SNAPSHOT</div>
            <h2>Service health</h2>
            <p>Analysis of the selected failure.</p>
          </div>

          <span className="round-icon">
            <HeartPulse size={19} />
          </span>
        </div>

        <div className="health-row">
          <span>
            <i className="state-dot failed" />
            Failed component
          </span>
          <b>{analysis?.failed_component || "—"}</b>
        </div>

        <div className="health-row">
          <span>
            <i className="state-dot affected" />
            Affected services
          </span>
          <b>
            {simulation?.affected_count_after ??
              analysis?.affected_count ??
              "—"}
          </b>
        </div>

        <div className="health-row">
          <span>
            <i className="state-dot protected" />
            Protected services
          </span>
          <b>{analysis?.protected_services?.length ?? "—"}</b>
        </div>

        <div className="health-row">
          <span>
            <i className="state-dot recovered" />
            Recovered services
          </span>
          <b>{simulation?.recovered_services?.length ?? 0}</b>
        </div>

        <div className="health-row">
          <span>
            <i className="state-dot" />
            Risk classification
          </span>
          <b>
            {simulation?.risk_level_after ??
              analysis?.risk_level ??
              "—"}
          </b>
        </div>

        <div className="last-run">
          <span>LAST SIMULATION</span>
          <b>{lastScenario || "No simulation executed yet"}</b>
        </div>

        <button
          className="secondary-button full-button"
          onClick={() => goTo("recovery")}
        >
          Open recovery planning
          <ChevronRight size={14} />
        </button>
      </article>

      <CascadeTimeline analysis={analysis} />
    </div>
    <OperationalWorkflow
  analysis={analysis}
  recovery={recovery}
  simulation={simulation}
  incidents={incidents}
/>
    <ErrorBanner />
  </>
);

  // --------------------------------------------------
  // LIVE MONITOR
  // --------------------------------------------------

  const renderMonitor = () => (
    <>
      <PageIntro
        eyebrow="WORKSPACE / SYSTEM MONITORING"
        title="Live Monitor"
        desc="Monitor the current simulated infrastructure state and inspect service-level impact."
      />

      <div className="metric-grid">
        <Metric
          title="TOTAL COMPONENTS"
          value={infrastructure.nodes.length}
          note="Components in dependency model"
          icon={Network}
        />

        <Metric
          title="FAILED COMPONENT"
          value={analysis?.failed_component || "—"}
          note="Selected initiating failure"
          icon={AlertTriangle}
          tone="red"
        />

        <Metric
          title="AFFECTED SERVICES"
          value={analysis?.affected_count ?? "—"}
          note="Predicted downstream impact"
          icon={Activity}
          tone="amber"
        />

        <Metric
          title="RECOVERED SERVICES"
          value={simulation?.recovered_services?.length ?? 0}
          note="Latest recovery simulation"
          icon={ShieldCheck}
          tone="green"
        />
      </div>

      <article className="surface">
        <div className="section-head">
          <div>
            <div className="eyebrow">MONITORING / DEPENDENCY STATUS</div>
            <h2>Infrastructure dependency monitor</h2>
            <p>
              Status is calculated from the selected simulated failure
              and the latest recovery run.
            </p>
          </div>

          <span className="round-icon">
            <Activity size={19} />
          </span>
        </div>

        <GraphLegend />

        <div className="large-graph" style={{ height: 480 }}>
          <ReactFlow
            nodes={graphNodes}
            edges={graphEdges}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            nodesDraggable={false}
          >
            <Background color="#29465a" gap={22} />
            <Controls />
            <MiniMap
              nodeColor={node => {
                const status =
                  nodeStatus[node.id] || "operational";
                return STATUS_COLORS[status];
              }}
            />
          </ReactFlow>
        </div>
      </article>

      <article className="surface" style={{ marginTop: 20 }}>
        <div className="section-head">
          <div>
            <div className="eyebrow">COMPONENT INVENTORY</div>
            <h2>Current service status</h2>
            <p>Component status under the current scenario.</p>
          </div>
        </div>

        <div className="service-list">
          {infrastructure.nodes.map(node => {
            const status =
              nodeStatus[node.id] || "operational";

            return (
              <div className="service-row" key={node.id}>
                <i
                  className="service-indicator"
                  style={{
                    background: STATUS_COLORS[status]
                  }}
                />

                <div className="service-name">
                  <b>{node.name}</b>
                  <small>
                    {node.id} · {status}
                  </small>
                </div>

                <strong>{node.criticality}/10</strong>
              </div>
            );
          })}
        </div>
      </article>

      <ErrorBanner />
    </>
  );

  // --------------------------------------------------
  // INFRASTRUCTURE
  // --------------------------------------------------

  const renderInfrastructure = () => (
    <>
      <PageIntro
        eyebrow="NETWORK / DEPENDENCY MAPPING"
        title="Infrastructure Network"
        desc="Explore the dependency relationships that drive cascading service disruptions."
      />

      <article className="surface network-surface">
        <div className="section-head">
          <div>
            <div className="eyebrow">
              INTERACTIVE DEPENDENCY GRAPH
            </div>
            <h2>Winter infrastructure topology</h2>
            <p>An edge from A to B means B depends on A.</p>
          </div>

          <span className="round-icon">
            <Network size={19} />
          </span>
        </div>

        <GraphLegend />

        <div className="large-graph">
          <ReactFlow
            nodes={graphNodes}
            edges={graphEdges}
            fitView
            fitViewOptions={{ padding: 0.15 }}
            nodesDraggable
          >
            <Background color="#29465a" gap={22} />
            <Controls />

            <MiniMap
              nodeColor={node => {
                const status =
                  nodeStatus[node.id] || "operational";

                return STATUS_COLORS[status];
              }}
            />
          </ReactFlow>
        </div>

        <div className="disclaimer">
          <Network size={17} />
          <p>
            Dependency relationships are loaded from the infrastructure JSON model.
            The network represents a simulated planning environment,
            not live infrastructure telemetry.
          </p>
        </div>
      </article>

      <ErrorBanner />
    </>
  );

  // --------------------------------------------------
  // FAILURE SIMULATIONS
  // --------------------------------------------------

  const renderSimulations = () => (
    <>
      <PageIntro
        eyebrow="OPERATIONS / WHAT-IF ANALYSIS"
        title="Failure Simulations"
        desc="Select a component failure and inspect the cascading impact across the dependency network."
      />

      <article className="surface simulator-surface">
        <div className="section-head">
          <div>
            <div className="eyebrow">SCENARIO CONFIGURATION</div>
            <h2>Initiate a failure scenario</h2>
            <p>
              The selected component is treated as unavailable at
              the start of the scenario.
            </p>
          </div>

          <span className="round-icon">
            <Zap size={19} />
          </span>
        </div>

        <label className="field-label">
          SELECT INFRASTRUCTURE COMPONENT
        </label>

        <div className="simulator-form">
          <div>
            <select
              value={failedId}
              onChange={e => setFailedId(e.target.value)}
            >
              {infrastructure.nodes.map(node => (
                <option key={node.id} value={node.id}>
                  {node.name}
                </option>
              ))}
            </select>
          </div>

          <button
            className="primary-button"
            onClick={() => runAnalysis(failedId)}
            disabled={analysisLoading}
          >
            <Play size={15} />
            {analysisLoading
              ? "Analysing..."
              : "Run failure analysis"}
          </button>
        </div>
      </article>

      {analysis && (
        <>
          <div className="metric-grid">
            <Metric
              title="TOTAL RISK SCORE"
              value={analysis.total_risk_score}
              note={analysis.risk_level}
              icon={AlertTriangle}
              tone="red"
            />

            <Metric
              title="AFFECTED SERVICES"
              value={analysis.affected_count}
              note="Within 72-hour horizon"
              icon={Activity}
              tone="amber"
            />

            <Metric
              title="PROTECTED SERVICES"
              value={analysis.protected_services.length}
              note="Redundancy preserved"
              icon={ShieldCheck}
              tone="green"
            />

            <Metric
              title="PLANNING HORIZON"
              value={`${analysis.horizon_hours}h`}
              note="Simulation window"
              icon={Clock3}
            />
          </div>

          <div className="content-grid">
            <article className="surface">
              <div className="section-head">
                <div>
                  <div className="eyebrow">CASCADE RESULTS</div>
                  <h2>Affected services</h2>
                  <p>
                    Services predicted to be disrupted after the initiating failure.
                  </p>
                </div>
              </div>

              <div className="service-list">
                {analysis.affected_services.map(item => (
                  <div className="service-row" key={item.id}>
                    <i className="service-indicator" />

                    <div className="service-name">
                      <b>{item.service}</b>
                      <small>
                        Fails after {item.fails_at_hours} hours · {item.type}
                      </small>
                    </div>

                    <strong>{item.criticality}/10</strong>
                  </div>
                ))}

                {!analysis.affected_services.length && (
                  <div className="empty-state">
                    <ShieldCheck size={27} />
                    <h3>No cascading failures</h3>
                    <p>
                      The selected component failure did not disrupt dependent
                      services in the planning window.
                    </p>
                  </div>
                )}
              </div>
            </article>

            <article className="surface">
              <div className="section-head">
                <div>
                  <div className="eyebrow">REDUNDANCY CHECK</div>
                  <h2>Protected services</h2>
                  <p>
                    Services that remain operational despite losing a provider.
                  </p>
                </div>
              </div>

              <div className="service-list">
                {analysis.protected_services.map(item => (
                  <div className="service-row" key={item.id}>
                    <i
                      className="service-indicator"
                      style={{ background: "#4bc99b" }}
                    />

                    <div className="service-name">
                      <b>{item.service}</b>
                      <small>Alternative dependency available</small>
                    </div>

                    <strong style={{ color: "#65d9ae" }}>
                      {item.criticality}/10
                    </strong>
                  </div>
                ))}

                {!analysis.protected_services.length && (
                  <div className="empty-state">
                    <Radio size={27} />
                    <h3>No protected services identified</h3>
                    <p>
                      No dependent service currently has a failed provider
                      while remaining operational.
                    </p>
                  </div>
                )}
              </div>
            </article>
          </div>
        </>
      )}

      <ErrorBanner />

      <MultiFailureSimulator
        infrastructure={infrastructure}
      />

      <StaggeredFailureForecast
        infrastructure={infrastructure}
      />

      <ScenarioComparison
        infrastructure={infrastructure}
      />

      <MultiIncidentTriage
        infrastructure={infrastructure}
      />
    </>
  );

  // --------------------------------------------------
  // RECOVERY PLANNING
  // --------------------------------------------------

  const renderRecovery = () => (
    <>
      <PageIntro
        eyebrow="OPERATIONS / RESILIENCE"
        title="Recovery Planning"
        desc="Choose recovery interventions and simulate their impact on cascading infrastructure risk."
      />

      <RecoveryComparison recoveryResult={simulation} />

      {analysis && recovery && (
        <>
          <div className="metric-grid">
            <Metric
              title="INITIAL RISK"
              value={analysis.total_risk_score}
              note={analysis.risk_level}
              icon={AlertTriangle}
              tone="red"
            />

            <Metric
              title="PLANNER ACTIONS"
              value={recovery.recommended_actions.length}
              note="Suggested by recovery engine"
              icon={ShieldCheck}
              tone="green"
            />

            <Metric
              title="PLANNER RISK AFTER"
              value={recovery.risk_after}
              note="Estimated plan outcome"
              icon={Activity}
              tone="amber"
            />

            <Metric
              title="PLANNER REDUCTION"
              value={`${recovery.risk_reduction_percent}%`}
              note="Estimated risk reduction"
              icon={BarChart3}
            />
          </div>

          <article className="surface simulator-surface">
            <div className="section-head">
              <div>
                <div className="eyebrow">
                  INTERACTIVE RECOVERY SIMULATOR
                </div>
                <h2>Select interventions</h2>
                <p>
                  Select one or more actions and calculate the resulting infrastructure risk.
                </p>
              </div>

              <span className="round-icon">
                <ShieldCheck size={19} />
              </span>
            </div>

            <div className="recovery-actions">
              {recovery.recommended_actions.map(
                (action, index) => (
                  <label
                    className="recovery-action"
                    key={action.id}
                    style={{ cursor: "pointer" }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedActions.includes(action.id)}
                      onChange={() => toggleAction(action.id)}
                      style={{
                        accentColor: "#42c3dd",
                        width: 17,
                        height: 17
                      }}
                    />

                    <span className="action-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="action-main">
                      <h3>{action.action}</h3>
                      <p>{action.reason}</p>

                      <small>
                        Recommended service coverage:{" "}
                        {action.services_recovered?.join(", ") ||
                          "See simulation results"}
                      </small>
                    </span>

                    <span className="action-values">
                      <b>{action.estimated_minutes} min</b>
                      <span>
                        {action.estimated_cost_units} cost units
                      </span>
                    </span>
                  </label>
                )
              )}

              {!recovery.recommended_actions.length && (
                <div className="empty-state">
                  <CheckCircle2 size={28} />
                  <h3>No recovery actions required</h3>
                  <p>
                    The current scenario has no affected services that match
                    available recovery options.
                  </p>
                </div>
              )}
            </div>

            <div className="quick-foot">
              <span>
                {selectedActions.length} recovery action(s) selected
              </span>
              <span>Estimates are simulated planning units</span>
            </div>

            <button
              className="primary-button"
              style={{ marginTop: 18 }}
              onClick={runSimulation}
              disabled={
                !selectedActions.length || simulationLoading
              }
            >
              <Play size={15} />

              {simulationLoading
                ? "Running simulation..."
                : "Run recovery simulation"}
            </button>
          </article>

          <RecoveryImpact
            failedId={failedId}
            selectedActions={selectedActions}
            recoveryActions={recovery.recommended_actions}
          />

          {simulation && (
            <>
              <div className="content-grid simulation-results">
                <article className="surface">
                  <div className="section-head">
                    <div>
                      <div className="eyebrow">
                        SIMULATION OUTCOME
                      </div>
                      <h2>Risk before and after</h2>
                      <p>
                        Recalculated using the infrastructure dependency model.
                      </p>
                    </div>

                    <span className="status-pill success">
                      {simulation.risk_reduction_percent}% REDUCTION
                    </span>
                  </div>

                  <div className="big-risk">
                    <strong>{simulation.risk_before}</strong>
                    <span>Before recovery</span>
                    <ChevronRight size={18} />

                    <strong style={{ color: "#62d6aa" }}>
                      {simulation.risk_after}
                    </strong>

                    <span>After recovery</span>
                  </div>

                  <div className="summary-stat">
                    <span>Risk reduction</span>
                    <b>{simulation.risk_reduction} points</b>
                  </div>

                  <div className="summary-stat">
                    <span>Risk classification</span>
                    <b>
                      {simulation.risk_level_before} →{" "}
                      {simulation.risk_level_after}
                    </b>
                  </div>

                  <div className="summary-stat">
                    <span>Affected services</span>
                    <b>
                      {simulation.affected_count_before} →{" "}
                      {simulation.affected_count_after}
                    </b>
                  </div>

                  <div className="summary-stat">
                    <span>Recovery status</span>
                    <b>
                      {simulation.recovery_complete
                        ? "All affected services recovered"
                        : "Partial recovery"}
                    </b>
                  </div>
                </article>

                <article className="surface">
                  <div className="section-head">
                    <div>
                      <div className="eyebrow">
                        RECOVERED SERVICES
                      </div>
                      <h2>Restored components</h2>
                      <p>
                        Services no longer affected after applying selected interventions.
                      </p>
                    </div>
                  </div>

                  <div className="service-list">
                    {simulation.recovered_services.map(item => (
                      <div className="service-row" key={item.id}>
                        <i
                          className="service-indicator"
                          style={{
                            background: STATUS_COLORS.recovered
                          }}
                        />

                        <div className="service-name">
                          <b>{item.service}</b>
                          <small>Recovered in simulation</small>
                        </div>

                        <strong
                          style={{
                            color: STATUS_COLORS.recovered
                          }}
                        >
                          {item.criticality}/10
                        </strong>
                      </div>
                    ))}

                    {!simulation.recovered_services.length && (
                      <div className="empty-state">
                        <AlertTriangle size={25} />
                        <h3>No services restored</h3>
                        <p>
                          These selected actions did not change the current cascading impact.
                        </p>
                      </div>
                    )}
                  </div>
                </article>
              </div>

              <article className="surface">
                <div className="section-head">
                  <div>
                    <div className="eyebrow">
                      POST-RECOVERY STATUS
                    </div>
                    <h2>Remaining affected services</h2>
                    <p>Services that still require intervention.</p>
                  </div>
                </div>

                <div className="service-list">
                  {simulation.remaining_affected_services.map(
                    item => (
                      <div className="service-row" key={item.id}>
                        <i className="service-indicator" />

                        <div className="service-name">
                          <b>{item.service}</b>
                          <small>
                            Still affected · Failure at{" "}
                            {item.fails_at_hours} hours
                          </small>
                        </div>

                        <strong>{item.criticality}/10</strong>
                      </div>
                    )
                  )}

                  {!simulation.remaining_affected_services.length && (
                    <div className="empty-state">
                      <CheckCircle2 size={28} />
                      <h3>Recovery complete</h3>
                      <p>
                        All affected services in this model have been restored.
                      </p>
                    </div>
                  )}
                </div>
              </article>

              <div className="disclaimer">
                <AlertTriangle size={17} />
                <p>{simulation.simulation_note}</p>
              </div>
            </>
          )}
        </>
      )}

      <ResourceAllocationPlanner
        infrastructure={infrastructure}
        analysis={analysis}
      />

      <ErrorBanner />
    </>
  );

  // --------------------------------------------------
  // INCIDENT COMMAND
  // --------------------------------------------------

  
const renderCommand = () => (
  <>
    <PageIntro
      eyebrow="OPERATIONS / INCIDENT MANAGEMENT"
      title="Incident Command"
      desc="Register, track and coordinate infrastructure incidents, investigate cascading impacts and plan recovery responses."
    />

    <IncidentCommandCenter
  infrastructure={infrastructure}
  analysis={analysis}
  recovery={recovery}
  incidents={incidents}
  incidentsLoading={incidentsLoading}
  incidentsError={incidentsError}
  refreshIncidents={refreshIncidents}
/>
    <IncidentIntelligence
      infrastructure={infrastructure}
      analysis={analysis}
    />

    <ResponseDecisionSupport
      recovery={recovery}
      analysis={analysis}
    />

    <ErrorBanner />
  </>
);


  // --------------------------------------------------
  // ANALYTICS
  // --------------------------------------------------

  const renderAnalytics = () => (
    <>
      <PageIntro
        eyebrow="INSIGHTS / RISK INTELLIGENCE"
        title="Risk Analytics"
        desc="Understand the current scenario's risk exposure and the simulated impact of recovery."
      />

      <div className="metric-grid">
        <Metric
          title="CURRENT RISK"
          value={analysis?.total_risk_score ?? "—"}
          note={analysis?.risk_level || "Awaiting analysis"}
          icon={Activity}
          tone="red"
        />

        <Metric
          title="AFFECTED COMPONENTS"
          value={analysis?.affected_count ?? "—"}
          note="Current failure scenario"
          icon={AlertTriangle}
          tone="amber"
        />

        <Metric
          title="RECOVERED CRITICALITY"
          value={simulation?.recovered_criticality ?? 0}
          note="Latest recovery simulation"
          icon={ShieldCheck}
          tone="green"
        />

        <Metric
          title="RISK REDUCTION"
          value={`${simulation?.risk_reduction_percent ?? 0}%`}
          note="Latest recovery simulation"
          icon={BarChart3}
        />
      </div>

      <article className="surface chart-card">
        <div className="section-head">
          <div>
            <div className="eyebrow">SCENARIO COMPARISON</div>
            <h2>Risk score progression</h2>
            <p>
              Baseline, initial failure and latest recovery simulation.
            </p>
          </div>
        </div>

        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={riskHistory}>
              <defs>
                <linearGradient
                  id="riskFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#e7a64f"
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="100%"
                    stopColor="#e7a64f"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#294156"
                strokeDasharray="3 3"
              />

              <XAxis
                dataKey="time"
                stroke="#8199ac"
                fontSize={10}
              />

              <YAxis
                stroke="#8199ac"
                fontSize={10}
              />

              <Tooltip
                contentStyle={{
                  background: "#102538",
                  border: "1px solid #31516a",
                  borderRadius: 8,
                  color: "#eaf2f8"
                }}
              />

              <Area
                type="monotone"
                dataKey="risk"
                stroke="#e7a64f"
                fill="url(#riskFill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="disclaimer">
          <Activity size={17} />
          <p>
            The chart uses the current failure analysis and the latest recovery simulation.
            It is a scenario comparison, not a time-series measurement from live infrastructure.
          </p>
        </div>
      </article>

      <ScenarioIntelligence
        infrastructure={infrastructure}
      />
      <IncidentIntelligence
      infrastructure={infrastructure}
      analysis={analysis}
    />

      <ResilienceScore
        infrastructure={infrastructure}
      />

      <InvestmentPrioritizer
        infrastructure={infrastructure}
      />

      <ProbabilityForecast
        infrastructure={infrastructure}
      />
    </>
  );

  // --------------------------------------------------
  // REPORTS
  // --------------------------------------------------

  const renderReports = () => (
  <>
    <PageIntro
      eyebrow="INSIGHTS / DOCUMENTATION"
      title="Scenario Reports"
      desc="Generate professional operational reports, export scenario data and review persistent incident history."
    />

    <Reports
      infrastructure={infrastructure}
      analysis={analysis}
      recovery={recovery}
      simulation={simulation}
      incidents={incidents}
      incidentsLoading={incidentsLoading}
      incidentsError={incidentsError}
    />
  </>
);

  // --------------------------------------------------
  // APPLICATION LAYOUT
  // --------------------------------------------------
  // --------------------------------------------------
// APPLICATION LAYOUT
// --------------------------------------------------

const pageContent = {
  overview: renderOverview(),
  monitor: renderMonitor(),
  infrastructure: renderInfrastructure(),
  simulations: renderSimulations(),
  recovery: renderRecovery(),
  command: renderCommand(),
  analytics: renderAnalytics(),
  reports: renderReports(),
  settings: (
    <PageIntro
      eyebrow="SYSTEM / CONFIGURATION"
      title="Settings"
      desc="WinterPulse demonstration environment and configuration."
    />
  )
}[page] || renderOverview();

  return (
    <div className="app-shell">
      <aside
        className={`sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="sidebar-brand">
          <span className="brand-mark">
            <Snowflake size={24} />
          </span>

          <div>
            <b>WinterPulse</b>
            <small>RESILIENCE PLATFORM</small>
          </div>
        </div>

        <div className="workspace-switch">
          <span className="workspace-avatar">WP</span>

          <div>
            <b>Winter Operations</b>
            <small>Demo workspace</small>
          </div>

          <Command size={15} />
        </div>

        {[
          "WORKSPACE",
          "OPERATIONS",
          "INSIGHTS",
          "SYSTEM"
        ].map(group => (
          <div className="nav-group" key={group}>
            <div className="nav-caption">{group}</div>

            {navItems
              .filter(item => item.group === group)
              .map(item => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    className={`nav-link ${
                      page === item.id ? "active" : ""
                    }`}
                    onClick={() => goTo(item.id)}
                  >
                    <Icon size={18} />

                    <span>{item.label}</span>

                    {page === item.id && <i />}
                  </button>
                );
              })}
          </div>
        ))}

        <div className="sidebar-bottom">
          <div className="winter-status">
            <ThermometerSnowflake size={18} />

            <div>
              <b>Winter scenario</b>
              <small>Simulation environment</small>
            </div>

            <span className="health-dot" />
          </div>

          <small className="sidebar-version">
            WINTERPULSE · DEMO BUILD
          </small>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="main-shell">
        <header className="app-header">
          <button
            className="menu-button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
          >
            <Menu size={20} />
          </button>

          <div className="breadcrumbs">
            <span>WinterPulse</span>
            <ChevronRight size={14} />
            <b>{navItems.find(item => item.id === page)?.label || "Overview"}</b>
          </div>

          <div className="header-right">
            <span className="api-indicator">
              <i
                style={{
                  background: loading
                    ? "#e8ad55"
                    : error
                      ? "#ef6976"
                      : "#4bd3a0"
                }}
              />

              API{" "}
              {loading
                ? "CONNECTING"
                : infrastructure.nodes.length
                  ? "CONNECTED"
                  : "OFFLINE"}
            </span>

            <span className="header-divider" />

            <div className="operator-avatar">OP</div>

            <div className="operator-label">
              <b>Operator</b>
              <small>Demo account</small>
            </div>
          </div>
        </header>

        <main className="page-content">
          {loading ? (
            <div className="surface empty-state">
              <RefreshCw className="spin" size={27} />

              <h3>Connecting to WinterPulse API</h3>

              <p>
                Loading infrastructure model and scenario data...
              </p>
            </div>
          ) : infrastructure.nodes.length ? (
            pageContent
          ) : (
            <div className="surface empty-state">
              <AlertTriangle size={28} />

              <h3>Backend connection unavailable</h3>

              <p>
                Start the FastAPI server and refresh the page.
                Expected endpoint: {API}
              </p>

              <button
                className="primary-button"
                onClick={loadInfrastructure}
              >
                Retry connection
              </button>
            </div>
          )}

          <footer className="app-footer">
            <span>
              © 2026 WinterPulse · Winter infrastructure resilience
            </span>

            <span>
              Demonstration environment · Simulated data
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
