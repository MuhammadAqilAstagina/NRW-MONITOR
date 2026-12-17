import { useEffect, useState } from "react";
import api from "../../api/axios";
import { Button, Input, Modal } from "../ui";
import { useToast } from "../../context/ToastContext";
import type { ReadingPayload } from "../../hooks/useReadings";
import type { NodeSensorData } from "../../hooks/useNodes";

type Props = { node: { id: number; name: string; lps?: number; sensors?: NodeSensorData[] }; isOpen: boolean; onClose: () => void; onSaved?: () => void };
const fields: Array<keyof ReadingPayload> = ["produksi", "distribusi", "billed", "debitAir", "pemakaian"];

const ReadingFormModal = ({ node, isOpen, onClose, onSaved }: Props) => {
  const [values, setValues] = useState<ReadingPayload>({});
  const [apiDebit, setApiDebit] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const debitLocked = apiDebit != null;
  useEffect(() => {
    if (!isOpen) return;
    api.get(`/nodes/${node.id}`).then((response) => {
      const freshNode = response.data as { lps?: number; sensors?: NodeSensorData[]; reading?: ReadingPayload };
      const apiSensor = freshNode.sensors?.find((sensor) => sensor.unit?.toLowerCase() === "l/s" || /flow|debit/i.test(sensor.instrument));
      setApiDebit(apiSensor?.value ?? (freshNode.lps != null && freshNode.lps > 0 ? freshNode.lps : null));
      setValues(freshNode.reading ?? {});
    }).catch(() => {
      const apiSensor = node.sensors?.find((sensor) => sensor.unit?.toLowerCase() === "l/s" || /flow|debit/i.test(sensor.instrument));
      setApiDebit(apiSensor?.value ?? (node.lps != null && node.lps > 0 ? node.lps : null));
      setValues({});
    });
  }, [isOpen, node.id, node.lps, node.sensors]);
  async function save() {
    setSaving(true);
    try {
      await api.put(`/readings/${node.id}`, { ...values, ...(debitLocked ? { debitAir: apiDebit } : {}) });
      showToast("Reading tersimpan", "success");
      onSaved?.();
    } catch (error) {
      const responseError = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
      showToast(responseError.response?.data?.error || responseError.response?.data?.message || responseError.message || "Gagal menyimpan reading", "error");
    }
    finally { setSaving(false); }
  }
  return <Modal isOpen={isOpen} onClose={onClose} title={`Input Reading — ${node.name}`} subtitle="Nilai debit dalam L/s" >
    <div className="grid grid-cols-2 gap-3">{fields.map((field) => {
      const locked = field === "debitAir" && debitLocked;
      return <Input key={field} type="number" min="0" step="0.01" label={locked ? "debitAir (API)" : field} value={locked ? apiDebit : values[field] ?? ""} disabled={locked} onChange={(e) => setValues((current) => ({ ...current, [field]: e.target.value === "" ? undefined : Number(e.target.value) }))} />;
    })}</div>
    {debitLocked && <p className="text-[11px] text-text-muted mt-3">🔒 Debit air terkunci karena tersedia dari API/SCADA.</p>}
    <div className="flex justify-end gap-2 mt-5"><Button variant="secondary" onClick={onClose}>Tutup</Button><Button onClick={save} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button></div>
  </Modal>;
};
export default ReadingFormModal;
