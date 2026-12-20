
import { useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  ShieldCheck,
  Zap
} from "lucide-react";
import "./OperationalWorkflow.css";

const stages = [
  {
    id: "analysis",
    title: "Failure analysis",
    description: "Identify the initiating infrastructure failure.",
    icon: AlertTriangle
  },
  {
    id: "incident",
    title: "Incident registration",
    description: "Record the detected failure for operational tracking.",
    icon: ClipboardCheck
  },
  {
    id: "recovery",
    title: "Recovery planning",
    description: "Evaluate actions that can reduce cascading impact.",
    icon: ShieldCheck
  },
  {
    id: "simulation",
    title: "Recovery simulation",
    description: "Evaluate the projected outcome of selected actions.",
    icon: Activity
  },
  {
    id: "outcome",
    title: "Outcome assessment",
    description: "Review remaining impact and recovery completeness.",
    icon: CheckCircle2
  }
];

export default function OperationalWorkflow({
  analysis,
  recovery,
  simulation,
  incidents = []
}) {
  const state = useMemo(() => {
    const hasAnalysis = Boolean(analysis);
    const hasRecovery =
      Boolean(recovery?.recommended_actions?.length);

    const hasSimulation = Boolean(simulation);

    const currentIncident = incidents.find(
      incident =>
        incident.failed_id === analysis?.failed_id &&
        incident.status !== "Resolved"
    );

    const hasIncident = Boolean(currentIncident);

    const hasOutcome =
      hasSimulation &&
      (
        simulation.recovery_complete === true ||
        Array.isArray(simulation.remaining_affected_services)
      );

    return {
      analysis: hasAnalysis,
      incident: hasIncident,
      recovery: hasRecovery,
      simulation: hasSimulation,
      outcome: hasOutcome,
      currentIncident
    };
  }, [analysis, recovery, simulation, incidents]);

  const completed = [
    state.analysis,
    state.incident,
    state.recovery,
    state.simulation,
    state.outcome
  ];

  const completedCount = completed.filter(Boolean).length;
  const progress = Math.round((completedCount / stages.length) * 100);

  const currentStage = completed.findIndex(value => !value);

  return (
    <section className="ow">
      <div className="ow-heading">
        <div>
          <span>OPERATIONAL CONTROL / WORKFLOW</span>
          <h2>Scenario-to-Incident Workflow</h2>
          <p>
            Track the progression from infrastructure failure detection
            to recovery outcome assessment.
          </p>
        </div>

        <div className="ow-progress">
          <strong>{progress}%</strong>
          <span>workflow progress</span>
        </div>
      </div>

      <div className="ow-progress-track">
        <div style={{ width: `${progress}%` }} />
      </div>

      <div className="ow-stages">
        {stages.map((stage, index) => {
          const Icon = stage.icon;
          const done = completed[index];
          const active = !done && index === currentStage;

          return (
            <div
              className={`ow-stage ${done ? "done" : ""} ${active ? "active" : ""}`}
              key={stage.id}
            >
              <div className="ow-stage-icon">
                {done ? <CheckCircle2 size={19} /> : <Icon size={19} />}
              </div>

              <div className="ow-stage-content">
                <span>STEP {index + 1}</span>
                <h3>{stage.title}</h3>
                <p>{stage.description}</p>
                <small>
                  {done
                    ? "Completed"
                    : active
                      ? "Next stage"
                      : "Waiting"}
                </small>
              </div>
            </div>
          );
        })}
      </div>

      <div className="ow-context">
        <div className="ow-context-icon">
          <GitBranch size={19} />
        </div>

        <div>
          <strong>Current operational context</strong>
          <p>
            {state.currentIncident
              ? `Incident ${state.currentIncident.id} is currently ${state.currentIncident.status}.`
              : state.analysis
                ? "Analysis is available. Register the failure in Incident Command to continue the tracked workflow."
                : "Select an infrastructure component and run failure analysis to begin."}
          </p>
        </div>

        <div className="ow-context-risk">
          <Zap size={15} />
          {analysis?.risk_level || "Awaiting analysis"}
        </div>
      </div>
    </section>
  );
}
