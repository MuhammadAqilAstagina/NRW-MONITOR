import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Modal, Input, Select, Button, Tabs, TabPanel } from '../ui';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = ['Produksi', 'Distribusi', 'Interkoneksi', 'DMA', 'Lainnya'];

export default function MasterManagementModal({ onClose, onSaved }) {
  const [activeTab, setActiveTab] = useState('nodeTypes');
  const [nodeTypes, setNodeTypes] = useState([]);
  const [meterTypes, setMeterTypes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [ntRes, mtRes] = await Promise.all([api.get('/node-types'), api.get('/meter-types')]);
      setNodeTypes(ntRes.data);
      setMeterTypes(mtRes.data);
    } catch (e) { setError(e.message); }
  }

  function openAdd() { setEditing(null); setShowForm(true); setError(''); }
  function openEdit(item) { setEditing(item); setShowForm(true); setError(''); }
  function closeForm() { setShowForm(false); setEditing(null); setError(''); }

  async function handleDelete(id, type) {
    if (!confirm('Yakin hapus item ini?')) return;
    try {
      await api.delete(`/${type}/${id}`);
      if (type === 'node-types') setNodeTypes((p) => p.filter((t) => t.id !== id));
      else setMeterTypes((p) => p.filter((t) => t.id !== id));
      onSaved?.();
    } catch (e) { showToast('Gagal hapus: ' + (e.response?.data?.error || e.message), 'error'); }
  }

  const tabs = [
    { id: 'nodeTypes', label: 'Tipe Node', icon: '🔵' },
    { id: 'meterTypes', label: 'Tipe Meter', icon: '🔧' },
  ];

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Kelola Data Master"
      width="lg"
    >
      <Tabs tabs={tabs} activeTab={activeTab} onTabChange={(id) => { setActiveTab(id); closeForm(); }} />

      <div className="mt-4 max-h-[50vh] overflow-y-auto">
        {error && (
          <div className="p-3 bg-error-light border border-error/30 rounded-md text-xs text-error mb-3">
            {error}
          </div>
        )}

        <TabPanel active={activeTab === 'nodeTypes'}>
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm font-semibold text-text-primary">{nodeTypes.length} Tipe Node</span>
            <Button variant="primary" size="sm" onClick={openAdd}>+ Tambah</Button>
          </div>

          {showForm && activeTab === 'nodeTypes' && (
            <NodeTypeForm item={editing} onError={setError} onSaved={(d) => { setNodeTypes(d); closeForm(); onSaved?.(); }} onCancel={closeForm} />
          )}

          <div className="flex flex-col gap-2">
            {nodeTypes.map((t) => (
              <div key={t.id} className={`flex items-center gap-2.5 p-3 rounded-xl bg-bg-card shadow-card ${editing?.id === t.id ? 'border-2 border-warning bg-warning/5' : 'border border-border-light'}`}>
                <div className="w-4 h-4 rounded-md flex-shrink-0" style={{ background: t.color }} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-text-primary">[{t.code}] {t.name}</div>
                  <div className="text-[10px] text-text-muted">{t.category || '-'} {t.description ? `• ${t.description}` : ''}</div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => openEdit(t)}>✎</Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(t.id, 'node-types')} className="text-error hover:bg-error-light">✕</Button>
              </div>
            ))}
          </div>
        </TabPanel>

        <TabPanel active={activeTab === 'meterTypes'}>
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm font-semibold text-text-primary">{meterTypes.length} Tipe Meter</span>
            <Button variant="primary" size="sm" onClick={openAdd}>+ Tambah</Button>
          </div>

          {showForm && activeTab === 'meterTypes' && (
            <MeterTypeForm item={editing} onError={setError} onSaved={(d) => { setMeterTypes(d); closeForm(); onSaved?.(); }} onCancel={closeForm} />
          )}

          <div className="flex flex-col gap-2">
            {meterTypes.map((m) => (
              <div key={m.id} className="flex items-center gap-2.5 p-3 rounded-xl bg-bg-card shadow-card border border-border-light">
                <span className="text-lg flex-shrink-0">{m.icon || '📊'}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-text-primary">[{m.code}] {m.name}</div>
                  <div className="text-[10px] text-text-muted">{m.category || '-'} {m.description ? `• ${m.description}` : ''}</div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => openEdit(m)}>✎</Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(m.id, 'meter-types')} className="text-error hover:bg-error-light">✕</Button>
              </div>
            ))}
          </div>
        </TabPanel>
      </div>
    </Modal>
  );
}

