import { useState, useEffect, type FormEvent } from "react";
import api from "../../api/axios";
import { Modal, Input, Button, ColorSelect } from "../ui";
import type { NodeData } from "../../hooks/useNodes";
import type { NodeType } from "../../hooks/useNodeTypes";
import type { MeterType } from "../../hooks/useMeterTypes";

interface NodeFormState {
  nodeId: string;
  name: string;
  typeId: string | number;
  zoneId: string | number;
  sr: string | number | null;
  maxFlowMeter: string | number | null;
  meterTypeId: string | number;
  meterTypeValue: string | number | null;
  scadaCode: string;
  dataMode: string;
}

interface NodeFormModalProps {
  node?: (NodeData & { dataMode?: string }) | null;
  nodeTypes: NodeType[];
  meterTypes?: MeterType[];
  activeZoneId?: string;
  isFirstNodeInZone?: boolean;
  onClose: () => void;
  onSave: () => void;
}

const defaultForm: NodeFormState = {
  nodeId: "",
  name: "",
  typeId: "",
  zoneId: "",
  sr: "",
  maxFlowMeter: "",
  meterTypeId: "",
  meterTypeValue: "",
  scadaCode: "",
  dataMode: "AUTO",
};

const NodeFormModal = ({
  node,
  nodeTypes,
  meterTypes = [],
  activeZoneId,
  isFirstNodeInZone = false,
  onClose,
  onSave,
}: NodeFormModalProps) => {
  const [form, setForm] = useState(defaultForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isEdit = !!node;

  const [step, setStep] = useState(1);
  const [newNodeId, setNewNodeId] = useState<number | null>(null);
  const [availableNodes, setAvailableNodes] = useState<NodeData[]>([]);
  const [targetNodeId, setTargetNodeId] = useState<number | null>(null);
  const [edgeLabel, setEdgeLabel] = useState("");
  const [edgeCapacity, setEdgeCapacity] = useState("");
  const [loadingNodes, setLoadingNodes] = useState(false);

  useEffect(() => {
    if (node) {
      setForm({
        nodeId: node.nodeId || "",
        name: node.name || "",
        typeId: node.typeId || "",
        zoneId: node.zoneId || activeZoneId || "",
        sr: node.sr ?? "",
        maxFlowMeter: node.maxFlowMeter ?? "",
        meterTypeId: node.meterTypeId || "",
        meterTypeValue: node.meterTypeValue ?? "",
        scadaCode: node.scadaCode || "",
        dataMode: node.dataMode || "AUTO",
      });
    } else {
      setForm({ ...defaultForm, zoneId: activeZoneId || "" });
    }
  }, [node, activeZoneId]);

  useEffect(() => {
    if (step === 2 && activeZoneId) {
      setLoadingNodes(true);
      api
        .get<NodeData[]>("/nodes?zoneId=" + activeZoneId)
        .then((res) => setAvailableNodes(res.data))
        .catch(() => {})
        .finally(() => setLoadingNodes(false));
    }
  }, [step, activeZoneId]);

  const handleChange = (field: string, value: string | number) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: "" }));
    setServerError("");
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.nodeId.trim()) e.nodeId = "Node ID harus diisi";
    if (!form.name.trim()) e.name = "Nama harus diisi";
    if (!form.typeId) e.typeId = "Pilih tipe node";
    if (form.sr !== "" && form.sr !== null && Number.isNaN(Number.parseFloat(String(form.sr))))
      e.sr = "Harus berupa angka";
    if (
      form.maxFlowMeter !== "" &&
      form.maxFlowMeter !== null &&
      Number.isNaN(Number.parseFloat(String(form.maxFlowMeter)))
    )
      e.maxFlowMeter = "Harus berupa angka";
    if (
      form.meterTypeValue !== "" &&
      form.meterTypeValue !== null &&
      Number.isNaN(Number.parseFloat(String(form.meterTypeValue)))
    )
      e.meterTypeValue = "Harus berupa angka";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        zoneId: activeZoneId || null,
        meterTypeId: form.meterTypeId || null,
        meterTypeValue:
          form.meterTypeValue !== "" && form.meterTypeValue !== null
            ? Number.parseFloat(String(form.meterTypeValue))
            : null,
      };
      if (isEdit && node) {
        await api.put("/nodes/" + node.id, payload);
        onSave();
        onClose();
      } else {
        const res = await api.post<{ id: number }>("/nodes", payload);
        if (isFirstNodeInZone) {
          onSave();
          onClose();
        } else {
          setNewNodeId(res.data.id);
          setStep(2);
        }
      }
    } catch (error) {
      const err = error as { response?: { data?: { error?: string } }; message: string };
      setServerError(err.response?.data?.error || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConnect = async () => {
    if (!targetNodeId) {
      setServerError("Pilih node tujuan");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/edges", {
        fromNodeId: newNodeId,
        toNodeId: targetNodeId,
        label: edgeLabel || null,
        capacity: edgeCapacity ? Number.parseFloat(edgeCapacity) : null,
        direction: "one_way",
      });
      const targetNode = availableNodes.find((n) => n.id === targetNodeId);
      if (targetNode) {
        await api.put("/nodes/" + newNodeId + "/position", {
          posX: (targetNode.posX || 0) + 220,
          posY: targetNode.posY || 0,
        });
      }
      onSave();
      onClose();
    } catch (error) {
      const err = error as { response?: { data?: { error?: string } }; message: string };
      setServerError(err.response?.data?.error || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkipConnect = () => {
    onSave();
    onClose();
  };

  const handleDelete = async () => {
    if (!node) return;
    if (!confirm("Yakin ingin menghapus node ini?")) return;
    try {
      await api.delete("/nodes/" + node.id);
      onSave();
      onClose();
    } catch (error) {
      const err = error as { message: string };
      setServerError(err.message);
    }
  };

  const stepLabels: Record<number, string> = {
    1: "Tambah Node Baru",
    2: "Pilih Koneksi",
    3: "Detail Koneksi",
  };
  const title = isEdit ? "Edit Node" : stepLabels[step];

  const submitLabel = isEdit ? "Simpan" : isFirstNodeInZone ? "Tambah" : "Berikutnya";

  return (
    <Modal isOpen={true} onClose={onClose} title={title} width="sm">
      {serverError && (
        <div className="mb-4 p-3 bg-error-light border border-error/30 rounded-md text-xs text-error">
          {serverError}
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <Input
            label="Node ID"
            required
            value={form.nodeId}
            onChange={(e) => handleChange("nodeId", e.target.value)}
            placeholder="mis. RS-001"
            error={errors.nodeId}
          />
          <Input
            label="Nama Node"
            required
            value={form.name}
            onChange={(e) => handleChange("name", e.target.value)}
            placeholder="Masukkan nama node"
            error={errors.name}
          />

          <ColorSelect
            label="Tipe Node"
            required
            options={nodeTypes.map((t) => ({
              id: t.id,
              label: t.name,
              code: t.code,
              color: t.color,
            }))}
            value={form.typeId}
            onChange={(v) => handleChange("typeId", v)}
            error={errors.typeId}
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <ColorSelect
                label="Tipe Meter"
                options={meterTypes.map((m) => ({
                  id: m.id,
                  label: m.name,
                  code: m.code,
                  icon: m.icon,
                }))}
                value={form.meterTypeId}
                onChange={(v) => handleChange("meterTypeId", v)}
                placeholder="-- Pilih --"
              />
              {form.meterTypeId && (
                <button
                  type="button"
                  onClick={() => handleChange("meterTypeId", "")}
                  className="absolute right-2 top-[26px] w-5 h-5 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold hover:bg-red-600 cursor-pointer z-10"
                  title="Hapus pilihan tipe meter"
                >
                  ✕
                </button>
              )}
            </div>
            {form.meterTypeId && (
              <Input
                label="Value Meter"
                type="number"
                step="0.01"
                value={form.meterTypeValue ?? ""}
                onChange={(e) => handleChange("meterTypeValue", e.target.value)}
                placeholder="0.00"
                error={errors.meterTypeValue}
              />
            )}
          </div>

          <Input
            label="Debit (L/s)"
            type="number"
            step="0.01"
            value={form.maxFlowMeter ?? ""}
            onChange={(e) => handleChange("maxFlowMeter", e.target.value)}
            placeholder="0.00"
            error={errors.maxFlowMeter}
          />
          <Input
            label="Jumlah SR"
            type="number"
            value={form.sr ?? ""}
            onChange={(e) => handleChange("sr", e.target.value)}
            placeholder="0"
            error={errors.sr}
          />
          <Input
            label="Kode Scada"
            value={form.scadaCode}
            onChange={(e) => handleChange("scadaCode", e.target.value)}
            placeholder="mis. 70033"
          />

          <div>
            <label
              htmlFor="node-data-mode"
              className="text-[10px] font-semibold text-text-muted mb-1 block"
            >
              Data Mode
            </label>
            <select
              id="node-data-mode"
              value={form.dataMode}
              onChange={(e) => handleChange("dataMode", e.target.value)}
              className="input-base text-xs w-full"
            >
              <option value="AUTO">AUTO</option>
              <option value="HYBRID">HYBRID</option>
              <option value="MANUAL">MANUAL</option>
            </select>
          </div>

          <div className="flex gap-2 pt-3 border-t border-border">
            <Button type="submit" variant="primary" className="flex-1" disabled={submitting}>
              {submitting ? "Menyimpan..." : submitLabel}
            </Button>
            {isEdit && (
              <Button type="button" variant="danger" onClick={handleDelete}>
                Hapus
              </Button>
            )}
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
          </div>
        </form>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-text-muted">
            Node <strong>{form.name || newNodeId}</strong> berhasil ditambahkan. Sambungkan ke node
            lain?
          </p>
          {loadingNodes ? (
            <div className="text-center py-4 text-text-muted text-xs">Memuat node...</div>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-[30vh] overflow-y-auto">
              {availableNodes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    setTargetNodeId(n.id);
                    setStep(3);
                  }}
                  className="w-full text-left p-2.5 rounded-lg border border-border-light hover:bg-bg-hover flex items-center gap-2.5 transition-colors bg-bg-card cursor-pointer"
                >
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ background: n.type?.color || "#ccc" }}
                  />
                  <span className="text-xs text-text-primary">
                    [{n.type?.code}] {n.name}
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2 pt-2 border-t border-border">
            <Button variant="secondary" className="flex-1" onClick={handleSkipConnect}>
              Tanpa sambungan
            </Button>
            <Button variant="ghost" onClick={() => setStep(1)}>
              Kembali
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-bg-badge border border-border">
            <span
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{
                background: form.typeId
                  ? nodeTypes.find((t) => String(t.id) === String(form.typeId))?.color || "#ccc"
                  : "#ccc",
              }}
            />
            <span className="text-xs text-text-primary">{form.name || newNodeId}</span>
            <span className="text-text-faint mx-1">{"→"}</span>
            <span
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{
                background:
                  availableNodes.find((n) => n.id === targetNodeId)?.type?.color || "#ccc",
              }}
            />
            <span className="text-xs text-text-primary">
              {availableNodes.find((n) => n.id === targetNodeId)?.name || ""}
            </span>
          </div>

          <Input
            label="Label Edge (opsional)"
            value={edgeLabel}
            onChange={(e) => setEdgeLabel(e.target.value)}
            placeholder="mis. Distribusi Utama"
          />
          <Input
            label="Kapasitas (L/s)"
            type="number"
            step="0.01"
            value={edgeCapacity}
            onChange={(e) => setEdgeCapacity(e.target.value)}
            placeholder="0.00"
          />

          <div className="flex gap-2 pt-2 border-t border-border">
            <Button
              variant="primary"
              className="flex-1"
              onClick={handleConnect}
              disabled={submitting}
            >
              {submitting ? "Menyambungkan..." : "Sambungkan"}
            </Button>
            <Button variant="secondary" onClick={handleSkipConnect}>
              Lewati
            </Button>
            <Button variant="ghost" onClick={() => setStep(2)}>
              Kembali
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default NodeFormModal;
