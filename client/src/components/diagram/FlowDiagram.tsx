import {
  useCallback,
  useEffect,
  useState,
  useRef,
  forwardRef,
  useImperativeHandle,
  type ComponentType,
  type Ref,
} from "react";
import {
  ReactFlow,
  Controls,
  MiniMap,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  BackgroundVariant,
  ReactFlowProvider,
  useReactFlow,
  MarkerType,
  type Connection,
  type Edge,
  type FitViewOptions,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import Dagre from "@dagrejs/dagre";
import "@xyflow/react/dist/style.css";
import api from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import type { NodeData, NodeSensorData } from "../../hooks/useNodes";
import type { SaveStatus } from "../ui/SaveIndicator";
import NRWNode, { type NRWNodeData, type RelatedNodeRef } from "./NRWNode";
import AnnotationNode, { type AnnotationNodeData } from "./AnnotationNode";
import CanvasToolbar from "./CanvasToolbar";
import EdgeEditModal from "./EdgeEditModal";

// cast: komponen node menerima data bertipe spesifik, props generik xyflow bertipe Record<string, unknown>
const nodeTypes: NodeTypes = {
  nrwNode: NRWNode as unknown as ComponentType<NodeProps>,
  annotationNode: AnnotationNode as unknown as ComponentType<NodeProps>,
};

const defaultEdgeOptions = {
  type: "smoothstep",
  style: { stroke: "var(--text-muted)", strokeWidth: 2 },
};

interface RawEdge {
  id: number;
  fromNodeId: number;
  toNodeId: number;
  label: string | null;
  capacity: number | null;
  diameter: number | null;
  material: string | null;
  length: number | null;
  direction: string;
}

interface RawAnnotation {
  id: number;
  posX: number;
  posY: number;
  width?: number;
  height?: number;
  color?: string;
}

type DiagramNodeData = Partial<NRWNodeData> & AnnotationNodeData;
type DiagramNode = Node<DiagramNodeData>;

interface FlowDiagramProps {
  activeZoneId: string;
  refreshKey?: number;
  onNodeEdit?: (node: NodeData) => void;
  onNodeReading?: (node: NodeData) => void;
  onDirtyChange?: (status: SaveStatus) => void;
  onNodesLoaded?: (nodes: NodeData[]) => void;
  onDeleteSelected?: () => void;
  selectedCount?: number;
}

export interface FlowDiagramHandle {
  fitView: (opts?: FitViewOptions<DiagramNode>) => Promise<boolean>;
  zoomTo: (zoom: number) => Promise<boolean>;
  getNodes: () => DiagramNode[];
  runAutoLayout: (dir: string) => Promise<void>;
  waitForLoad: () => Promise<void>;
  updateNodeStatus: (
    nodeId: string,
    status: string,
    isLocked: boolean,
    lps: number,
    lastDataAt: string | null,
    retryEndTime: number | null
  ) => void;
  updateNodeTelemetry: (
    nodeId: string,
    lps: number,
    lastDataAt: string | null,
    sensors?: NodeSensorData[]
  ) => void;
  loadData: () => Promise<void>;
}

function FlowDiagramInner({
  activeZoneId,
  onNodeEdit,
  onNodeReading,
  refreshKey,
  onDeleteSelected,
  selectedCount,
  onDirtyChange,
  onNodesLoaded,
  ref,
}: FlowDiagramProps & { ref?: Ref<FlowDiagramHandle> }) {
  const [nodes, setNodes, onNodesChange] = useNodesState<DiagramNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [editingEdge, setEditingEdge] = useState<RawEdge | null>(null);
  const rawEdgesRef = useRef<RawEdge[]>([]);
  const rawNodesRef = useRef<NodeData[]>([]);
  const { fitView, getNodes, getEdges, zoomIn, zoomOut, zoomTo } = useReactFlow<DiagramNode>();
  const containerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const loadDataPromiseRef = useRef<Promise<void> | null>(null);
  const layoutAppliedRef = useRef(false);
  const { showToast } = useToast();

  useEffect(() => {
    loadData();
  }, [activeZoneId, refreshKey]);

  function buildAdjacencyMaps(
    nodeMap: Map<string, NodeData>,
    edgeList: RawEdge[]
  ): {
    upstreamMap: Record<string, RelatedNodeRef[]>;
    downstreamMap: Record<string, RelatedNodeRef[]>;
  } {
    const upstreamMap: Record<string, RelatedNodeRef[]> = {};
    const downstreamMap: Record<string, RelatedNodeRef[]> = {};
    for (const e of edgeList) {
      const srcId = String(e.fromNodeId);
      const tgtId = String(e.toNodeId);
      if (!upstreamMap[tgtId]) upstreamMap[tgtId] = [];
      if (!downstreamMap[srcId]) downstreamMap[srcId] = [];
      const srcNode = nodeMap.get(srcId);
      const tgtNode = nodeMap.get(tgtId);
      if (srcNode)
        upstreamMap[tgtId].push({
          id: srcId,
          name: srcNode.name,
          edgeLabel: e.label,
          edgeCapacity: e.capacity,
        });
      if (tgtNode)
        downstreamMap[srcId].push({
          id: tgtId,
          name: tgtNode.name,
          edgeLabel: e.label,
          edgeCapacity: e.capacity,
        });
      if (e.direction === "two_way") {
        if (!upstreamMap[srcId]) upstreamMap[srcId] = [];
        if (!downstreamMap[tgtId]) downstreamMap[tgtId] = [];
        if (tgtNode)
          upstreamMap[srcId].push({
            id: tgtId,
            name: tgtNode.name,
            edgeLabel: e.label,
            edgeCapacity: e.capacity,
          });
        if (srcNode)
          downstreamMap[tgtId].push({
            id: srcId,
            name: srcNode.name,
            edgeLabel: e.label,
            edgeCapacity: e.capacity,
          });
      }
    }
    return { upstreamMap, downstreamMap };
  }

  function formatEdgeData(edge: RawEdge): Edge {
    const isTwoWay = edge.direction === "two_way";
    const edgeColor = isTwoWay ? "var(--color-accent)" : "var(--text-muted)";

    // Enhanced edge label with capacity and diameter info
    let label = "";
    if (edge.capacity != null || edge.diameter != null || edge.label) {
      const parts: string[] = [];
      if (edge.capacity != null) parts.push(`${edge.capacity}`);
      if (edge.diameter != null) parts.push(`Ø${edge.diameter}"`);
      if (edge.label && !parts.includes(edge.label)) parts.push(edge.label);
      if (isTwoWay) parts.push("2-arah");
      label = parts.join(" ");
    }

    return {
      id: `edge-${edge.id}`,
      source: String(edge.fromNodeId),
      target: String(edge.toNodeId),
      type: "smoothstep",
      data: {
        label: label || undefined,
        capacity: edge.capacity,
        diameter: edge.diameter,
        material: edge.material,
        length: edge.length,
      },
      markerEnd: isTwoWay
        ? undefined
        : {
            type: MarkerType.ArrowClosed,
            width: 16,
            height: 16,
            color: "var(--text-muted)",
          },
      style: { stroke: edgeColor, strokeWidth: 2, strokeDasharray: isTwoWay ? "6 3" : undefined },
      labelStyle: { fill: "var(--text-secondary)", fontSize: 10, fontWeight: 600 },
      labelBgStyle: { fill: "var(--bg-card)", fillOpacity: 0.9 },
      labelBgPadding: [4, 2],
      labelBgBorderRadius: 4,
    };
  }

  const onNodeEditRef = useRef(onNodeEdit);
  useEffect(() => {
    onNodeEditRef.current = onNodeEdit;
  }, [onNodeEdit]);
  const onNodeReadingRef = useRef(onNodeReading);
  useEffect(() => {
    onNodeReadingRef.current = onNodeReading;
  }, [onNodeReading]);

  function formatNodeData(
    node: NodeData,
    upstreamMap: Record<string, RelatedNodeRef[]>,
    downstreamMap: Record<string, RelatedNodeRef[]>
  ) {
    return {
      id: String(node.id),
      type: "nrwNode",
      position: { x: node.posX || 0, y: node.posY || 0 },
      data: {
        id: node.id,
        name: node.name,
        color: node.type?.color || "#ccc",
        sr: node.sr,
        scadaCode: node.scadaCode,
        location: node.location,
        description: node.description,
        zoneId: node.zoneId,
        lps: node.lps || 0,
        currentPressure: node.currentPressure || 0,
        raw: node,
        upstream: upstreamMap[String(node.id)] || [],
        downstream: downstreamMap[String(node.id)] || [],
        onClick: () => {},
        onEdit: () => onNodeEditRef.current?.(node),
        onReading: () => onNodeReadingRef.current?.(node),
        onUpdateScadaCode: handleUpdateScadaCode,
        showDetail: onNodeEditRef.current ? "full" : "mini",
      },
    };
  }

  function formatAnnotations(annotData: RawAnnotation[]) {
    return annotData.map((a) => ({
      id: `ann-${a.id}`,
      type: "annotationNode",
      position: { x: a.posX, y: a.posY },
      data: { width: a.width, height: a.height, color: a.color },
    }));
  }

  async function loadData() {
    if (layoutAppliedRef.current) {
      layoutAppliedRef.current = false;
      return;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const promise = (async () => {
      try {
        const signal = controller.signal;
        const [nodesRes, edgesRes, annotRes] = await Promise.all([
          api.get<NodeData[]>(activeZoneId ? `/nodes?zoneId=${activeZoneId}` : "/nodes", {
            signal,
          }),
          api.get<RawEdge[]>(activeZoneId ? `/edges?zoneId=${activeZoneId}` : "/edges", {
            signal,
          }),
          api.get<RawAnnotation[]>(
            activeZoneId ? `/annotations?zoneId=${activeZoneId}` : "/annotations",
            {
              signal,
            }
          ),
        ]);
        if (signal.aborted) return;
        const nodesData = nodesRes.data;
        const edgesData = edgesRes.data;
        const annotData = annotRes.data;
        const visibleNodeIds = new Set(nodesData.map((n) => String(n.id)));
        const nodeMap = new Map<string, NodeData>(
          nodesData.map((n): [string, NodeData] => [String(n.id), n])
        );
        const { upstreamMap, downstreamMap } = buildAdjacencyMaps(nodeMap, edgesData);
        const formattedNodes = nodesData.map((node) =>
          formatNodeData(node, upstreamMap, downstreamMap)
        );
        const formattedAnnotations = formatAnnotations(annotData);
        const formattedEdges = edgesData
          .filter(
            (e) =>
              visibleNodeIds.has(String(e.fromNodeId)) && visibleNodeIds.has(String(e.toNodeId))
          )
          .map((edge) => formatEdgeData(edge));
        setNodes([...formattedNodes, ...formattedAnnotations]);
        setEdges(formattedEdges);
        rawEdgesRef.current = edgesData;
        rawNodesRef.current = nodesData;
        onNodesLoaded?.(nodesData);
        await new Promise<void>((r) =>
          requestAnimationFrame(() => {
            fitView({ padding: 0.2, duration: 200 });
            r();
          })
        );
      } catch (error) {
        const err = error as { name?: string; code?: string };
        if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
          console.error("Failed to load diagram data:", error);
        }
      }
    })();

    loadDataPromiseRef.current = promise;
    return promise;
  }

  const onConnect = useCallback(
    async (params: Connection) => {
      try {
        const res = await api.post<RawEdge>("/edges", {
          fromNodeId: Number.parseInt(params.source, 10),
          toNodeId: Number.parseInt(params.target, 10),
        });
        const rawEdge = res.data;
        const isTwoWay = rawEdge.direction === "two_way";
        const newEdge: Edge = {
          id: `edge-${rawEdge.id}`,
          source: String(rawEdge.fromNodeId),
          target: String(rawEdge.toNodeId),
          type: "smoothstep",
          markerEnd: isTwoWay
            ? undefined
            : {
                type: MarkerType.ArrowClosed,
                width: 20,
                height: 20,
                color: "#888",
              },
          style: {
            stroke: isTwoWay ? "#1976D2" : "#888",
            strokeWidth: 2,
            strokeDasharray: isTwoWay ? "6 3" : undefined,
          },
          label: (() => {
            const capacity = rawEdge.capacity;
            if (rawEdge.label) {
              const suffix = capacity != null ? ` (${capacity} L/s)` : "";
              const dir = isTwoWay ? " (2-arah)" : "";
              return `${rawEdge.label}${suffix}${dir}`;
            }
            return capacity != null ? `${capacity} L/s` : undefined;
          })(),
          labelStyle: { fill: "#555", fontSize: 10, fontWeight: 600 },
          labelBgStyle: { fill: "#fff", fillOpacity: 0.9 },
          labelBgPadding: [4, 2],
          labelBgBorderRadius: 4,
        };
        setEdges((eds) => addEdge(newEdge, eds));
        rawEdgesRef.current = [...rawEdgesRef.current, rawEdge];
      } catch (error) {
        console.error(error);
      }
    },
    [setEdges]
  );

  const onNodeDragStop = useCallback(
    async (_event: unknown, node: DiagramNode) => {
      onDirtyChange?.("saving");
      if (node.type === "annotationNode") {
        const match = node.id.match(/^ann-(\d+)$/);
        if (match) {
          try {
            await api.put(`/annotations/${match[1]}`, {
              posX: node.position.x,
              posY: node.position.y,
            });
            onDirtyChange?.("saved");
          } catch (e) {
            console.error(e);
            onDirtyChange?.("dirty");
          }
        }
        return;
      }
      try {
        await api.put(`/nodes/${node.id}/position`, {
          posX: node.position.x,
          posY: node.position.y,
        });
        onDirtyChange?.("saved");
      } catch (e) {
        console.error(e);
        onDirtyChange?.("dirty");
      }
    },
    [onDirtyChange]
  );

  const onEdgeClick = useCallback((_event: unknown, edge: Edge) => {
    const match = edge.id.match(/^edge-(\d+)$/);
    if (match) {
      const rawEdge = rawEdgesRef.current.find((e) => e.id === Number.parseInt(match[1], 10));
      if (rawEdge) setEditingEdge(rawEdge);
    }
  }, []);

  const getLayoutedElements = useCallback(
    (layoutNodes: DiagramNode[], layoutEdges: Edge[], direction = "TB") => {
      const g = new Dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
      g.setGraph({ rankdir: direction, nodesep: 70, ranksep: 100 });

      const nodeWidth = 180;
      const nodeHeight = 90;

      layoutNodes.forEach((node) => {
        g.setNode(node.id, { width: nodeWidth, height: nodeHeight });
      });

      layoutEdges.forEach((edge) => {
        g.setEdge(edge.source, edge.target);
      });

      Dagre.layout(g);

      const layoutedNodes = layoutNodes.map((node) => {
        const nodeWithPosition = g.node(node.id);
        return {
          ...node,
          position: {
            x: nodeWithPosition.x - nodeWidth / 2,
            y: nodeWithPosition.y - nodeHeight / 2,
          },
        };
      });

      return { nodes: layoutedNodes, edges: layoutEdges };
    },
    []
  );

  const runAutoLayout = useCallback(
    async (direction: string) => {
      try {
        const currentNodes = getNodes();
        const currentEdges = getEdges();
        const nonAnnotationNodes = currentNodes.filter((n) => n.type === "nrwNode");

        const { nodes: layoutedNodes } = getLayoutedElements(
          nonAnnotationNodes,
          currentEdges,
          direction
        );

        const layoutedMap = new Map<string, DiagramNode>(
          layoutedNodes.map((ln): [string, DiagramNode] => [ln.id, ln])
        );
        const updatedNodes = currentNodes.map((n) => {
          const layouted = layoutedMap.get(n.id);
          return layouted ? { ...n, position: layouted.position } : n;
        });

        setNodes(updatedNodes);

        requestAnimationFrame(() => fitView({ padding: 0.2, duration: 200 }));

        const batchPositions = layoutedNodes.flatMap((n) => {
          const rawId = n.data.raw?.id;
          return rawId ? [{ id: rawId, posX: n.position.x, posY: n.position.y }] : [];
        });
        if (batchPositions.length > 0) {
          layoutAppliedRef.current = true;
          api.put("/nodes/positions/batch", { positions: batchPositions }).catch(console.error);
        }
      } catch (err) {
        console.error("Auto-layout failed:", err);
      }
    },
    [getNodes, getEdges, setNodes, getLayoutedElements, fitView]
  );

const updateNodeStatus = useCallback(
  (
    nodeId: string,
    status: string,
    isLocked: boolean,
    lps: number,
    lastDataAt: string | null,
    retryEndTime: number | null
  ) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.data.raw?.nodeId !== nodeId) return n;
        const newRaw = {
          ...n.data.raw,
          status,
          isLocked,
          lps,
          lastDataAt,
          retryEndTime,
        };
        return { ...n, data: { ...n.data, lps, raw: newRaw } };
      })
    );
    rawNodesRef.current = rawNodesRef.current.map((rn) =>
      rn.nodeId === nodeId ? { ...rn, status, isLocked, lps, lastDataAt } : rn
    );
 },
  [setNodes]
 );

 const updateNodeTelemetry = useCallback(
   (nodeId: string, lps: number, lastDataAt: string | null, sensors?: NodeSensorData[]) => {
     const sensorPatch = sensors && sensors.length > 0 ? { sensors } : {};
     setNodes((nds) => nds.map((n) => n.data.raw?.nodeId === nodeId
        ? { ...n, data: { ...n.data, lps, raw: { ...n.data.raw, lps, lastDataAt, ...sensorPatch } } }
       : n));
     rawNodesRef.current = rawNodesRef.current.map((node) =>
       node.nodeId === nodeId ? { ...node, lps, lastDataAt, ...sensorPatch } : node
     );
   },
   [setNodes]
 );

