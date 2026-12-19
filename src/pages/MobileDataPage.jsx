import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  GraduationCap,
  Calendar,
  Layers,
  DollarSign,
  Tag,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import {
  facultiesApi,
  majorsApi,
  academicYearsApi,
  semestersApi,
  tuitionFeesApi,
  serviceFeesApi,
} from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal, EmptyState, formatMoney, formatDate } from '../components/UI';

const TABS = [
  { id: 'faculties', label: 'Faculties', icon: Building2 },
  { id: 'majors', label: 'Majors', icon: GraduationCap },
  { id: 'years', label: 'Academic Years', icon: Calendar },
  { id: 'semesters', label: 'Semesters', icon: Layers },
  { id: 'tuition', label: 'Tuition Fees', icon: DollarSign },
  { id: 'services', label: 'Service Fees', icon: Tag },
];

const SERVICE_CATEGORIES = ['MOTO_PARKING', 'LIBRARY', 'LABORATORY', 'ID_CARD', 'EXAM', 'OTHER'];

export default function MobileDataPage() {
  const { isAdmin, isFinance } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('faculties');
  const [loading, setLoading] = useState(true);

  const [faculties, setFaculties] = useState([]);
  const [majors, setMajors] = useState([]);
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [tuitionFees, setTuitionFees] = useState([]);
  const [serviceFees, setServiceFees] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [fac, maj, yr, sem, tui, srv] = await Promise.all([
        facultiesApi.list(),
        majorsApi.list(),
        academicYearsApi.list(),
        semestersApi.list(),
        tuitionFeesApi.list(),
        serviceFeesApi.list(),
      ]);
      setFaculties(fac || []);
      setMajors(maj || []);
      setYears(yr || []);
      setSemesters(sem || []);
      setTuitionFees(tui || []);
      setServiceFees(srv || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load mobile app data');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openCreate() {
    setEditingItem(null);
    if (activeTab === 'faculties') setForm({ facultyName: '', department: '' });
    if (activeTab === 'majors') setForm({ majorName: '', majorCode: '', facultyId: '', description: '' });
    if (activeTab === 'years') setForm({ yearLabel: '', startDate: '', endDate: '' });
    if (activeTab === 'semesters')
      setForm({ semesterName: '', semesterNumber: 1, academicYearId: '', startDate: '', endDate: '', isActive: false });
    if (activeTab === 'tuition') setForm({ facultyId: '', academicYearId: '', totalAmount: '', dueDate: '' });
    if (activeTab === 'services')
      setForm({
        code: '',
        name: '',
        category: 'MOTO_PARKING',
        description: '',
        amount: '',
        validityLabel: '',
        validFrom: '',
        validUntil: '',
        repeatable: true,
      });
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditingItem(item);
    if (activeTab === 'faculties') {
      setForm({ facultyName: item.facultyName || '', department: item.department || '' });
    } else if (activeTab === 'majors') {
      setForm({
        majorName: item.majorName || '',
        majorCode: item.majorCode || '',
        facultyId: item.facultyId ? String(item.facultyId) : '',
        description: item.description || '',
      });
    } else if (activeTab === 'years') {
      setForm({ yearLabel: item.yearLabel || '', startDate: item.startDate || '', endDate: item.endDate || '' });
    } else if (activeTab === 'semesters') {
      setForm({
        semesterName: item.semesterName || '',
        semesterNumber: item.semesterNumber || 1,
        academicYearId: item.academicYearId ? String(item.academicYearId) : '',
        startDate: item.startDate || '',
        endDate: item.endDate || '',
        isActive: Boolean(item.isActive),
      });
    } else if (activeTab === 'tuition') {
      setForm({
        facultyId: item.facultyId ? String(item.facultyId) : '',
        academicYearId: item.academicYearId ? String(item.academicYearId) : '',
        totalAmount: item.totalAmount ?? '',
        dueDate: item.dueDate || '',
      });
    } else if (activeTab === 'services') {
      setForm({
        code: item.code || '',
        name: item.name || '',
        category: item.category || 'OTHER',
        description: item.description || '',
        amount: item.amount ?? '',
        validityLabel: item.validityLabel || '',
        validFrom: item.validFrom || '',
        validUntil: item.validUntil || '',
        repeatable: item.repeatable ?? true,
      });
    }
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (activeTab === 'faculties') {
        if (editingItem) await facultiesApi.update(editingItem.id, form);
        else await facultiesApi.create(form);
      } else if (activeTab === 'majors') {
        const payload = { ...form, facultyId: form.facultyId ? Number(form.facultyId) : null };
        if (editingItem) await majorsApi.update(editingItem.id, payload);
        else await majorsApi.create(payload);
      } else if (activeTab === 'years') {
        if (editingItem) await academicYearsApi.update(editingItem.id, form);
        else await academicYearsApi.create(form);
      } else if (activeTab === 'semesters') {
        const payload = {
          ...form,
          semesterNumber: Number(form.semesterNumber),
          academicYearId: Number(form.academicYearId),
          startDate: form.startDate || null,
          endDate: form.endDate || null,
        };
        if (editingItem) await semestersApi.update(editingItem.id, payload);
        else await semestersApi.create(payload);
      } else if (activeTab === 'tuition') {
        const payload = {
          facultyId: Number(form.facultyId),
          academicYearId: Number(form.academicYearId),
          totalAmount: Number(form.totalAmount),
          dueDate: form.dueDate,
        };
        if (editingItem) await tuitionFeesApi.update(editingItem.id, payload);
        else await tuitionFeesApi.create(payload);
      } else if (activeTab === 'services') {
        const payload = {
          ...form,
          amount: Number(form.amount),
          validFrom: form.validFrom || null,
          validUntil: form.validUntil || null,
        };
        if (editingItem) await serviceFeesApi.update(editingItem.id, payload);
        else await serviceFeesApi.create(payload);
      }

      toast.success('Saved successfully');
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id, label) {
    if (!window.confirm(`Are you sure you want to remove "${label}"?`)) return;
    try {
      if (activeTab === 'faculties') await facultiesApi.delete(id);
      if (activeTab === 'majors') await majorsApi.delete(id);
      if (activeTab === 'years') await academicYearsApi.delete(id);
      if (activeTab === 'semesters') await semestersApi.delete(id);
      if (activeTab === 'tuition') await tuitionFeesApi.delete(id);
      if (activeTab === 'services') await serviceFeesApi.deactivate(id);
      toast.success('Removed successfully');
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    }
  }

  const canWriteAcademic = isAdmin || (isFinance && ['majors', 'semesters'].includes(activeTab));

  return (
    <>
      <div className="toolbar">
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Mobile App Data Control</h2>
          <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 13.5 }}>
            Manage faculties, majors, academic years, semesters, tuition structures, and campus service fees synced to the mobile app
          </p>
        </div>
        <div className="filter-row">
          <button className="btn btn-secondary btn-sm" onClick={loadAll} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          {canWriteAcademic && (
            <button className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={15} /> Add New
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ paddingBottom: 0, borderBottom: 'none' }}>
          <div className="tabs" style={{ width: '100%' }}>
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(t.id)}
                >
                  <Icon size={15} /> {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="table-wrap">
          {activeTab === 'faculties' && (
            faculties.length === 0 ? <EmptyState title="No faculties" /> : (
              <table>
                <thead>
                  <tr><th>ID</th><th>Faculty Name</th><th>Department</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
                </thead>
                <tbody>
                  {faculties.map((f) => (
                    <tr key={f.id}>
                      <td className="mono">#{f.id}</td>
                      <td style={{ fontWeight: 700 }}>{f.facultyName}</td>
                      <td>{f.department || '—'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {isAdmin && (
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(f)}><Edit2 size={14} /></button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(f.id, f.facultyName)}><Trash2 size={14} /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {activeTab === 'majors' && (
            majors.length === 0 ? <EmptyState title="No majors" /> : (
              <table>
                <thead>
                  <tr><th>Code</th><th>Major Name</th><th>Faculty</th><th>Description</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
                </thead>
                <tbody>
                  {majors.map((m) => (
                    <tr key={m.id}>
                      <td className="mono" style={{ fontWeight: 700 }}>{m.majorCode}</td>
                      <td style={{ fontWeight: 700 }}>{m.majorName}</td>
                      <td>{m.facultyName || '—'}</td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{m.description || '—'}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(m)}><Edit2 size={14} /></button>
                          {isAdmin && <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(m.id, m.majorName)}><Trash2 size={14} /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {activeTab === 'years' && (
            years.length === 0 ? <EmptyState title="No academic years" /> : (
              <table>
                <thead>
                  <tr><th>ID</th><th>Year Label</th><th>Start Date</th><th>End Date</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
                </thead>
                <tbody>
                  {years.map((y) => (
                    <tr key={y.id}>
                      <td className="mono">#{y.id}</td>
                      <td style={{ fontWeight: 700 }}>{y.yearLabel}</td>
                      <td>{formatDate(y.startDate)}</td>
                      <td>{formatDate(y.endDate)}</td>
                      <td style={{ textAlign: 'right' }}>
                        {isAdmin && (
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(y)}><Edit2 size={14} /></button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(y.id, y.yearLabel)}><Trash2 size={14} /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {activeTab === 'semesters' && (
            semesters.length === 0 ? <EmptyState title="No semesters" /> : (
              <table>
                <thead>
                  <tr><th>Semester</th><th>#</th><th>Academic Year</th><th>Dates</th><th>Status</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
                </thead>
                <tbody>
                  {semesters.map((s) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 700 }}>{s.semesterName}</td>
                      <td className="mono">{s.semesterNumber}</td>
                      <td>{s.academicYearLabel || s.academicYearId}</td>
                      <td style={{ fontSize: 12.5 }}>{formatDate(s.startDate)} – {formatDate(s.endDate)}</td>
                      <td>
                        <span className={`badge ${s.isActive ? 'badge-success' : 'badge-neutral'}`}>
                          {s.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)}><Edit2 size={14} /></button>
                          {isAdmin && <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(s.id, s.semesterName)}><Trash2 size={14} /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {activeTab === 'tuition' && (
            tuitionFees.length === 0 ? <EmptyState title="No tuition fee structures" /> : (
              <table>
                <thead>
                  <tr><th>ID</th><th>Faculty</th><th>Academic Year</th><th>Total Amount</th><th>Due Date</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
                </thead>
                <tbody>
                  {tuitionFees.map((t) => (
                    <tr key={t.id}>
                      <td className="mono">#{t.id}</td>
                      <td style={{ fontWeight: 700 }}>{t.facultyName}</td>
                      <td>{t.academicYearLabel}</td>
                      <td style={{ fontWeight: 800, color: 'var(--brand)' }}>{formatMoney(t.totalAmount)}</td>
                      <td>{formatDate(t.dueDate)}</td>
                      <td style={{ textAlign: 'right' }}>
                        {isAdmin && (
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(t)}><Edit2 size={14} /></button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(t.id, `${t.facultyName} (${t.academicYearLabel})`)}><Trash2 size={14} /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {activeTab === 'services' && (
            serviceFees.length === 0 ? <EmptyState title="No campus service fees" /> : (
              <table>
                <thead>
                  <tr><th>Code</th><th>Service Name</th><th>Category</th><th>Amount</th><th>Validity</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
                </thead>
                <tbody>
                  {serviceFees.map((sf) => (
                    <tr key={sf.id}>
                      <td className="mono" style={{ fontWeight: 700 }}>{sf.code}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{sf.name}</div>
                        <div className="text-muted" style={{ fontSize: 12 }}>{sf.description}</div>
                      </td>
                      <td><span className="badge badge-info">{sf.category}</span></td>
                      <td style={{ fontWeight: 800 }}>{formatMoney(sf.amount)}</td>
                      <td style={{ fontSize: 12.5 }}>{sf.validityLabel || '—'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {isAdmin && (
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(sf)}><Edit2 size={14} /></button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(sf.id, sf.name)}><Trash2 size={14} /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`${editingItem ? 'Edit' : 'Add'} ${TABS.find((t) => t.id === activeTab)?.label || ''}`}
      >
        <form onSubmit={handleSave} className="form-grid">
          {activeTab === 'faculties' && (
            <>
              <div className="form-field full">
                <label className="form-label">Faculty Name *</label>
                <input className="input" required value={form.facultyName || ''} onChange={(e) => setForm({ ...form, facultyName: e.target.value })} />
              </div>
              <div className="form-field full">
                <label className="form-label">Department</label>
                <input className="input" value={form.department || ''} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </div>
            </>
          )}

          {activeTab === 'majors' && (
            <>
              <div className="form-field">
                <label className="form-label">Major Name *</label>
                <input className="input" required value={form.majorName || ''} onChange={(e) => setForm({ ...form, majorName: e.target.value })} />
              </div>
              <div className="form-field">
                <label className="form-label">Major Code *</label>
                <input className="input" required value={form.majorCode || ''} onChange={(e) => setForm({ ...form, majorCode: e.target.value })} placeholder="e.g. CS-01" />
              </div>
              <div className="form-field full">
                <label className="form-label">Faculty</label>
                <select className="select" value={form.facultyId || ''} onChange={(e) => setForm({ ...form, facultyId: e.target.value })}>
                  <option value="">-- Select Faculty --</option>
                  {faculties.map((f) => <option key={f.id} value={f.id}>{f.facultyName}</option>)}
                </select>
              </div>
              <div className="form-field full">
                <label className="form-label">Description</label>
                <textarea className="textarea" rows={2} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </>
          )}

          {activeTab === 'years' && (
            <>
              <div className="form-field full">
                <label className="form-label">Year Label *</label>
                <input className="input" required value={form.yearLabel || ''} onChange={(e) => setForm({ ...form, yearLabel: e.target.value })} placeholder="e.g. 2025-2026" />
              </div>
              <div className="form-field">
                <label className="form-label">Start Date *</label>
                <input className="input" type="date" required value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="form-field">
                <label className="form-label">End Date *</label>
                <input className="input" type="date" required value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </div>
            </>
          )}

          {activeTab === 'semesters' && (
            <>
              <div className="form-field">
                <label className="form-label">Semester Name *</label>
                <input className="input" required value={form.semesterName || ''} onChange={(e) => setForm({ ...form, semesterName: e.target.value })} placeholder="Semester 1" />
              </div>
              <div className="form-field">
                <label className="form-label">Semester Number *</label>
                <input className="input" type="number" min={1} required value={form.semesterNumber ?? 1} onChange={(e) => setForm({ ...form, semesterNumber: e.target.value })} />
              </div>
              <div className="form-field full">
                <label className="form-label">Academic Year *</label>
                <select className="select" required value={form.academicYearId || ''} onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}>
                  <option value="">-- Select Academic Year --</option>
                  {years.map((y) => <option key={y.id} value={y.id}>{y.yearLabel}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Start Date</label>
                <input className="input" type="date" value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="form-field">
                <label className="form-label">End Date</label>
                <input className="input" type="date" value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </div>
              <div className="form-field full">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600 }}>
                  <input type="checkbox" checked={Boolean(form.isActive)} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                  Set as Active Semester
                </label>
              </div>
            </>
          )}

          {activeTab === 'tuition' && (
            <>
              <div className="form-field full">
                <label className="form-label">Faculty *</label>
                <select className="select" required value={form.facultyId || ''} onChange={(e) => setForm({ ...form, facultyId: e.target.value })}>
                  <option value="">-- Select Faculty --</option>
                  {faculties.map((f) => <option key={f.id} value={f.id}>{f.facultyName}</option>)}
                </select>
              </div>
              <div className="form-field full">
                <label className="form-label">Academic Year *</label>
                <select className="select" required value={form.academicYearId || ''} onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}>
                  <option value="">-- Select Academic Year --</option>
                  {years.map((y) => <option key={y.id} value={y.id}>{y.yearLabel}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Total Tuition Amount (USD) *</label>
                <input className="input" type="number" step="0.01" min="0.01" required value={form.totalAmount ?? ''} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} />
              </div>
              <div className="form-field">
                <label className="form-label">Due Date *</label>
                <input className="input" type="date" required value={form.dueDate || ''} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </div>
            </>
          )}

          {activeTab === 'services' && (
            <>
              <div className="form-field">
                <label className="form-label">Code *</label>
                <input className="input" required value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="MOTO-2026" />
              </div>
              <div className="form-field">
                <label className="form-label">Category *</label>
                <select className="select" required value={form.category || 'MOTO_PARKING'} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Service Name *</label>
                <input className="input" required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-field">
                <label className="form-label">Amount (USD) *</label>
                <input className="input" type="number" step="0.01" min="0.01" required value={form.amount ?? ''} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div className="form-field full">
                <label className="form-label">Validity Label</label>
                <input className="input" value={form.validityLabel || ''} onChange={(e) => setForm({ ...form, validityLabel: e.target.value })} placeholder="e.g. Semester 1" />
              </div>
              <div className="form-field full">
                <label className="form-label">Description</label>
                <textarea className="textarea" rows={2} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </>
          )}

          <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
