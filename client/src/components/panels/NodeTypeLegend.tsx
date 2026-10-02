import { useMemo } from "react";
import type { NodeData } from "../../hooks/useNodes";
import type { NodeType } from "../../hooks/useNodeTypes";

type NodeTypeLegendProps = {
  nodes: NodeData[];
  nodeTypes: NodeType[];
};

const NodeTypeLegend = ({ nodes, nodeTypes }: NodeTypeLegendProps) => {
  const entries = useMemo(() => {
    const countByType = new Map<number, number>();
    for (const n of nodes) {
      countByType.set(n.typeId, (countByType.get(n.typeId) ?? 0) + 1);
    }
    return nodeTypes
      .filter((t) => countByType.has(t.id))
      .map((t) => ({ type: t, count: countByType.get(t.id) ?? 0 }))
      .sort((a, b) => a.type.name.localeCompare(b.type.name));
  }, [nodes, nodeTypes]);

  if (entries.length === 0) return null;

  return (
    <div className="bg-bg-card rounded-lg p-3 shadow-card">
      <h3 className="m-0 mb-2 text-xs font-semibold text-text-primary">
        Tipe Node di Zona Ini
      </h3>
      <ul className="m-0 mt-2 p-0 list-none flex flex-col gap-1.5">
        {entries.map(({ type, count }) => (
          <li key={type.id} className="flex items-start gap-2">
            <span
              className="flex-shrink-0 mt-0.5 w-2.5 h-2.5 rounded-sm"
              style={{ background: type.color }}
            />
            <span className="flex-1 min-w-0">
              <span className="text-xs font-semibold text-text-primary">{type.name}</span>
              <span className="text-[10px] text-text-muted"> ×{count}</span>
              {type.description && (
                <div className="text-[10px] text-text-muted leading-snug">
                  {type.description}
                </div>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default NodeTypeLegend;
