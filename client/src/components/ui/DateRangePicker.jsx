import { useState } from 'react';

export default function DateRangePicker({ startDate, endDate, onStartChange, onEndChange }) {
  return (
    <div className="flex items-center gap-2">
      <div>
        <label className="text-[10px] font-semibold text-text-muted">From</label>
        <input
          type="date"
          value={startDate || ''}
          onChange={(e) => onStartChange(e.target.value)}
          className="input-base text-xs"
        />
      </div>
      <div>
        <label className="text-[10px] font-semibold text-text-muted">To</label>
        <input
          type="date"
          value={endDate || ''}
          onChange={(e) => onEndChange(e.target.value)}
          className="input-base text-xs"
        />
      </div>
    </div>
  );
}
