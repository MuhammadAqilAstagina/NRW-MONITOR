import { useState } from "react";
import api from "../../api/axios";
import { Modal, Input, Button } from "../ui";
import { useToast } from "../../context/ToastContext";

const DIRECTION_OPTIONS = [
  { value: "one_way", label: "Satu Arah (A → B)", icon: "→" },
  { value: "two_way", label: "Dua Arah (A ↔ B)", icon: "↔" },
];

export interface EdgeEditTarget {
  id: number;
  label?: string | null;
  capacity?: number | string | null;
  direction?: string;
  fromNode?: { name?: string } | null;
  toNode?: { name?: string } | null;
  source?: string;
  target?: string;
}

type EdgeEditModalProps = {
  edge: EdgeEditTarget;
  onClose: () => void;
  onSaved?: () => void;
  onDelete?: (id: number) => void;
};

const EdgeEditModal = ({ edge, onClose, onSaved, onDelete }: EdgeEditModalProps) => {
  const [label, setLabel] = useState(edge?.label || "");
  const [capacity, setCapacity] = useState<string | number>(edge?.capacity ?? "");
  const [direction, setDirection] = useState(edge?.direction || "one_way");
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const fromName = edge?.fromNode?.name || edge?.source || "?";
  const toName = edge?.toNode?.name || edge?.target || "?";

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/edges/${edge.id}`, {
        label: label || null,
        capacity: capacity !== "" ? Number.parseFloat(String(capacity)) : null,
        direction,
      });
      onSaved?.();
      onClose();
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message?: string };
      showToast("Gagal: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Yakin hapus edge ini?")) return;
    try {
      await api.delete(`/edges/${edge.id}`);
      onDelete?.(edge.id);
      onClose();
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message?: string };
      showToast("Gagal: " + (err.response?.data?.error || err.message), "error");
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Edit Edge" width="sm">
      <div className="text-xs text-text-muted mb-3">
        {fromName} → {toName}
      </div>

      <div className="flex flex-col gap-3">
        <Input
          label="Label (mis. PIPA)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="PIPA"
          autoFocus
        />

        <Input
          label="Kapasitas (L/s)"
          type="number"
          step="any"
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
          placeholder="125"
        />

        <div>
          <div className="text-xs font-semibold text-text-secondary mb-2">Arah Aliran</div>
          <div className="flex gap-2">
            {DIRECTION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDirection(opt.value)}
                className={`flex-1 py-2.5 px-3 rounded-md text-xs font-semibold cursor-pointer transition-all border-2 flex items-center justify-center gap-1.5 ${
                  direction === opt.value
                    ? "border-primary bg-bg-selected text-text-primary"
                    : "border-border bg-bg-card text-text-secondary"
                }`}
              >
                <span className="text-base">{opt.icon}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 pt-3 border-t border-border">
          <Button variant="primary" className="flex-1" onClick={handleSave} disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Hapus
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default EdgeEditModal;