useImperativeHandle(
  ref,
  () => ({
    fitView: (opts?: FitViewOptions<DiagramNode>) => fitView(opts),
    zoomTo: (zoom: number) => zoomTo(zoom),
    getNodes: () => getNodes(),
    runAutoLayout: (dir: string) => runAutoLayout(dir),
    waitForLoad: () => loadDataPromiseRef.current ?? Promise.resolve(),
      updateNodeStatus: (
      nodeId: string,
      status: string,
      isLocked: boolean,
      lps: number,
      lastDataAt: string | null,
      retryEndTime: number | null
      ) => updateNodeStatus(nodeId, status, isLocked, lps, lastDataAt, retryEndTime),
      updateNodeTelemetry: (nodeId, lps, lastDataAt, sensors) =>
        updateNodeTelemetry(nodeId, lps, lastDataAt, sensors),
    loadData: () => loadData(),
  }),
  [fitView, zoomTo, getNodes, runAutoLayout, updateNodeStatus, updateNodeTelemetry]
);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
        return;
      const selected = getNodes().filter((n) => n.selected);
      if (selected.length === 0) return;
      e.preventDefault();
      e.stopPropagation();
      const hasRealNode = selected.some((n) => n.type === "nrwNode");
      const label = hasRealNode ? "node" : "anotasi";
      if (!confirm(`Yakin hapus ${label} yang dipilih (permanen)?`)) return;
      selected.forEach((n) => {
        if (n.type === "annotationNode") {
          const m = n.id.match(/^ann-(\d+)$/);
          if (m)
            api
              .delete(`/annotations/${m[1]}`)
              .catch((err) => showToast("Gagal hapus anotasi: " + err.message, "error"));
          setNodes((nds) => nds.filter((x) => x.id !== n.id));
        } else if (n.type === "nrwNode") {
          api
            .delete(`/nodes/${n.id}`)
            .catch((err) => showToast("Gagal hapus node: " + err.message, "error"));
          setNodes((nds) => nds.filter((x) => x.id !== n.id));
          setEdges((eds) => eds.filter((e) => e.source !== n.id && e.target !== n.id));
        }
      });
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [getNodes, setNodes, setEdges]);

  const handleUpdateScadaCode = useCallback(
    (nodeId: string | number, scadaCode: string | null) => {
      setNodes((nds) =>
        nds.map((n) =>
          String(n.id) === String(nodeId)
            ? { ...n, data: { ...n.data, scadaCode, raw: { ...n.data.raw, scadaCode } } }
            : n
        )
      );
    },
    [setNodes]
  );

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: "100vh", position: "relative", cursor: "default" }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStop={onNodeDragStop}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        onPaneClick={() => {}}
        onEdgeClick={onEdgeClick}
        nodesDraggable={true}
        nodesConnectable={true}
      >
        <Controls />
        <MiniMap nodeColor={(n) => (n.data?.color as string) || "#ddd"} />
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
      </ReactFlow>

      <CanvasToolbar
        fitView={fitView}
        zoomIn={zoomIn}
        zoomOut={zoomOut}
        onDeleteSelected={onDeleteSelected}
        selectedCount={selectedCount}
        nodes={nodes}
        edges={edges}
        runAutoLayout={runAutoLayout}
        activeZoneId={activeZoneId}
        getNodes={getNodes}
        getEdges={() => edges}
      />

      {editingEdge && (
        <EdgeEditModal
          edge={editingEdge}
          onClose={() => setEditingEdge(null)}
          onSaved={() => {
            setEditingEdge(null);
            loadData();
          }}
          onDelete={() => {
            setEditingEdge(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}

const FlowDiagram = forwardRef<FlowDiagramHandle, FlowDiagramProps>(
  function FlowDiagram(props, ref) {
    return (
      <ReactFlowProvider>
        <FlowDiagramInner {...props} ref={ref} />
      </ReactFlowProvider>
    );
  }
);

export default FlowDiagram;
