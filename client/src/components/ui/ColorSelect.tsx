import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type CSSProperties,
  type ReactNode,
} from "react";

export interface ColorOption {
  id: number | string;
  label: string;
  color?: string;
  icon?: string;
  code?: string;
}

type ColorSelectProps = {
  label?: ReactNode;
  required?: boolean;
  options?: ColorOption[];
  value?: number | string | null;
  onChange: (id: number | string) => void;
  placeholder?: string;
  error?: ReactNode;
  className?: string;
};

const ColorSelect = ({
  label,
  required,
  options = [],
  value,
  onChange,
  placeholder = "-- Pilih --",
  error,
  className = "",
}: ColorSelectProps) => {
  const [open, setOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => String(o.id) === String(value));

  const close = useCallback(() => {
    setOpen(false);
    setHighlightIdx(-1);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open, close]);

  useEffect(() => {
    if (open && highlightIdx >= 0 && listRef.current) {
      const items = listRef.current.children;
      if (items[highlightIdx]) items[highlightIdx].scrollIntoView({ block: "nearest" });
    }
  }, [open, highlightIdx]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setOpen(true);
        setHighlightIdx(0);
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightIdx((i) => Math.min(i + 1, options.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightIdx((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (highlightIdx >= 0) {
          onChange(options[highlightIdx].id);
          close();
        }
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      default:
        break;
    }
  };

  const handleSelect = (optionId: number | string) => {
    onChange(optionId);
    close();
  };

  const renderSwatch = (option: ColorOption, size = "sm") => {
    const cls = size === "sm" ? "w-3 h-3" : "w-4 h-4";
    if (option.color) {
      return (
        <span
          className={`${cls} rounded-full flex-shrink-0`}
          style={{ background: option.color }}
        />
      );
    }
    if (option.icon) {
      return (
        <span
          className={`${cls} flex-shrink-0 flex items-center justify-center text-sm leading-none`}
        >
          {option.icon}
        </span>
      );
    }
    return <span className={`${cls} rounded-full flex-shrink-0 bg-bg-badge`} />;
  };

  return (
    <div className={className}>
      {label && (
        <div className="flex items-center gap-1 mb-1.5">
          <span className="font-semibold text-xs text-text-secondary">{label}</span>
          {required && <span className="text-error text-[11px]">*</span>}
        </div>
      )}
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          onKeyDown={handleKeyDown}
          className={`w-full flex items-center gap-2 px-3 py-2 border rounded-md text-sm bg-bg-input text-text-primary outline-none transition-colors text-left cursor-pointer ${error ? "border-error" : "border-border"} ${open ? "ring-2 border-primary" : ""}`}
          style={
            open
              ? ({
                  "--tw-ring-color": "color-mix(in srgb, var(--color-accent) 30%, transparent)",
                } as CSSProperties)
              : undefined
          }
        >
          {selected ? (
            <>
              {renderSwatch(selected)}
              {selected.code && <span className="text-text-muted text-xs">[{selected.code}]</span>}
              <span className="text-sm">{selected.label}</span>
            </>
          ) : (
            <span className="text-sm text-text-muted">{placeholder}</span>
          )}
          <span className="ml-auto text-text-faint text-[10px]">{open ? "\u25B2" : "\u25BC"}</span>
        </button>
        {open && (
          <div
            ref={listRef}
            className="absolute z-50 w-full mt-1 bg-bg-card border border-border rounded-lg shadow-panel overflow-hidden max-h-60 overflow-y-auto"
          >
            {options.map((option, idx) => {
              const isSelected = String(option.id) === String(value);
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelect(option.id)}
                  onMouseEnter={() => setHighlightIdx(idx)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm cursor-pointer border-none transition-colors ${
                    isSelected
                      ? "bg-primary/10 text-primary font-semibold"
                      : idx === highlightIdx
                        ? "bg-bg-hover"
                        : "bg-transparent text-text-primary hover:bg-bg-hover"
                  }`}
                >
                  {renderSwatch(option)}
                  {option.code && <span className="text-text-muted text-xs">[{option.code}]</span>}
                  <span className="text-sm">{option.label}</span>
                  {isSelected && <span className="ml-auto text-primary text-xs">{"\u2713"}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {error && <span className="text-[11px] text-error mt-1 block">{error}</span>}
    </div>
  );
};

export default ColorSelect;
