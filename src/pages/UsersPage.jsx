import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Edit2, Trash2, RefreshCw, Shield } from 'lucide-react';
import { usersApi } from '../api/services';
import { useToast } from '../context/ToastContext';
import { Modal, StatusBadge, EmptyState, formatDateTime } from '../components/UI';

const ROLES = ['ROLE_STUDENT', 'ROLE_FINANCE_STAFF', 'ROLE_ADMIN'];

export default function UsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'ROLE_STUDENT' });
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await usersApi.list(roleFilter || undefined);
      setUsers(list || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function openCreate() {
    setEditing(null);
    setForm({ username: '', email: '', password: '', role: 'ROLE_FINANCE_STAFF' });
    setModalOpen(true);
  }

  function openEdit(u) {
    setEditing(u);
    setForm({
      username: u.username || '',
      email: u.email || '',
      password: '',
      role: u.role || 'ROLE_STUDENT',
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload = {
          username: form.username.trim(),
          email: form.email.trim(),
          role: form.role,
          ...(form.password.trim() ? { password: form.password.trim() } : {}),
        };
        await usersApi.update(editing.id, payload);
        toast.success('User updated');
      } else {
        await usersApi.create({
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
        });
        toast.success('User created');
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to save user');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(u) {
    if (!window.confirm(`Delete user "${u.username}"? This also removes linked student data.`)) return;
    try {
      await usersApi.delete(u.id);
      toast.success('User deleted');
      await loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to delete user');
    }
  }

  return (
    <>
      <div className="toolbar">
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Users &amp; Role Access</h2>
          <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 13.5 }}>
            Manage Admin, Finance Staff, and Student login accounts across the portal and mobile app
          </p>
        </div>
        <div className="filter-row">
          <select
            className="select"
            style={{ width: 190 }}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <button className="btn btn-secondary btn-sm" onClick={loadUsers} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="btn btn-primary btn-sm" onClick={openCreate}>
            <UserPlus size={15} /> Create User
          </button>
        </div>
      </div>

      <div className="card">
        {users.length === 0 ? (
          <EmptyState icon={Shield} title={loading ? 'Loading users...' : 'No users found'} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email / Gmail</th>
                  <th>Role</th>
                  <th>Created</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="mono">#{u.id}</td>
                    <td style={{ fontWeight: 700 }}>{u.username}</td>
                    <td>{u.email}</td>
                    <td><StatusBadge status={u.role} /></td>
                    <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{formatDateTime(u.createdAt)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(u)}><Edit2 size={14} /></button>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => handleDelete(u)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit User' : 'Create User'}>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field full">
            <label className="form-label">Username *</label>
            <input className="input" required minLength={3} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </div>
          <div className="form-field full">
            <label className="form-label">Email / Gmail *</label>
            <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="user@gmail.com or user@rupp.edu.kh" />
          </div>
          <div className="form-field">
            <label className="form-label">Role *</label>
            <select className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">{editing ? 'New Password (optional)' : 'Password *'}</label>
            <input className="input" type="password" minLength={6} required={!editing} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save User'}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
