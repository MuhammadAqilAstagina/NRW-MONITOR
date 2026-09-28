import { useNavigate } from "react-router-dom";

const cards = [
  {
    label: "Node Types",
    desc: "Kelola tipe node (sumber, distribusi, konsumen)",
    icon: "🏷️",
    path: "/dashboard/master-data/node-types",
  },
  {
    label: "Meter Types",
    desc: "Kelola tipe meter dan kalibrasi",
    icon: "📏",
    path: "/dashboard/master-data/meter-types",
  },
  {
    label: "Topology",
    desc: "Kelola koneksi antar node (pipa)",
    icon: "🔗",
    path: "/dashboard/master-data/topology",
  },
];

const MasterDataHub = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg-body p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-text-primary">Master Data</h1>
            <p className="text-xs text-text-muted mt-1">
              Kelola data referensi dan konfigurasi sistem
            </p>
          </div>
          <button
            onClick={() => navigate("/dashboard")}
            className="px-3 py-1.5 text-xs font-semibold bg-bg-card border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
          >
            ← Kembali ke Dashboard
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {cards.map((card) => (
            <button
              key={card.path}
              onClick={() => navigate(card.path)}
              className="flex items-start gap-4 p-5 bg-bg-card rounded-xl border border-border hover:border-primary/50 hover:shadow-md transition-all cursor-pointer text-left group"
            >
              <span className="text-3xl mt-0.5 group-hover:scale-110 transition-transform">
                {card.icon}
              </span>
              <div>
                <div className="text-sm font-bold text-text-primary group-hover:text-primary transition-colors">
                  {card.label}
                </div>
                <div className="text-[11px] text-text-muted mt-1 leading-relaxed">{card.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MasterDataHub;
