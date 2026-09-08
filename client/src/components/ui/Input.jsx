export function Input({ label, required, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <div className="flex items-center gap-1 mb-1.5">
          <span className="font-semibold text-xs text-text-secondary">{label}</span>
          {required && <span className="text-error text-[11px]">*</span>}
        </div>
      )}
      <input
        className={`input-base ${error ? 'input-base-error' : ''}`}
        {...props}
      />
      {error && <span className="text-[11px] text-error mt-1 block">{error}</span>}
    </div>
  );
}

export function Select({ label, required, error, children, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <div className="flex items-center gap-1 mb-1.5">
          <span className="font-semibold text-xs text-text-secondary">{label}</span>
          {required && <span className="text-error text-[11px]">*</span>}
        </div>
      )}
      <select
        className={`input-base ${error ? 'input-base-error' : ''}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="text-[11px] text-error mt-1 block">{error}</span>}
    </div>
  );
}

export function Textarea({ label, required, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <div className="flex items-center gap-1 mb-1.5">
          <span className="font-semibold text-xs text-text-secondary">{label}</span>
          {required && <span className="text-error text-[11px]">*</span>}
        </div>
      )}
      <textarea
        className={`input-base resize-vertical ${error ? 'input-base-error' : ''}`}
        {...props}
      />
      {error && <span className="text-[11px] text-error mt-1 block">{error}</span>}
    </div>
  );
}

export function Label({ children, className = '' }) {
  return (
    <div className={`text-[10px] font-semibold text-text-muted mb-1 ${className}`}>
      {children}
    </div>
  );
}
