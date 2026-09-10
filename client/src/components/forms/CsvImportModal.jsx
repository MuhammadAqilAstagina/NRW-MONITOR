import { useState, useRef } from 'react';
import api from '../../api/axios';
import { Modal, Button } from '../ui';
import { useToast } from '../../context/ToastContext';

export default function CsvImportModal({ onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);
  const { showToast } = useToast();

  async function handleFileChange(e) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!selected.name.endsWith('.csv')) {
      showToast('File harus berformat .csv', 'warning');
      return;
    }
    setFile(selected);
    setResult(null);

    const text = await selected.text();
    const lines = text.split('\n').slice(0, 6);
    const headers = lines[0]?.split(',').map((h) => h.trim()) || [];
    const rows = lines.slice(1).filter((l) => l.trim()).map((line) => {
      const values = line.split(',');
      return headers.reduce((obj, h, i) => { obj[h] = values[i]?.trim() || ''; return obj; }, {});
    });
    setPreview(rows);
  }

  async function handleImport() {
    if (!file) return;
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/import/nodes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
      showToast(`Import selesai: ${res.data.created} dibuat, ${res.data.skipped} dilewati`, 'success');
      if (res.data.created > 0) onImported?.();
    } catch (e) {
      showToast('Gagal import: ' + (e.response?.data?.error || e.message), 'error');
    } finally {
      setImporting(false);
    }
  }

  return (
    <Modal isOpen={true} onClose={onClose} title="Import Nodes dari CSV" width="lg">
      <div className="flex flex-col gap-4">
        <div className="text-xs text-text-muted">
          <p className="mb-1"><strong>Format kolom wajib:</strong> nodeId, name, typeId</p>
          <p className="mb-1"><strong>Kolom opsional:</strong> zoneId, zoneCode, sr, flowMeter, scadaCode, typeCode</p>
          <p>Contoh: <code>NODE-001,Intake Cikalong,1,,0,12.5,SCADA-001</code></p>
        </div>

        <div
          role="button"
          tabIndex={0}
          className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click(); } }}
        >
          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
          {file ? (
            <div>
              <p className="text-sm font-semibold text-text-primary">{file.name}</p>
              <p className="text-xs text-text-muted">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
          ) : (
            <p className="text-sm text-text-muted">Klik untuk pilih file CSV</p>
          )}
        </div>

        {preview.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-text-secondary mb-2">Preview (5 baris pertama)</h4>
            <div className="overflow-x-auto max-h-40 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border">
                    {Object.keys(preview[0]).map((h) => (
                      <th key={h} className="px-2 py-1 text-left text-text-muted font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                {preview.map((row, i) => (
                  <tr key={row.nodeId || `row-${i}`} className="border-b border-border-light">
                    {Object.values(row).map((v, j) => (
                      <td key={`${row.nodeId || i}-${j}`} className="px-2 py-1 text-text-primary">{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {result && (
          <div className={`p-3 rounded-lg text-xs ${result.errors?.length > 0 ? 'bg-yellow-50 border border-yellow-200' : 'bg-green-50 border border-green-200'}`}>
            <p className="font-semibold mb-1">Total: {result.total} | Dibuat: {result.created} | Dilewati: {result.skipped}</p>
            {result.errors?.length > 0 && (
              <div className="mt-2 max-h-24 overflow-y-auto">
                {result.errors.map((e) => (
                  <p key={`err-${e.row}`} className="text-red-600">Baris {e.row}: {e.message}</p>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2 justify-end pt-2 border-t border-border">
          <Button variant="ghost" onClick={onClose}>Tutup</Button>
          <Button variant="primary" onClick={handleImport} disabled={!file || importing}>
            {importing ? 'Mengimport...' : 'Import'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
