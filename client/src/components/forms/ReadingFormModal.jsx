import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Modal, Input, Button } from '../ui';

export default function ReadingFormModal({ node, onClose, onSave }) {
  const [form, setForm] = useState({ produksi: 0, distribusi: 0, billed: 0, debitAir: '', pemakaian: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (node?.reading) {
      setForm({
        produksi: node.reading.produksi ?? 0, distribusi: node.reading.distribusi ?? 0,
        billed: node.reading.billed ?? 0, debitAir: node.reading.debitAir ?? '',
        pemakaian: node.reading.pemakaian ?? '',
      });
    }
  }, [node]);

  const handleChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: '' }));
    setServerError('');
  };

  const validate = () => {
    const e = {};
    if (Number.isNaN(Number.parseFloat(form.produksi))) e.produksi = 'Wajib diisi';
    if (Number.isNaN(Number.parseFloat(form.distribusi))) e.distribusi = 'Wajib diisi';
    if (Number.isNaN(Number.parseFloat(form.billed))) e.billed = 'Wajib diisi';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await api.put(`/readings/${node.id}`, form);
      onSave(); onClose();
    } catch (error) {
      setServerError(error.response?.data?.error || error.message);
    } finally { setSubmitting(false); }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Input Data"
      subtitle={`${node?.name} — Snapshot terakhir`}
      width="sm"
    >
      {serverError && (
        <div className="mb-4 p-3 bg-error-light border border-error/30 rounded-md text-xs text-error">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Produksi (L/s)"
            required
            type="number"
            step="0.01"
            value={form.produksi}
            onChange={(e) => handleChange('produksi', e.target.value)}
            error={errors.produksi}
          />
          <Input
            label="Distribusi (L/s)"
            required
            type="number"
            step="0.01"
            value={form.distribusi}
            onChange={(e) => handleChange('distribusi', e.target.value)}
            error={errors.distribusi}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Billed (L/s)"
            required
            type="number"
            step="0.01"
            value={form.billed}
            onChange={(e) => handleChange('billed', e.target.value)}
            error={errors.billed}
          />
          <Input
            label="Pemakaian (L/s)"
            type="number"
            step="0.01"
            value={form.pemakaian}
            onChange={(e) => handleChange('pemakaian', e.target.value)}
          />
        </div>

        <Input
          label="Debit Air (l/det)"
          type="number"
          step="0.01"
          value={form.debitAir}
          onChange={(e) => handleChange('debitAir', e.target.value)}
        />

        <div className="flex gap-2 pt-3 border-t border-border">
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            disabled={submitting}
          >
            {submitting ? 'Menyimpan...' : 'Simpan'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
          >
            Batal
          </Button>
        </div>
      </form>
    </Modal>
  );
}
