import { useEffect, useState } from 'react';
import { CreditCard, Sparkles } from 'lucide-react';
import { paymentsApi, studentsApi, tuitionFeesApi } from '../api/services';
import { useToast } from '../context/ToastContext';
import { Modal, formatMoney } from './UI';

const PAYMENT_METHODS = ['CASH', 'ABA', 'WING', 'ACLEDA', 'CARD'];

export default function AddStudentPaymentModal({
  open,
  onClose,
  onCreated,
  initialStudentId = '',
}) {
  const toast = useToast();

  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [tuitionInfo, setTuitionInfo] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    studentId: initialStudentId ? String(initialStudentId) : '',
    feeStructureId: '',
    paymentMethod: 'CASH',
    transactionRef: '',
    amount: '',
    remarks: '',
    confirmImmediately: true,
  });

  useEffect(() => {
    if (!open) return;
    setForm((prev) => ({
      ...prev,
      studentId: initialStudentId ? String(initialStudentId) : '',
      feeStructureId: '',
      transactionRef: '',
      amount: '',
      remarks: '',
      confirmImmediately: true,
    }));
    setTuitionInfo(null);

    let cancelled = false;
    (async () => {
      setLoadingMeta(true);
      try {
        const [stuList, feeList] = await Promise.all([
          studentsApi.list(),
          tuitionFeesApi.list(),
        ]);
        if (!cancelled) {
          setStudents(stuList || []);
          setFees(feeList || []);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(err.message || 'Failed to load students or tuition fees');
        }
      } finally {
        if (!cancelled) setLoadingMeta(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, initialStudentId, toast]);

  useEffect(() => {
    if (!open || !form.studentId) {
      setTuitionInfo(null);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const calc = await studentsApi.calculateTuition(Number(form.studentId));
        if (cancelled || !calc) return;
        setTuitionInfo(calc);

        setForm((prev) => {
          const next = { ...prev };
          if (!next.feeStructureId && calc.feeStructureId) {
            next.feeStructureId = String(calc.feeStructureId);
          }
          if (!next.amount) {
            const rem = Number(calc.remainingBalance ?? 0);
            const total = Number(calc.totalTuitionFee ?? 0);
            const suggested = rem > 0 ? rem : total;
            if (suggested > 0) next.amount = String(suggested);
          }
          return next;
        });
      } catch {
        if (!cancelled) setTuitionInfo(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, form.studentId]);

  function generateRef() {
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    setForm((f) => ({ ...f, transactionRef: `ADM-${stamp}-${rand}` }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.studentId) {
      toast.error('Please select a student');
      return;
    }
    if (!form.feeStructureId) {
      toast.error('Please select a tuition fee structure');
      return;
    }
    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      toast.error('Please enter a valid payment amount greater than 0');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        studentId: Number(form.studentId),
        feeStructureId: Number(form.feeStructureId),
        paymentMethod: form.paymentMethod,
        transactionRef: form.transactionRef.trim() || null,
        amount: amt,
        remarks: form.remarks.trim() || null,
        confirmImmediately: form.confirmImmediately,
      };
      const created = await paymentsApi.createForStudent(payload);
      toast.success(`Payment #${created?.id || ''} added & phone notification sent to student!`);
      onCreated?.(created);
      onClose?.();
    } catch (err) {
      toast.error(err.message || 'Failed to add payment for student');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose?.()}
      title="Make / Add Payment for Student"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={submitting || loadingMeta}
          >
            <CreditCard size={15} />
            {submitting ? 'Processing...' : 'Submit Payment & Notify Student'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-group">
          <label className="label">Student</label>
          <select
            className="select"
            value={form.studentId}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                studentId: e.target.value,
                feeStructureId: '',
                amount: '',
              }))
            }
            disabled={loadingMeta || submitting}
            required
          >
            <option value="">-- Select a student --</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} • {s.firstName} {s.lastName} ({s.email || s.username})
              </option>
            ))}
          </select>
        </div>

        {tuitionInfo && (
          <div
            style={{
              background: 'var(--surface-muted)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '10px 12px',
              fontSize: 12.5,
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
            }}
          >
            <div>
              <div className="text-muted">Total Fee</div>
              <div style={{ fontWeight: 700 }}>{formatMoney(tuitionInfo.totalTuitionFee)}</div>
            </div>
            <div>
              <div className="text-muted">Already Paid</div>
              <div style={{ fontWeight: 700, color: 'var(--success)' }}>
                {formatMoney(tuitionInfo.totalPaid)}
              </div>
            </div>
            <div>
              <div className="text-muted">Remaining</div>
              <div style={{ fontWeight: 700, color: 'var(--warning)' }}>
                {formatMoney(tuitionInfo.remainingBalance)}
              </div>
            </div>
          </div>
        )}

        <div className="form-group">
          <label className="label">Tuition Fee Structure</label>
          <select
            className="select"
            value={form.feeStructureId}
            onChange={(e) => {
              const id = e.target.value;
              const fee = fees.find((item) => String(item.id) === id);
              setForm((f) => ({
                ...f,
                feeStructureId: id,
                amount: f.amount || (fee ? String(fee.totalAmount) : ''),
              }));
            }}
            disabled={loadingMeta || submitting}
            required
          >
            <option value="">-- Select tuition fee structure --</option>
            {fees.map((f) => (
              <option key={f.id} value={f.id}>
                {f.facultyName || `Faculty #${f.facultyId}`} • {f.academicYearLabel || `Year #${f.academicYearId}`} — {formatMoney(f.totalAmount)}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group">
            <label className="label">Payment Method</label>
            <select
              className="select"
              value={form.paymentMethod}
              onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
              disabled={submitting}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="label">Amount (USD)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input"
              placeholder="e.g. 500.00"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              disabled={submitting}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="label">Transaction Reference (optional — auto-generated if empty)</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input mono"
              placeholder="e.g. ADM-20270101-CASH01"
              value={form.transactionRef}
              onChange={(e) => setForm((f) => ({ ...f, transactionRef: e.target.value }))}
              disabled={submitting}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={generateRef}
              disabled={submitting}
              title="Generate reference"
            >
              <Sparkles size={14} /> Auto
            </button>
          </div>
        </div>

        <div className="form-group">
          <label className="label">Remarks (optional)</label>
          <input
            className="input"
            placeholder="e.g. Paid at RUPP Finance Counter"
            value={form.remarks}
            onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))}
            disabled={submitting}
          />
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13.5,
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <input
            type="checkbox"
            checked={form.confirmImmediately}
            onChange={(e) => setForm((f) => ({ ...f, confirmImmediately: e.target.checked }))}
            disabled={submitting}
          />
          <span>Confirm immediately &amp; generate receipt (sends phone notification to student)</span>
        </label>
      </form>
    </Modal>
  );
}
