import { useState, useCallback } from "react";
import { getNodesBounds, getViewportForBounds, type Node } from "@xyflow/react";
import { Button } from "../ui";

type CanvasToolbarProps = {
  runAutoLayout: (direction: string) => void;
  getNodes?: () => Node[];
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
      const viewportEl = document.querySelector<HTMLElement>(".react-flow__viewport");
      if (!flowEl || !viewportEl) {
        setExporting(false);
        return;
      }

      // Get all nodes bounds for full capture
      const nodes = getNodes ? getNodes() : [];

      if (nodes.length === 0) {
        setExporting(false);
        return;
      }

      const bounds = getNodesBounds(nodes);
      const padding = 80;
      const width = Math.ceil(bounds.width + padding * 2);
      const height = Math.ceil(bounds.height + padding * 2);
      const viewport = getViewportForBounds(bounds, width, height, 0.1, 2, 0.15);

      try {
        // Small delay for rendering
        await new Promise((r) => setTimeout(r, 100));

        const { toPng } = await import("html-to-image");
        const dataUrl = await toPng(viewportEl, {
          backgroundColor:
            document.documentElement.dataset.theme === "dark" ? "#1a1a1a" : "#FAFAFA",
          quality: 1.0,
          pixelRatio: 2,
          width,
          height,
          style: {
            width: `${width}px`,
            height: `${height}px`,
            transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
            transformOrigin: "0 0",
          },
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
