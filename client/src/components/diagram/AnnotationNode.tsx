import { memo, type KeyboardEvent } from "react";

export type AnnotationNodeData = {
  width?: number;
  height?: number;
  color?: string;
  onClick?: () => void;
};

const AnnotationNode = ({ data, selected }: { data: AnnotationNodeData; selected?: boolean }) => {
  const { width = 200, height = 100, color = "#FFE082", onClick } = data;

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      style={{
        width,
        height,
        background: `${color}40`,
        border: `2px ${selected ? "solid var(--text-primary)" : "dashed var(--text-muted)"}`,
        borderRadius: 6,
        cursor: "default",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 10,
        color: "var(--text-secondary)",
        transition: "border-color 0.2s",
      }}
    >
      Anotasi
    </button>
  );
};

export default memo(AnnotationNode);
