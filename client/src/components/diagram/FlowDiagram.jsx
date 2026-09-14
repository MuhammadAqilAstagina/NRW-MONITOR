import { useCallback, useEffect, useState, useRef, forwardRef, useImperativeHandle } from "react";
import { ReactFlow, Controls, MiniMap, Background, useNodesState, useEdgesState, addEdge, BackgroundVariant, ReactFlowProvider, useReactFlow } from "@xyflow/react";
import Dagre from "@dagrejs/dagre";
import "@xyflow/react/dist/style.css";
import api from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import NRWNode from "./NRWNode";
import AnnotationNode from "./AnnotationNode";
import CanvasToolbar from "./CanvasToolbar";
import EdgeEditModal from "./EdgeEditModal";
const nodeTypes = { nrwNode: NRWNode, annotationNode: AnnotationNode };
const defaultEdgeOptions = { type: "smoothstep", style: { stroke: "#888", strokeWidth: 2 } };

function FlowDiagramInner({ activeZoneId, onNodeEdit, refreshKey, onDeleteSelected, selectedCount, telemetryMap, onDirtyChange, onNodesLoaded, onNodeRefresh, onNodeUnlock }, ref) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [editingEdge, setEditingEdge] = useState(null);
  const rawEdgesRef = useRef([]);
  const rawNodesRef = useRef([]);
  const { fitView, getNodes, getEdges, zoomIn, zoomOut, zoomTo } = useReactFlow();
  const containerRef = useRef(null);
  const abortControllerRef = useRef(null);
  const telemetryMapRef = useRef(telemetryMap);
  const loadDataPromiseRef = useRef(null);
  const { showToast } = useToast();

  useEffect(() => {
    loadData();
  }, [activeZoneId, refreshKey]);

  useEffect(() => {
    telemetryMapRef.current = telemetryMap;
  }, [telemetryMap]);

  useEffect(() => {
    if (!telemetryMap || Object.keys(telemetryMap).length === 0) return;
    const rawNodes = rawNodesRef.current;
    if (!rawNodes.length) return;

    setNodes((nds) =>
      nds.map((n) => {
        if (n.type !== 'nrwNode') return n;
        const nodeRaw = n.data?.raw;
        if (!nodeRaw) return n;
        const t = telemetryMap[String(nodeRaw.nodeId)];
        if (!t) return n;
        return {
          ...n,
          data: {
            ...n.data,
            telemetry: { flowRate: t.flowRate, pressure: t.pressure, pumpStatus: t.pumpStatus },
          },
        };
      })
    );

    setEdges((eds) =>
      eds.map((e) => {
        const srcNodeId = rawNodes.find((n) => String(n.id) === e.source)?.nodeId;
        if (!srcNodeId) return e;
        const t = telemetryMap[String(srcNodeId)];
        if (!t) return e;
        const isError = t.pumpStatus === 'ERROR';
        const strokeColor = isError ? '#ef4444' : (e.style?.strokeDasharray ? '#1976D2' : '#888');
        return {
          ...e,
          style: { ...e.style, stroke: strokeColor },
          data: { ...e.data, flowRate: t.flowRate, pumpStatus: t.pumpStatus },
        };
      })
    );
  }, [telemetryMap]);

  function buildAdjacencyMaps(nodeMap, edgeList) {
    const upstreamMap = {};
    const downstreamMap = {};
    for (const e of edgeList) {
      const srcId = String(e.fromNodeId);
      const tgtId = String(e.toNodeId);
      if (!upstreamMap[tgtId]) upstreamMap[tgtId] = [];
      if (!downstreamMap[srcId]) downstreamMap[srcId] = [];
      const srcNode = nodeMap.get(srcId);
      const tgtNode = nodeMap.get(tgtId);
      if (srcNode) upstreamMap[tgtId].push({ id: srcId, name: srcNode.name, edgeLabel: e.label, edgeCapacity: e.capacity });
      if (tgtNode) downstreamMap[srcId].push({ id: tgtId, name: tgtNode.name, edgeLabel: e.label, edgeCapacity: e.capacity });
      if (e.direction === "two_way") {
        if (!upstreamMap[srcId]) upstreamMap[srcId] = [];
        if (!downstreamMap[tgtId]) downstreamMap[tgtId] = [];
        if (tgtNode) upstreamMap[srcId].push({ id: tgtId, name: tgtNode.name, edgeLabel: e.label, edgeCapacity: e.capacity });
        if (srcNode) downstreamMap[tgtId].push({ id: srcId, name: srcNode.name, edgeLabel: e.label, edgeCapacity: e.capacity });
      }
    }
    return { upstreamMap, downstreamMap };
  }

  function formatEdgeData(edge, nodeMap, telemetryMap) {
    const isTwoWay = edge.direction === "two_way";
    const srcNode = nodeMap.get(String(edge.fromNodeId));
    const srcTelemetry = srcNode ? telemetryMap?.[String(srcNode.nodeId)] : null;
    const flowRate = srcTelemetry?.flowRate || 0;
    const isError = srcTelemetry?.pumpStatus === 'ERROR';
    const edgeColor = isError ? '#ef4444' : (isTwoWay ? '#1976D2' : '#888');
    
    // Enhanced edge label with capacity and diameter info
    let label = '';
    if (edge.capacity != null || edge.diameter != null || edge.label) {
      const parts = [];
      if (edge.capacity != null) parts.push(`${edge.capacity}`);
      if (edge.diameter != null) parts.push(`Ø${edge.diameter}"`);
      if (edge.label && !parts.includes(edge.label)) parts.push(edge.label);
      if (isTwoWay) parts.push('2-arah');
      label = parts.join(' ');
    }
    
    return {
      id: `edge-${edge.id}`,
      source: String(edge.fromNodeId),
      target: String(edge.toNodeId),
      type: "smoothstep",
      data: { 
        flowRate, 
        pumpStatus: srcTelemetry?.pumpStatus || 'ON', 
        label: label || undefined,
        capacity: edge.capacity,
        diameter: edge.diameter,
        material: edge.material,
        length: edge.length,
      },
      markerEnd: isTwoWay ? undefined : { type: "arrowclosed", width: 16, height: 16, color: edgeColor },
      style: { stroke: edgeColor, strokeWidth: 2, strokeDasharray: isTwoWay ? "6 3" : undefined },
      labelStyle: { fill: "#555", fontSize: 10, fontWeight: 600 },
      labelBgStyle: { fill: "#fff", fillOpacity: 0.9 },
      labelBgPadding: [4, 2],
      labelBgBorderRadius: 4,
    };
  }

  const onNodeEditRef = useRef(onNodeEdit);
  const onNodeRefreshRef = useRef(onNodeRefresh);
  const onNodeUnlockRef = useRef(onNodeUnlock);
  useEffect(() => { onNodeEditRef.current = onNodeEdit; }, [onNodeEdit]);
  useEffect(() => { onNodeRefreshRef.current = onNodeRefresh; }, [onNodeRefresh]);
  useEffect(() => { onNodeUnlockRef.current = onNodeUnlock; }, [onNodeUnlock]);

  function formatNodeData(node, nodeTelemetry, upstreamMap, downstreamMap) {
    return {
      id: String(node.id),
      type: "nrwNode",
      position: { x: node.posX || 0, y: node.posY || 0 },
      data: {
        id: node.id, name: node.name, color: node.type?.color || "#ccc",
        sr: node.sr, flowMeter: node.flowMeter, scadaCode: node.scadaCode,
        location: node.location, description: node.description, zoneId: node.zoneId,
        currentFlowRate: node.currentFlowRate || 0, currentPressure: node.currentPressure || 0,
        pumpStatus: node.pumpStatus || "OFF", raw: node,
        upstream: upstreamMap[String(node.id)] || [],
        downstream: downstreamMap[String(node.id)] || [],
        telemetry: nodeTelemetry,
        onClick: () => {},
        onEdit: () => onNodeEditRef.current?.(node),
        onRefresh: () => onNodeRefreshRef.current?.(node),
        onUnlock: () => onNodeUnlockRef.current?.(node),
        onUpdateScadaCode: handleUpdateScadaCode,
        showDetail: onNodeEditRef.current ? 'full' : 'mini',
      },
    };
  }

  function formatAnnotations(annotData) {
    return annotData.map((a) => ({
      id: `ann-${a.id}`,
      type: "annotationNode",
      position: { x: a.posX, y: a.posY },
      data: { width: a.width, height: a.height, color: a.color },
    }));
  }

  async function loadData() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const promise = (async () => {
      try {
        const signal = controller.signal;
        const [nodesRes, edgesRes, annotRes] = await Promise.all([
          api.get(activeZoneId ? `/nodes?zoneId=${activeZoneId}` : "/nodes", { signal }),
          api.get(activeZoneId ? `/edges?zoneId=${activeZoneId}` : "/edges", { signal }),
          api.get(activeZoneId ? `/annotations?zoneId=${activeZoneId}` : "/annotations", { signal }),
        ]);
        if (signal.aborted) return;
        const nodesData = nodesRes.data;
        const edgesData = edgesRes.data;
        const annotData = annotRes.data;
        const visibleNodeIds = new Set(nodesData.map((n) => String(n.id)));
        const nodeMap = new Map(nodesData.map((n) => [String(n.id), n]));
        const { upstreamMap, downstreamMap } = buildAdjacencyMaps(nodeMap, edgesData);
        const formattedNodes = nodesData.map((node) => formatNodeData(node, telemetryMapRef.current?.[String(node.nodeId)] || null, upstreamMap, downstreamMap));
        const formattedAnnotations = formatAnnotations(annotData);
        const formattedEdges = edgesData
          .filter((e) => visibleNodeIds.has(String(e.fromNodeId)) && visibleNodeIds.has(String(e.toNodeId)))
          .map((edge) => formatEdgeData(edge, nodeMap, telemetryMapRef.current));
        setNodes([...formattedNodes, ...formattedAnnotations]);
        setEdges(formattedEdges);
        rawEdgesRef.current = edgesData;
        rawNodesRef.current = nodesData;
        onNodesLoaded?.(nodesData);
        await new Promise((r) => requestAnimationFrame(() => { fitView({ padding: 0.2, duration: 200 }); r(); }));
      } catch (error) {
        if (error?.name !== 'CanceledError' && error?.code !== 'ERR_CANCELED') {
          console.error("Failed to load diagram data:", error);
        }
      }
    })();

    loadDataPromiseRef.current = promise;
    return promise;
  }

  const onConnect = useCallback(
    async (params) => {
      try {
        const res = await api.post("/edges", { fromNodeId: Number.parseInt(params.source, 10), toNodeId: Number.parseInt(params.target, 10) });
        const rawEdge = res.data;
        const isTwoWay = rawEdge.direction === "two_way";
        const newEdge = {
          id: `edge-${rawEdge.id}`,
          source: String(rawEdge.fromNodeId),
          target: String(rawEdge.toNodeId),
          type: "smoothstep",
          markerEnd: isTwoWay
            ? undefined
            : {
                type: "arrowclosed",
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

  const onNodeDragStop = useCallback(async (_, node) => {
    onDirtyChange?.('saving');
    if (node.type === "annotationNode") {
      const match = node.id.match(/^ann-(\d+)$/);
      if (match) {
        try {
          await api.put(`/annotations/${match[1]}`, { posX: node.position.x, posY: node.position.y });
          onDirtyChange?.('saved');
        } catch (e) {
          console.error(e);
          onDirtyChange?.('dirty');
        }
      }
      return;
    }
    try {
      await api.put(`/nodes/${node.id}/position`, { posX: node.position.x, posY: node.position.y });
      onDirtyChange?.('saved');
    } catch (e) {
      console.error(e);
      onDirtyChange?.('dirty');
    }
  }, [onDirtyChange]);

  const onEdgeClick = useCallback((_, edge) => {
    const match = edge.id.match(/^edge-(\d+)$/);
    if (match) {
      const rawEdge = rawEdgesRef.current.find((e) => e.id === Number.parseInt(match[1], 10));
      if (rawEdge) setEditingEdge(rawEdge);
    }
  }, []);

  const getLayoutedElements = useCallback((nodes, edges, direction = "TB") => {
    const g = new Dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: direction, nodesep: 80, ranksep: 100 });

    const nodeWidth = 180;
    const nodeHeight = 80;

    nodes.forEach((node) => {
      g.setNode(node.id, { width: nodeWidth, height: nodeHeight });
    });

    edges.forEach((edge) => {
      g.setEdge(edge.source, edge.target);
    });

    Dagre.layout(g);

    const layoutedNodes = nodes.map((node) => {
      const nodeWithPosition = g.node(node.id);
      return {
        ...node,
        position: {
          x: nodeWithPosition.x - nodeWidth / 2,
          y: nodeWithPosition.y - nodeHeight / 2,
        },
      };
    });

    return { nodes: layoutedNodes, edges };
  }, []);

  const runAutoLayout = useCallback(
    async (direction) => {
      try {
        const currentNodes = getNodes();
        const currentEdges = getEdges();
        const nonAnnotationNodes = currentNodes.filter((n) => n.type === "nrwNode");

        const { nodes: layoutedNodes } = getLayoutedElements(nonAnnotationNodes, currentEdges, direction);

        const layoutedMap = new Map(layoutedNodes.map((ln) => [ln.id, ln]));
        const updatedNodes = currentNodes.map((n) => {
          const layouted = layoutedMap.get(n.id);
          return layouted ? { ...n, position: layouted.position } : n;
        });

        setNodes(updatedNodes);

        requestAnimationFrame(() => fitView({ padding: 0.2, duration: 200 }));

        const batchPositions = layoutedNodes
          .filter((n) => n.data?.raw?.id)
          .map((n) => ({ id: n.data.raw.id, posX: n.position.x, posY: n.position.y }));
        if (batchPositions.length > 0) {
          api.put('/nodes/positions/batch', { positions: batchPositions }).catch(console.error);
        }
      } catch (err) {
        console.error("Auto-layout failed:", err);
      }
    },
    [getNodes, getEdges, setNodes, getLayoutedElements, fitView]
  );

  useImperativeHandle(ref, () => ({
    fitView: (opts) => fitView(opts),
    zoomTo: (zoom) => zoomTo(zoom),
    getNodes: () => getNodes(),
    runAutoLayout: (dir) => runAutoLayout(dir),
    waitForLoad: () => loadDataPromiseRef.current ?? Promise.resolve(),
  }), [fitView, zoomTo, getNodes, runAutoLayout]);

  useEffect(() => {
    const handler = (e) => {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable) return;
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
          if (m) api.delete(`/annotations/${m[1]}`).catch((err) => showToast("Gagal hapus anotasi: " + err.message, "error"));
          setNodes((nds) => nds.filter((x) => x.id !== n.id));
        } else if (n.type === "nrwNode") {
          api.delete(`/nodes/${n.id}`).catch((err) => showToast("Gagal hapus node: " + err.message, "error"));
          setNodes((nds) => nds.filter((x) => x.id !== n.id));
          setEdges((eds) => eds.filter((e) => e.source !== n.id && e.target !== n.id));
        }
      });
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [getNodes, setNodes, setEdges]);

  const handleUpdateScadaCode = useCallback(
    (nodeId, scadaCode) => {
      setNodes((nds) => nds.map((n) => (String(n.id) === String(nodeId) ? { ...n, data: { ...n.data, scadaCode, raw: { ...n.data.raw, scadaCode } } } : n)));
    },
    [setNodes]
  );

  return (
    <div ref={containerRef} style={{ width: "100%", height: "100vh", position: "relative", cursor: "default" }}>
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
        <MiniMap nodeColor={(n) => n.data?.color || "#ddd"} />
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
      </ReactFlow>

      <CanvasToolbar fitView={fitView} zoomIn={zoomIn} zoomOut={zoomOut} onDeleteSelected={onDeleteSelected} selectedCount={selectedCount} nodes={nodes} edges={edges} runAutoLayout={runAutoLayout} activeZoneId={activeZoneId} getNodes={getNodes} getEdges={() => edges} />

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

const FlowDiagram = forwardRef(function FlowDiagram(props, ref) {
  return (
    <ReactFlowProvider>
      <FlowDiagramInner {...props} ref={ref} />
    </ReactFlowProvider>
  );
});

export default FlowDiagram;
