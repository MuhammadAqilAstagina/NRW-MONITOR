import { useState, useCallback } from "react";
import { toPng } from "html-to-image";
import { Button } from "../ui";

export default function CanvasToolbar({ fitView, runAutoLayout }) {
  const [layoutDirection, setLayoutDirection] = useState("TB");

  const handleDownloadPNG = useCallback(async () => {
    try {
      const flowEl = document.querySelector(".react-flow");
      if (!flowEl) return;
      await fitView({ padding: 0.2, duration: 200 });
      await new Promise((r) => setTimeout(r, 300));
      const dataUrl = await toPng(flowEl, {
        backgroundColor: "#FAFAFA",
        quality: 1.0,
        pixelRatio: 3,
        filter: (node) => {
          if (node.classList?.contains("data-export-hide")) return false;
          if (node.classList?.contains("react-flow__controls")) return false;
          if (node.classList?.contains("react-flow__minimap")) return false;
          if (node.classList?.contains("react-flow__panel")) return false;
          return true;
        },
      });
      const link = document.createElement("a");
      link.download = "nrw-diagram-" + Date.now() + ".png";
      link.href = dataUrl;
      link.click();
    } catch (err) { console.error("Download failed:", err); }
  }, [fitView]);

  const handleLayoutVertical = useCallback(() => {
    setLayoutDirection("TB");
    runAutoLayout("TB");
  }, [runAutoLayout]);

  const handleLayoutHorizontal = useCallback(() => {
    setLayoutDirection("LR");
    runAutoLayout("LR");
  }, [runAutoLayout]);

  return (
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-xl shadow-panel border border-border" data-export-hide>
      <Button variant="secondary" size="sm" onClick={handleLayoutVertical} title="Vertical Layout (Top-Bottom)" className={layoutDirection === "TB" ? "ring-2 ring-blue-500" : ""}>
        {"\u2B07\uFE0F"} Vertical
      </Button>
      <Button variant="secondary" size="sm" onClick={handleLayoutHorizontal} title="Horizontal Layout (Left-Right)" className={layoutDirection === "LR" ? "ring-2 ring-blue-500" : ""}>
        {"\u27A1\uFE0F"} Horizontal
      </Button>

      <div className="w-px h-4 bg-border mx-0.5" />

      <Button variant="secondary" size="sm" onClick={handleDownloadPNG} title="Download PNG">
        {"\uD83D\uDCF7"} PNG
      </Button>
    </div>
  );
}
