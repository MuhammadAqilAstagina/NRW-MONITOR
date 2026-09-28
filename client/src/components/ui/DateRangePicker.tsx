type DateRangePickerProps = {
  startDate?: string | null;
  endDate?: string | null;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
};

const DateRangePicker = ({
  startDate,
  endDate,
  onStartChange,
  onEndChange,
}: DateRangePickerProps) => {
  const fromId = "drp-from";
  const toId = "drp-to";
  return (
    <div className="flex items-center gap-2">
      <div>
        <label htmlFor={fromId} className="text-[10px] font-semibold text-text-muted">
          From
        </label>
        <input
          id={fromId}
          type="date"
          value={startDate || ""}
          onChange={(e) => onStartChange(e.target.value)}
          className="input-base text-xs"
        />
      </div>
      <div>
        <label htmlFor={toId} className="text-[10px] font-semibold text-text-muted">
          To
        </label>
        <input
          id={toId}
          type="date"
          value={endDate || ""}
          onChange={(e) => onEndChange(e.target.value)}
          className="input-base text-xs"
        />
      </div>
    </div>
  );
};

export default DateRangePicker;
