export function Tabs({ tabs, activeTab, onTabChange, className = "" }) {
  return (
    <div className={`flex border-b border-border ${className}`} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={activeTab === tab.id}
          aria-controls={tab.id ? `tabpanel-${tab.id}` : undefined}
          onClick={() => onTabChange(tab.id)}
          className={`flex-1 px-3 py-2.5 border-none text-xs font-semibold cursor-pointer transition-all border-b-2 ${
            activeTab === tab.id
              ? "text-primary border-primary"
              : "bg-transparent text-text-secondary border-transparent hover:bg-bg-hover"
          }`}
          style={
            activeTab === tab.id
              ? { background: "color-mix(in srgb, var(--color-accent) 10%, transparent)" }
              : {}
          }
        >
          {tab.icon && <span className="mr-1.5">{tab.icon}</span>}
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({ active, children, id }) {
  return (
    <div
      role="tabpanel"
      id={id ? `tabpanel-${id}` : undefined}
      hidden={!active}
      style={{ display: active ? "block" : "none" }}
    >
      {children}
    </div>
  );
}
