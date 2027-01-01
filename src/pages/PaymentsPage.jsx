import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  FileText,
  Download,
  RefreshCw,
  RotateCcw,
  Eye,
  PlusCircle,
} from 'lucide-react';
import { paymentsApi, facultiesApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal, StatusBadge, EmptyState, formatMoney, formatDateTime } from '../components/UI';
import AddStudentPaymentModal from '../components/AddStudentPaymentModal';

const STATUS_OPTIONS = ['', 'PENDING', 'VERIFIED', 'CONFIRMED', 'REJECTED', 'REFUNDED', 'CANCELLED'];

export default function PaymentsPage() {
  const { isFinance } = useAuth();
  const toast = useToast();

  const [payments, setPayments] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [pageInfo, setPageInfo] = useState({ page: 0, size: 15, totalElements: 0, totalPages: 0 });
  const [filters, setFilters] = useState({
    status: '',
    facultyId: '',
    studentId: '',
    startDate: '',
    endDate: '',
  });
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);

  const [selectedPayment, setSelectedPayment] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [addPaymentOpen, setAddPaymentOpen] = useState(false);

  const loadFaculties = useCallback(async () => {
    try {
      const list = await facultiesApi.list();
      setFaculties(list || []);
    } catch {
      // non-blocking
    }
  }, []);

  const fetchPayments = useCallback(
    async (page = 0) => {
      setLoading(true);
      try {
        const res = await paymentsApi.search({
          ...filters,
          page,
          size: 15,
          sortBy: 'paymentDate',
          sortDir: 'desc',
        });
        setPayments(res?.content || []);
        setPageInfo({
          page: res?.page ?? page,
          size: res?.size ?? 15,
          totalElements: res?.totalElements ?? 0,
          totalPages: res?.totalPages ?? 0,
        });
      } catch (err) {
        toast.error(err.message || 'Failed to load payments');
      } finally {
        setLoading(false);
      }
    },
    [filters, toast]
  );

  useEffect(() => {
    loadFaculties();
  }, [loadFaculties]);

  useEffect(() => {
    fetchPayments(0);
  }, [fetchPayments]);

  async function handleStatusTransition(payment, targetStatus, remarks = '') {
    setActionBusy(true);
    try {
      if (isFinance && targetStatus === 'CONFIRMED') {
        await paymentsApi.confirm(payment.id, remarks || 'Confirmed by Finance Staff');
      } else if (isFinance && targetStatus === 'REJECTED') {
        await paymentsApi.reject(payment.id, remarks || 'Rejected by Finance Staff');
      } else {
        await paymentsApi.updateStatus(payment.id, targetStatus, remarks || `Updated to ${targetStatus}`);
      }
      toast.success(`Payment #${payment.id} marked as ${targetStatus}`);
      setRejectTarget(null);
      setRejectReason('');
      await fetchPayments(pageInfo.page);
    } catch (err) {
      toast.error(err.message || `Failed to update payment #${payment.id}`);
    } finally {
      setActionBusy(false);
    }
  }

  async function openDetails(payment) {
    setSelectedPayment(payment);
    setAuditLogs([]);
    try {
      const logs = await paymentsApi.getAuditLogs(payment.id);
      setAuditLogs(logs || []);
    } catch {
      // ignore if empty
    }
  }

  async function handleDownloadPdf(paymentId) {
    try {
      await paymentsApi.downloadReceiptPdf(paymentId);
      toast.success(`Receipt PDF downloaded for payment #${paymentId}`);
    } catch (err) {
      toast.error(err.message || 'Could not download PDF receipt');
    }
  }

  return (
    <>
      <div className="toolbar">
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Finance Control &amp; Verification</h2>
          <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 13.5 }}>
            Verify OTP-checked payments, confirm tuition &amp; service receipts, reject invalid slips, or issue refunds
          </p>
        </div>
        <div className="filter-row">
          <button className="btn btn-secondary btn-sm" onClick={() => fetchPayments(pageInfo.page)} disabled={loading}>
            <RefreshCw size={14} />
            Refresh
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setAddPaymentOpen(true)}>
            <PlusCircle size={15} />
            Add Payment
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filter-row">
            <select
              className="select"
              style={{ width: 170 }}
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s || 'ALL'} value={s}>
                  {s ? `Status: ${s}` : 'All Statuses'}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 220 }}
              value={filters.facultyId}
              onChange={(e) => setFilters((f) => ({ ...f, facultyId: e.target.value }))}
            >
              <option value="">All Faculties</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.facultyName}
                </option>
              ))}
            </select>

            <input
              className="input"
              style={{ width: 140 }}
              type="number"
              placeholder="Student ID"
              value={filters.studentId}
              onChange={(e) => setFilters((f) => ({ ...f, studentId: e.target.value }))}
            />

            <input
              className="input"
              style={{ width: 155 }}
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
              title="Start date"
            />
            <input
              className="input"
              style={{ width: 155 }}
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
              title="End date"
            />

            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setFilters({ status: '', facultyId: '', studentId: '', startDate: '', endDate: '' })}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        {payments.length === 0 ? (
          <EmptyState
            icon={Search}
            title={loading ? 'Loading payments...' : 'No matching payments'}
            description="Try clearing filters or wait for students to submit payments from the mobile app."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Faculty / Year</th>
                    <th>Payment For</th>
                    <th>Channel &amp; Ref</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => {
                    const detail = p.details?.[0];
                    return (
                      <tr key={p.id}>
                        <td className="mono">#{p.id}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.studentName || `Student #${p.studentId}`}</div>
                          <div className="text-muted" style={{ fontSize: 12 }}>{p.studentEmail || ''}</div>
                        </td>
                        <td>
                          <div style={{ fontSize: 13 }}>{p.facultyName || '—'}</div>
                          <div className="text-muted" style={{ fontSize: 12 }}>{p.academicYearLabel || ''}</div>
                        </td>
                        <td>
                          <span className="badge badge-neutral">
                            {p.paymentType === 'SERVICE' ? p.serviceFeeName || 'Service Fee' : 'Tuition Fee'}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{detail?.method || '—'}</div>
                          <div className="mono text-muted" style={{ fontSize: 11.5 }}>
                            {detail?.transactionRef || 'No ref'}
                          </div>
                        </td>
                        <td style={{ fontWeight: 800 }}>{formatMoney(p.totalPaid)}</td>
                        <td>
                          <StatusBadge status={p.status} />
                        </td>
                        <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                          {formatDateTime(p.paymentDate)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, flexWrap: 'wrap' }}>
                            {p.status === 'PENDING' && (
                              <button
                                className="btn btn-info btn-sm"
                                disabled={actionBusy}
                                onClick={() => handleStatusTransition(p, 'VERIFIED', 'Verified by portal')}
                                title="Verify payment"
                              >
                                <ShieldCheck size={14} /> Verify
                              </button>
                            )}
                            {(p.status === 'VERIFIED' || p.status === 'PENDING') && (
                              <>
                                <button
                                  className="btn btn-success btn-sm"
                                  disabled={actionBusy}
                                  onClick={() => handleStatusTransition(p, 'CONFIRMED', 'Confirmed & receipt issued')}
                                  title="Confirm payment & generate receipt"
                                >
                                  <CheckCircle2 size={14} /> Confirm
                                </button>
                                <button
                                  className="btn btn-danger btn-sm"
                                  disabled={actionBusy}
                                  onClick={() => {
                                    setRejectTarget(p);
                                    setRejectReason('');
                                  }}
                                  title="Reject payment"
                                >
                                  <XCircle size={14} /> Reject
                                </button>
                              </>
                            )}
                            {p.status === 'CONFIRMED' && (
                              <>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleDownloadPdf(p.id)}
                                  title="Download official PDF receipt"
                                >
                                  <Download size={14} /> PDF
                                </button>
                                <button
                                  className="btn btn-ghost btn-sm"
                                  disabled={actionBusy}
                                  onClick={() => handleStatusTransition(p, 'REFUNDED', 'Refunded by admin/finance')}
                                  title="Mark as refunded"
                                >
                                  <RotateCcw size={14} />
                                </button>
                              </>
                            )}
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => openDetails(p)}
                              title="View details & audit trail"
                            >
                              <Eye size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>
                Showing page {pageInfo.page + 1} of {Math.max(pageInfo.totalPages, 1)} ({pageInfo.totalElements} total)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={pageInfo.page <= 0}
                  onClick={() => fetchPayments(pageInfo.page - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={pageInfo.page + 1 >= pageInfo.totalPages}
                  onClick={() => fetchPayments(pageInfo.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Payment #${rejectTarget?.id}`}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </button>
            <button
              className="btn btn-danger"
              disabled={actionBusy || !rejectReason.trim()}
              onClick={() => handleStatusTransition(rejectTarget, 'REJECTED', rejectReason.trim())}
            >
              Confirm Rejection
            </button>
          </>
        }
      >
        <div className="form-field">
          <label className="form-label">Rejection Reason (required)</label>
          <textarea
            className="textarea"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g., Transaction reference not found in Bakong statement"
          />
        </div>
      </Modal>

      {/* Payment Details & Audit Trail Modal */}
      <Modal
        open={Boolean(selectedPayment)}
        onClose={() => setSelectedPayment(null)}
        title={`Payment #${selectedPayment?.id} Details`}
        wide
        footer={
          <>
            {selectedPayment?.status === 'CONFIRMED' && (
              <button className="btn btn-primary" onClick={() => handleDownloadPdf(selectedPayment.id)}>
                <FileText size={15} /> Download Official PDF Receipt
              </button>
            )}
            <button className="btn btn-secondary" onClick={() => setSelectedPayment(null)}>
              Close
            </button>
          </>
        }
      >
        {selectedPayment && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="form-grid">
              <div>
                <div className="text-muted" style={{ fontSize: 12 }}>Student</div>
                <div style={{ fontWeight: 700 }}>{selectedPayment.studentName}</div>
                <div style={{ fontSize: 12.5 }}>{selectedPayment.studentEmail}</div>
              </div>
              <div>
                <div className="text-muted" style={{ fontSize: 12 }}>Status &amp; Amount</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 2 }}>
                  <StatusBadge status={selectedPayment.status} />
                  <strong style={{ fontSize: 18 }}>{formatMoney(selectedPayment.totalPaid)}</strong>
                </div>
              </div>
              <div>
                <div className="text-muted" style={{ fontSize: 12 }}>Faculty / Academic Year</div>
                <div style={{ fontWeight: 600 }}>
                  {selectedPayment.facultyName || '—'} • {selectedPayment.academicYearLabel || '—'}
                </div>
              </div>
              <div>
                <div className="text-muted" style={{ fontSize: 12 }}>Receipt</div>
                <div className="mono" style={{ fontWeight: 700 }}>
                  {selectedPayment.receipt?.receiptNumber || 'Not issued yet'}
                </div>
              </div>
            </div>

            {selectedPayment.remarks && (
              <div style={{ background: 'var(--surface-muted)', padding: 12, borderRadius: 8, fontSize: 13 }}>
                <strong>Remarks:</strong> {selectedPayment.remarks}
              </div>
            )}

            <div>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>Audit Trail</div>
              {auditLogs.length === 0 ? (
                <div className="text-muted" style={{ fontSize: 13 }}>No audit log entries recorded for this payment.</div>
              ) : (
                <div className="table-wrap" style={{ border: '1px solid var(--border)', borderRadius: 8 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Action</th>
                        <th>Transition</th>
                        <th>Actor</th>
                        <th>Note</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((log, i) => (
                        <tr key={log.id || i}>
                          <td><span className="badge badge-neutral">{log.action}</span></td>
                          <td className="mono">{log.previousStatus || '—'} → {log.newStatus || '—'}</td>
                          <td>{log.actorUsername || log.performedBy || '—'}</td>
                          <td style={{ fontSize: 12.5 }}>{log.note || log.details || '—'}</td>
                          <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {formatDateTime(log.createdAt || log.timestamp)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <AddStudentPaymentModal
        open={addPaymentOpen}
        onClose={() => setAddPaymentOpen(false)}
        onCreated={() => fetchPayments(0)}
      />
    </>
  );
}
