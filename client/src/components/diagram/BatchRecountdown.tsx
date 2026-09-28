import { useState, useEffect } from "react";

type BatchRecountdownProps = {
  endTime?: number | null;
  nodeCount?: number;
};

const BatchRecountdown = ({ endTime, nodeCount }: BatchRecountdownProps) => {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.ceil(((endTime ?? 0) - Date.now()) / 1000))
  );

  useEffect(() => {
    if (!endTime) return;
    const tick = () => setRemaining(Math.max(0, Math.ceil((endTime - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime]);

  if (!endTime || remaining <= 0) return null;

  return (
    <div
      className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-4 py-2 rounded-lg border pointer-events-none select-none"
      style={{
        borderColor: "rgba(249, 115, 22, 0.3)",
        backdropFilter: "blur(8px)",
      }}
    >
      <span
        className="inline-block w-2 h-2 rounded-full"
        style={{
          background: "#F97316",
          animation: "pulse-offline 1.5s infinite",
        }}
      />
      <span className="text-xs font-semibold" style={{ color: "#F97316" }}>
        🔄 Reconnect {nodeCount} node dalam {remaining} detik
      </span>
    </div>
  );
};

export default BatchRecountdown;
