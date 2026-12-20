
import { useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import {
  AlertTriangle,
  ShieldCheck,
  Activity,
  Zap,
  CheckCircle2
} from "lucide-react";

const STATUS_CONFIG = {
  failed: {
    label: "FAILED",
    color: "#ef626c",
    background: "rgba(239, 98, 108, 0.12)",
    border: "#ef626c"
  },
  affected: {
    label: "CASCADE IMPACT",
    color: "#e8a44c",
    background: "rgba(232, 164, 76, 0.12)",
    border: "#e8a44c"
  },
  recovered: {
    label: "RECOVERED",
    color: "#42c99a",
    background: "rgba(66, 201, 154, 0.12)",
    border: "#42c99a"
  },
  protected: {
    label: "PROTECTED",
    color: "#64a9ef",
    background: "rgba(100, 169, 239, 0.12)",
    border: "#64a9ef"
  },
  operational: {
    label: "OPERATIONAL",
    color: "#9baabd",
    background: "rgba(155, 170, 189, 0.08)",
    border: "#526174"
  }
};

function InfrastructureNode({ data }) {
  const config =
    STATUS_CONFIG[data.status] ||
    STATUS_CONFIG.operational;

  const Icon =
    data.status === "failed"
      ? AlertTriangle
      : data.status === "affected"
        ? Activity
        : data.status === "recovered"
          ? CheckCircle2
          : data.status === "protected"
            ? ShieldCheck
            : Zap;

  return (
    <div
      style={{
        width: 205,
        padding: 14,
        borderRadius: 12,
        border: `1px solid ${config.border}`,
        background: "#111c2b",
        boxShadow: `0 0 18px ${config.color}15`,
        color: "#edf3fa"
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: config.color }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 9
        }}
      >
        <div
          style={{
            width: 33,
            height: 33,
            display: "grid",
            placeItems: "center",
            borderRadius: 9,
            background: config.background,
            color: config.color
          }}
        >
          <Icon size={17} />
        </div>

        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              lineHeight: 1.4
            }}
          >
            {data.label}
          </div>

          <div
            style={{
              fontSize: 9,
              letterSpacing: 0.7,
              color: config.color,
              marginTop: 3,
              fontWeight: 700
            }}
          >
            {config.label}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: 12,
          paddingTop: 9,
          borderTop: "1px solid #29384a",
          display: "flex",
          justifyContent: "space-between",
          fontSize: 10,
          color: "#a8b7c9"
        }}
      >
        <span>Criticality</span>
        <strong style={{ color: "#edf3fa" }}>
          {data.criticality}/10
        </strong>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: config.color }}
      />
    </div>
  );
}

const nodeTypes = {
  infrastructure: InfrastructureNode
};

export default function DependencyGraph({
  infrastructure,
  analysis,
  recoveryResult
}) {
  const graph = useMemo(() => {
    const sourceNodes = infrastructure?.nodes || [];
    const sourceEdges = infrastructure?.edges || [];

    const affected = new Set(
      (analysis?.affected_services || []).map(
        item => typeof item === "string" ? item : item.id
      )
    );

    const protectedIds = new Set(
      (analysis?.protected_services || []).map(
        item => typeof item === "string" ? item : item.id
      )
    );

    const recovered = new Set(
      (recoveryResult?.recovered_services || []).map(
        item => typeof item === "string" ? item : item.id
      )
    );

    const failedId = analysis?.failed_id;

    const nodes = sourceNodes.map((node, index) => {
      let status = "operational";

      if (node.id === failedId) {
        status = "failed";
      } else if (recovered.has(node.id)) {
        status = "recovered";
      } else if (affected.has(node.id)) {
        status = "affected";
      } else if (protectedIds.has(node.id)) {
        status = "protected";
      }

      const column = index % 4;
      const row = Math.floor(index / 4);

      return {
        id: node.id,
        type: "infrastructure",
        position: {
          x: column * 270,
          y: row * 190
        },
        data: {
          label: node.name || node.id,
          criticality: node.criticality || 1,
          status
        }
      };
    });

    const edges = sourceEdges
      .filter(edge =>
        sourceNodes.some(node => node.id === edge.from) &&
        sourceNodes.some(node => node.id === edge.to)
      )
      .map((edge, index) => {
        const sourceStatus = nodes.find(
          node => node.id === edge.from
        )?.data.status;

        const targetStatus = nodes.find(
          node => node.id === edge.to
        )?.data.status;

        const impacted =
          sourceStatus === "failed" ||
          sourceStatus === "affected" ||
          targetStatus === "affected";

        return {
          id: `dependency-${index}`,
          source: edge.from,
          target: edge.to,
          animated: impacted,
          type: "smoothstep",
          style: {
            stroke: impacted ? "#e8a44c" : "#52677f",
            strokeWidth: impacted ? 2 : 1.4
          },
          label: "depends on",
          labelStyle: {
            fill: "#94a7bd",
            fontSize: 9
          },
          labelBgStyle: {
            fill: "#111c2b"
          }
        };
      });

    return { nodes, edges };
  }, [infrastructure, analysis, recoveryResult]);

  const counts = useMemo(() => {
    const result = {
      failed: 0,
      affected: 0,
      recovered: 0,
      protected: 0,
      operational: 0
    };

    graph.nodes.forEach(node => {
      result[node.data.status]++;
    });

    return result;
  }, [graph]);

  return (
    <section className="surface dependency-graph-section">

      <div className="dependency-graph-heading">
        <div>
          <span className="section-eyebrow">
            NETWORK INTELLIGENCE / LIVE MODEL
          </span>

          <h2>Infrastructure Dependency Network</h2>

          <p>
            Explore infrastructure relationships and visualize
            the propagation of simulated failures and recovery.
          </p>
        </div>

        <div className="dependency-graph-total">
          <NetworkIcon />
          <strong>{graph.nodes.length}</strong>
          <span>Components</span>
        </div>
      </div>

      <div className="dependency-graph-legend">
        {Object.entries(STATUS_CONFIG).map(([key, value]) => (
          <span key={key}>
            <i style={{ background: value.color }} />
            {value.label}
            <strong>{counts[key]}</strong>
          </span>
        ))}
      </div>

      <div
        style={{
          height: 570,
          width: "100%",
          borderRadius: 12,
          overflow: "hidden",
          background: "#0a1320"
        }}
      >
        <ReactFlow
          nodes={graph.nodes}
          edges={graph.edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.25}
          maxZoom={1.5}
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
        >
          <Background color="#28384b" gap={22} />
          <Controls />
          <MiniMap
            nodeColor={node =>
              STATUS_CONFIG[node.data.status]?.color ||
              "#526174"
            }
            maskColor="rgba(5, 12, 22, 0.75)"
          />
        </ReactFlow>
      </div>

      <div className="dependency-graph-note">
        <Activity size={15} />
        Arrows indicate provider-to-dependent relationships.
        Animated connections highlight selected failure impacts.
        Drag nodes to explore the network.
      </div>

    </section>
  );
}

function NetworkIcon() {
  return <Activity size={19} />;
}