function NodeTypeForm({ item, onError, onSaved, onCancel }) {
  const [form, setForm] = useState({ code: '', name: '', color: '#1976D2', category: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (item) setForm({ code: item.code || '', name: item.name || '', color: item.color || '#1976D2', category: item.category || '', description: item.description || '' });
  }, [item]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) { onError('Code & Nama harus diisi'); return; }
    setSubmitting(true);
    try {
      item ? await api.put(`/node-types/${item.id}`, form) : await api.post('/node-types', form);
      const listRes = await api.get('/node-types');
      onSaved(listRes.data);
    } catch (e) { onError(e.response?.data?.error || e.message); }
    finally { setSubmitting(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-bg-badge rounded-lg p-3.5 mb-3 border border-border">
      <div className="grid grid-cols-3 gap-2.5 mb-2.5">
        <Input label="Code *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="mis. RS" />
        <div className="col-span-2">
          <Input label="Nama *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ready Scada" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2.5 mb-2.5">
        <div>
          <label htmlFor="nodeTypeColor" className="text-[10px] font-semibold text-text-muted mb-1 block">Warna</label>
          <input id="nodeTypeColor" type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="w-full h-8 p-1 border border-border rounded-md cursor-pointer" />
        </div>
        <div className="col-span-2">
          <Select label="Kategori" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option value="">--</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>
      </div>
      <Input label="Deskripsi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Opsional" />
      <div className="flex gap-1.5 mt-3">
        <Button type="submit" variant="primary" className="flex-1" disabled={submitting}>
          {submitting ? '...' : (item ? 'Simpan' : 'Tambah')}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>Batal</Button>
      </div>
    </form>
  );
}

function MeterTypeForm({ item, onError, onSaved, onCancel }) {
  const [form, setForm] = useState({ code: '', name: '', icon: '📊', category: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (item) setForm({ code: item.code || '', name: item.name || '', icon: item.icon || '📊', category: item.category || '', description: item.description || '' });
  }, [item]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) { onError('Code & Nama harus diisi'); return; }
    setSubmitting(true);
    try {
      item ? await api.put(`/meter-types/${item.id}`, form) : await api.post('/meter-types', form);
      const listRes = await api.get('/meter-types');
      onSaved(listRes.data);
    } catch (e) { onError(e.response?.data?.error || e.message); }
    finally { setSubmitting(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-bg-badge rounded-lg p-3.5 mb-3 border border-border">
      <div className="grid grid-cols-3 gap-2.5 mb-2.5">
        <Input label="Code *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="mis. EM" />
        <div className="col-span-2">
          <Input label="Nama *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Electromagnetic" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2.5 mb-2.5">
        <div>
          <label htmlFor="meterTypeIcon" className="text-[10px] font-semibold text-text-muted mb-1 block">Ikon</label>
          <input id="meterTypeIcon" type="text" maxLength={2} value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="input-base text-lg w-full" placeholder="📊" />
          <p className="text-[10px] text-text-faint mt-0.5">Emoji max 2 char</p>
        </div>
        <Select label="Kategori" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          <option value="">--</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <div>
          <Input label="Deskripsi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Opsional" />
        </div>
      </div>
      <div className="flex gap-1.5 mt-3">
        <Button type="submit" variant="primary" className="flex-1" disabled={submitting}>
          {submitting ? '...' : (item ? 'Simpan' : 'Tambah')}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>Batal</Button>
      </div>
    </form>
  );
}
