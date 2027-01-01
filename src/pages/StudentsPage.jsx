import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  Mail,
  Search,
  Edit2,
  Trash2,
  Calculator,
  RefreshCw,
  Copy,
  KeyRound,
  CreditCard,
} from 'lucide-react';
import {
  studentsApi,
  usersApi,
  facultiesApi,
  academicYearsApi,
  majorsApi,
} from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal, StatusBadge, EmptyState, formatMoney, formatDate } from '../components/UI';
import AddStudentPaymentModal from '../components/AddStudentPaymentModal';

const emptyCreateForm = {
  firstName: '',
  lastName: '',
  username: '',
  emailLocal: '',
  emailDomain: '@rupp.edu.kh',
  password: '',
  facultyId: '',
  academicYearId: '',
  majorId: '',
};

export default function StudentsPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [students, setStudents] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [years, setYears] = useState([]);
  const [majors, setMajors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchText, setSearchText] = useState('');
  const [filterFaculty, setFilterFaculty] = useState('');
  const [filterYear, setFilterYear] = useState('');

  // Create Student + Gmail modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [saving, setSaving] = useState(false);
  const [createdCreds, setCreatedCreds] = useState(null);

  // Edit Student modal
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    facultyId: '',
    academicYearId: '',
    majorId: '',
  });

  // Tuition inspector modal
  const [tuitionInfo, setTuitionInfo] = useState(null);
  const [tuitionLoading, setTuitionLoading] = useState(false);

  // Add payment for student modal
  const [paymentStudentId, setPaymentStudentId] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [stuRes, facRes, yrRes, majRes] = await Promise.all([
        studentsApi.list({
          facultyId: filterFaculty || undefined,
          academicYearId: filterYear || undefined,
        }),
        facultiesApi.list(),
        academicYearsApi.list(),
        majorsApi.list(),
      ]);
      setStudents(stuRes || []);
      setFaculties(facRes || []);
      setYears(yrRes || []);
      setMajors(majRes || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [filterFaculty, filterYear, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredStudents = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) =>
      [s.firstName, s.lastName, s.username, s.email, s.facultyName, s.majorName]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [students, searchText]);

  const filteredMajorsForCreate = useMemo(() => {
    if (!createForm.facultyId) return majors;
    return majors.filter((m) => String(m.faculty?.id ?? m.facultyId ?? '') === String(createForm.facultyId));
  }, [majors, createForm.facultyId]);

  const filteredMajorsForEdit = useMemo(() => {
    if (!editForm.facultyId) return majors;
    return majors.filter((m) => String(m.faculty?.id ?? m.facultyId ?? '') === String(editForm.facultyId));
  }, [majors, editForm.facultyId]);

  function suggestUsername(first, last) {
    const clean = `${first}.${last}`
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, '')
      .replace(/\.+/g, '.')
      .replace(/^\.|\.$/g, '');
    return clean;
  }

  function generatePassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let pwd = '';
    for (let i = 0; i < 10; i++) {
      pwd += chars[Math.floor(Math.random() * chars.length)];
    }
    setCreateForm((f) => ({ ...f, password: pwd }));
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    const email = createForm.emailLocal.includes('@')
      ? createForm.emailLocal.trim()
      : `${createForm.emailLocal.trim()}${createForm.emailDomain}`;

    setSaving(true);
    try {
      const createdUser = await usersApi.create({
        username: createForm.username.trim(),
        email,
        password: createForm.password,
        role: 'ROLE_STUDENT',
      });

      await studentsApi.create({
        userId: createdUser.id,
        firstName: createForm.firstName.trim(),
        lastName: createForm.lastName.trim(),
        facultyId: createForm.facultyId ? Number(createForm.facultyId) : null,
        academicYearId: createForm.academicYearId ? Number(createForm.academicYearId) : null,
        majorId: createForm.majorId ? Number(createForm.majorId) : null,
      });

      setCreatedCreds({
        name: `${createForm.firstName} ${createForm.lastName}`,
        username: createForm.username.trim(),
        email,
        password: createForm.password,
      });
      toast.success(`Student & Gmail account created (${email})`);
      setCreateOpen(false);
      setCreateForm(emptyCreateForm);
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to create student account');
    } finally {
      setSaving(false);
    }
  }

  function openEdit(stu) {
    setEditTarget(stu);
    setEditForm({
      firstName: stu.firstName || '',
      lastName: stu.lastName || '',
      email: stu.email || '',
      password: '',
      facultyId: stu.facultyId ? String(stu.facultyId) : '',
      academicYearId: stu.academicYearId ? String(stu.academicYearId) : '',
      majorId: stu.majorId ? String(stu.majorId) : '',
    });
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      await studentsApi.update(editTarget.id, {
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        facultyId: editForm.facultyId ? Number(editForm.facultyId) : null,
        academicYearId: editForm.academicYearId ? Number(editForm.academicYearId) : null,
        majorId: editForm.majorId ? Number(editForm.majorId) : null,
      });

      if (
        editTarget.userId &&
        (editForm.email.trim() !== (editTarget.email || '') || editForm.password.trim())
      ) {
        await usersApi.update(editTarget.userId, {
          email: editForm.email.trim(),
          ...(editForm.password.trim() ? { password: editForm.password.trim() } : {}),
        });
      }

      toast.success('Student profile updated');
      setEditTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to update student');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(stu) {
    if (!window.confirm(`Delete student record for ${stu.firstName} ${stu.lastName}?`)) return;
    try {
      await studentsApi.delete(stu.id);
      toast.success('Student record deleted');
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to delete student');
    }
  }

  async function inspectTuition(stu) {
    setTuitionLoading(true);
    setTuitionInfo({ student: stu, data: null });
    try {
      const data = await studentsApi.calculateTuition(stu.id);
      setTuitionInfo({ student: stu, data });
    } catch (err) {
      toast.error(err.message || 'Failed to calculate student tuition');
      setTuitionInfo(null);
    } finally {
      setTuitionLoading(false);
    }
  }

  function copyCreds() {
    if (!createdCreds) return;
    const text = `RUPP Mobile App Login\nName: ${createdCreds.name}\nUsername: ${createdCreds.username}\nEmail: ${createdCreds.email}\nPassword: ${createdCreds.password}`;
    navigator.clipboard?.writeText(text);
    toast.success('Credentials copied to clipboard');
  }

  return (
    <>
      <div className="toolbar">
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Students &amp; Gmail Accounts</h2>
          <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 13.5 }}>
            Create student Gmail/RUPP login credentials for the mobile app, manage academic info, and inspect tuition balances
          </p>
        </div>
        <div className="filter-row">
          <button className="btn btn-secondary btn-sm" onClick={loadAll} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          {isAdmin && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setCreateForm(emptyCreateForm);
                setCreateOpen(true);
              }}
            >
              <UserPlus size={15} /> Create Student + Gmail
            </button>
          )}
        </div>
      </div>

      {createdCreds && (
        <div
          className="card"
          style={{
            borderColor: 'var(--success-border)',
            background: 'var(--success-bg)',
            padding: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: 13.5 }}>
            <strong style={{ color: 'var(--success)' }}>Student Mobile Account Ready:</strong>{' '}
            <span>{createdCreds.name}</span> •{' '}
            <span className="mono">{createdCreds.email}</span> • Username:{' '}
            <span className="mono">{createdCreds.username}</span> • Password:{' '}
            <span className="mono">{createdCreds.password}</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={copyCreds}>
              <Copy size={14} /> Copy Credentials
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setCreatedCreds(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <div className="filter-row">
            <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder="Search by student name, username, or Gmail..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            <select
              className="select"
              style={{ width: 220 }}
              value={filterFaculty}
              onChange={(e) => setFilterFaculty(e.target.value)}
            >
              <option value="">All Faculties</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.facultyName}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 170 }}
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
            >
              <option value="">All Academic Years</option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.yearLabel}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        {filteredStudents.length === 0 ? (
          <EmptyState
            icon={Mail}
            title={loading ? 'Loading students...' : 'No students found'}
            description="Create a student account with Gmail so they can log in on the RUPP mobile app."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student Name</th>
                  <th>Username</th>
                  <th>Gmail / Email</th>
                  <th>Faculty</th>
                  <th>Major</th>
                  <th>Year</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((s) => (
                  <tr key={s.id}>
                    <td className="mono">#{s.id}</td>
                    <td style={{ fontWeight: 700 }}>
                      {s.firstName} {s.lastName}
                    </td>
                    <td className="mono">{s.username}</td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Mail size={13} color="var(--text-muted)" />
                        {s.email}
                      </span>
                    </td>
                    <td>{s.facultyName || <span className="text-muted">Unassigned</span>}</td>
                    <td>
                      {s.majorName ? (
                        <span>
                          {s.majorName}{' '}
                          <span className="mono text-muted">({s.majorCode})</span>
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>{s.academicYearLabel || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => setPaymentStudentId(s.id)}
                          title="Make / add payment for this student"
                        >
                          <CreditCard size={14} /> Pay
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => inspectTuition(s)}
                          title="Calculate student tuition balance"
                        >
                          <Calculator size={14} /> Tuition
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => openEdit(s)}
                              title="Edit student & email"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleDelete(s)}
                              title="Delete student"
                              style={{ color: 'var(--danger)' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Student + Gmail Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Student & Gmail Account"
        wide
      >
        <form onSubmit={handleCreateSubmit} className="form-grid">
          <div className="form-field">
            <label className="form-label">First Name *</label>
            <input
              className="input"
              required
              value={createForm.firstName}
              onChange={(e) => {
                const firstName = e.target.value;
                setCreateForm((f) => {
                  const suggested = suggestUsername(firstName, f.lastName);
                  return {
                    ...f,
                    firstName,
                    username: f.username || suggested,
                    emailLocal: f.emailLocal || suggested,
                  };
                });
              }}
              placeholder="e.g. Sokha"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Last Name *</label>
            <input
              className="input"
              required
              value={createForm.lastName}
              onChange={(e) => {
                const lastName = e.target.value;
                setCreateForm((f) => {
                  const suggested = suggestUsername(f.firstName, lastName);
                  return {
                    ...f,
                    lastName,
                    username: suggested || f.username,
                    emailLocal: suggested || f.emailLocal,
                  };
                });
              }}
              placeholder="e.g. Chan"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Mobile Login Username *</label>
            <input
              className="input"
              required
              minLength={3}
              value={createForm.username}
              onChange={(e) => setCreateForm((f) => ({ ...f, username: e.target.value }))}
              placeholder="e.g. sokha.chan"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Student Gmail / Email *</label>
            <div className="input-group">
              <input
                className="input"
                required
                value={createForm.emailLocal}
                onChange={(e) => setCreateForm((f) => ({ ...f, emailLocal: e.target.value }))}
                placeholder="sokha.chan"
              />
              {!createForm.emailLocal.includes('@') && (
                <select
                  className="input-group-addon"
                  style={{ cursor: 'pointer' }}
                  value={createForm.emailDomain}
                  onChange={(e) => setCreateForm((f) => ({ ...f, emailDomain: e.target.value }))}
                >
                  <option value="@rupp.edu.kh">@rupp.edu.kh</option>
                  <option value="@gmail.com">@gmail.com</option>
                </select>
              )}
            </div>
          </div>

          <div className="form-field full">
            <label className="form-label">Initial Password * (min 6 chars)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                required
                minLength={6}
                value={createForm.password}
                onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Enter password or click Generate"
              />
              <button type="button" className="btn btn-secondary" onClick={generatePassword}>
                <KeyRound size={15} /> Generate
              </button>
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Faculty</label>
            <select
              className="select"
              value={createForm.facultyId}
              onChange={(e) => setCreateForm((f) => ({ ...f, facultyId: e.target.value, majorId: '' }))}
            >
              <option value="">-- Select Faculty --</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.facultyName}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Major</label>
            <select
              className="select"
              value={createForm.majorId}
              onChange={(e) => setCreateForm((f) => ({ ...f, majorId: e.target.value }))}
            >
              <option value="">-- Select Major --</option>
              {filteredMajorsForCreate.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.majorName} ({m.majorCode})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field full">
            <label className="form-label">Academic Year</label>
            <select
              className="select"
              value={createForm.academicYearId}
              onChange={(e) => setCreateForm((f) => ({ ...f, academicYearId: e.target.value }))}
            >
              <option value="">-- Select Academic Year --</option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.yearLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating...' : 'Create Student & Gmail'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Student Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit Student: ${editTarget?.firstName} ${editTarget?.lastName}`}
        wide
      >
        <form onSubmit={handleEditSubmit} className="form-grid">
          <div className="form-field">
            <label className="form-label">First Name *</label>
            <input
              className="input"
              required
              value={editForm.firstName}
              onChange={(e) => setEditForm((f) => ({ ...f, firstName: e.target.value }))}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Last Name *</label>
            <input
              className="input"
              required
              value={editForm.lastName}
              onChange={(e) => setEditForm((f) => ({ ...f, lastName: e.target.value }))}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Student Gmail / Email *</label>
            <input
              className="input"
              type="email"
              required
              value={editForm.email}
              onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Reset Password (optional)</label>
            <input
              className="input"
              type="password"
              minLength={6}
              placeholder="Leave blank to keep current"
              value={editForm.password}
              onChange={(e) => setEditForm((f) => ({ ...f, password: e.target.value }))}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Faculty</label>
            <select
              className="select"
              value={editForm.facultyId}
              onChange={(e) => setEditForm((f) => ({ ...f, facultyId: e.target.value, majorId: '' }))}
            >
              <option value="">-- Unassigned --</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.facultyName}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Major</label>
            <select
              className="select"
              value={editForm.majorId}
              onChange={(e) => setEditForm((f) => ({ ...f, majorId: e.target.value }))}
            >
              <option value="">-- Unassigned --</option>
              {filteredMajorsForEdit.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.majorName} ({m.majorCode})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label">Academic Year</label>
            <select
              className="select"
              value={editForm.academicYearId}
              onChange={(e) => setEditForm((f) => ({ ...f, academicYearId: e.target.value }))}
            >
              <option value="">-- Unassigned --</option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.yearLabel}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Tuition Balance Modal */}
      <Modal
        open={Boolean(tuitionInfo)}
        onClose={() => setTuitionInfo(null)}
        title={`Tuition Calculation: ${tuitionInfo?.student?.firstName} ${tuitionInfo?.student?.lastName}`}
        wide
      >
        {tuitionLoading || !tuitionInfo?.data ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
            Calculating live mobile tuition balance...
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="stats-grid">
              <div className="stat-card">
                <div>
                  <div className="stat-label">Total Tuition Fee</div>
                  <div className="stat-value" style={{ fontSize: 22 }}>
                    {formatMoney(tuitionInfo.data.totalTuitionFee)}
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div>
                  <div className="stat-label">Total Paid</div>
                  <div className="stat-value" style={{ fontSize: 22, color: 'var(--success)' }}>
                    {formatMoney(tuitionInfo.data.totalPaid)}
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div>
                  <div className="stat-label">Remaining Balance</div>
                  <div className="stat-value" style={{ fontSize: 22, color: 'var(--brand)' }}>
                    {formatMoney(tuitionInfo.data.remainingBalance)}
                  </div>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13.5 }}>
              <span>Mobile Status:</span>
              <StatusBadge status={tuitionInfo.data.paymentStatus} />
              <span className="text-muted">Due Date: {formatDate(tuitionInfo.data.dueDate)}</span>
            </div>
          </div>
        )}
      </Modal>
      <AddStudentPaymentModal
        open={Boolean(paymentStudentId)}
        initialStudentId={paymentStudentId || ''}
        onClose={() => setPaymentStudentId(null)}
        onCreated={loadAll}
      />
    </>
  );
}
