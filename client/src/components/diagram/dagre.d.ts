declare module "@dagrejs/dagre" {
  interface DagreGraphNode {
    x: number;
    y: number;
    width?: number;
    height?: number;
  }

  interface DagreGraph {
    setDefaultEdgeLabel(callback: () => Record<string, unknown>): DagreGraph;
    setGraph(label: Record<string, unknown>): void;
    setNode(id: string, attributes: { width: number; height: number }): void;
    setEdge(sourceId: string, targetId: string): void;
    node(id: string): DagreGraphNode;
  }

  interface DagreGraphlib {
    Graph: new () => DagreGraph;
  }

  const Dagre: {
    graphlib: DagreGraphlib;
    layout(graph: DagreGraph): void;
  };

  export default Dagre;
}
