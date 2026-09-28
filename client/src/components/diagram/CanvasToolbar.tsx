import { useState, useCallback } from "react";
import { Button } from "../ui";

export interface CanvasNodeLike {
  type?: string | null;
  position?: { x?: number; y?: number };
  data?: Record<string, unknown>;
}

type CanvasToolbarProps = {
  runAutoLayout: (direction: string) => void;
  getNodes?: () => CanvasNodeLike[];
  getEdges?: () => unknown[];
  fitView?: (opts?: { padding?: number; duration?: number }) => Promise<boolean>;
  zoomIn?: () => void;
  zoomOut?: () => void;
  onDeleteSelected?: () => void;
  selectedCount?: number;
  nodes?: unknown[];
  edges?: unknown[];
  activeZoneId?: string;
};

const CanvasToolbar = ({ runAutoLayout, getNodes }: CanvasToolbarProps) => {
  const [layoutDirection, setLayoutDirection] = useState("TB");
  const [exporting, setExporting] = useState(false);

  const handleDownloadPNG = useCallback(async () => {
    if (exporting) return;
    setExporting(true);

    try {
      const flowEl = document.querySelector<HTMLElement>(".react-flow");
      if (!flowEl) {
        setExporting(false);
        return;
      }

      // Get all nodes bounds for full capture
      const nodes = getNodes ? getNodes() : [];

      if (nodes.length === 0) {
        setExporting(false);
        return;
      }

      // Calculate bounds of all nodes
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;
      nodes.forEach((node) => {
        if (node.type === "annotationNode") {
          const data = (node.data || {}) as { width?: number; height?: number };
          minX = Math.min(minX, (node.position?.x || 0) - 100);
          minY = Math.min(minY, (node.position?.y || 0) - 50);
          maxX = Math.max(maxX, (node.position?.x || 0) + (data.width || 200) + 100);
          maxY = Math.max(maxY, (node.position?.y || 0) + (data.height || 60) + 50);
        } else {
          minX = Math.min(minX, (node.position?.x || 0) - 150);
          minY = Math.min(minY, (node.position?.y || 0) - 80);
          maxX = Math.max(maxX, (node.position?.x || 0) + 300);
          maxY = Math.max(maxY, (node.position?.y || 0) + 160);
        }
      });

      const padding = 100;
      const width = maxX - minX + padding * 2;
      const height = maxY - minY + padding * 2;

      // Save original styles
      const originalTransform = flowEl.style.transform;
      const originalWidth = flowEl.style.width;
      const originalHeight = flowEl.style.height;
      const originalOverflow = flowEl.style.overflow;

      // Expand to full bounds
      flowEl.style.width = `${width}px`;
      flowEl.style.height = `${height}px`;
      flowEl.style.overflow = "visible";
      flowEl.style.transform = `translate(${-minX + padding}px, ${-minY + padding}px)`;

      try {
        // Small delay for rendering
        await new Promise((r) => setTimeout(r, 100));

        const { toPng } = await import("html-to-image");
        const dataUrl = await toPng(flowEl, {
          backgroundColor:
            document.documentElement.dataset.theme === "dark" ? "#1a1a1a" : "#FAFAFA",
          quality: 1.0,
          pixelRatio: 2,
          width,
          height,
          filter: (node) => {
            if (node.classList?.contains("data-export-hide")) return false;
            if (node.classList?.contains("react-flow__controls")) return false;
            if (node.classList?.contains("react-flow__minimap")) return false;
            if (node.classList?.contains("react-flow__panel")) return false;
            return true;
          },
        });

        const link = document.createElement("a");
        link.download = `nrw-diagram-${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
      } finally {
        // Restore original styles
        flowEl.style.transform = originalTransform;
        flowEl.style.width = originalWidth;
        flowEl.style.height = originalHeight;
        flowEl.style.overflow = originalOverflow;
      }
    } catch (err) {
      console.error("Download failed:", err);
    } finally {
      setExporting(false);
    }
  }, [getNodes, exporting]);

  const handleLayoutVertical = useCallback(() => {
    setLayoutDirection("TB");
    runAutoLayout("LR");
  }, [runAutoLayout]);

  const handleLayoutHorizontal = useCallback(() => {
    setLayoutDirection("LR");
    runAutoLayout("TB");
  }, [runAutoLayout]);

  return (
    <div
      className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-xl shadow-panel border border-border"
      data-export-hide
    >
      <Button
        variant="secondary"
        size="sm"
        onClick={handleLayoutVertical}
        title="Vertical Layout (Top-Bottom)"
        className={layoutDirection === "TB" ? "ring-2 ring-blue-500" : ""}
      >
        {"\u2B07\uFE0F"} Vertical
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={handleLayoutHorizontal}
        title="Horizontal Layout (Left-Right)"
        className={layoutDirection === "LR" ? "ring-2 ring-blue-500" : ""}
      >
        {"\u27A1\uFE0F"} Horizontal
      </Button>

      <div className="w-px h-4 bg-border mx-0.5" />

      <Button
        variant="secondary"
        size="sm"
        onClick={handleDownloadPNG}
        title="Download Full Diagram PNG"
        disabled={exporting}
      >
        {exporting ? "⏳ Exporting..." : "📥 Unduh PNG"}
      </Button>
    </div>
  );
};

export default CanvasToolbar;
