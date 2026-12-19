import { useCallback, useEffect, useState } from 'react';
import { Activity, Database, Server, Cpu, RefreshCw, ShieldAlert } from 'lucide-react';
import { auditLogsApi, monitoringApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatCard, StatusBadge, EmptyState, formatDateTime } from '../components/UI';

export default function AuditMonitoringPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [metrics, setMetrics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [pageInfo, setPageInfo] = useState({ page: 0, totalPages: 0, totalElements: 0 });
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(
    async (page = 0) => {
      setLoading(true);
      try {
        const [auditRes, statsRes] = await Promise.all([
          auditLogsApi.list({
            action: actionFilter || undefined,
            page,
            size: 20,
          }),
          isAdmin ? monitoringApi.stats() : Promise.resolve(null),
        ]);
        setLogs(auditRes?.content || auditRes?.items || []);
        setPageInfo({
          page: auditRes?.page ?? page,
          totalPages: auditRes?.totalPages ?? 1,
          totalElements: auditRes?.totalElements ?? (auditRes?.content?.length || 0),
        });
        if (statsRes) setMetrics(statsRes);
      } catch (err) {
        toast.error(err.message || 'Failed to load audit & monitoring data');
      } finally {
        setLoading(false);
      }
    },
    [actionFilter, isAdmin, toast]
  );

  useEffect(() => {
    loadData(0);
  }, [loadData]);

  const memPct = metrics?.totalMemoryMb
    ? Math.round((metrics.usedMemoryMb / metrics.totalMemoryMb) * 100)
    : 0;

  return (
    <>
      <div className="toolbar">
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Audit Logs &amp; System Health</h2>
          <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 13.5 }}>
            Immutable payment verification trail and live Spring Boot + PostgreSQL health metrics
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => loadData(pageInfo.page)} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {isAdmin && metrics && (
        <>
          <div className="stats-grid">
            <StatCard
              label="Backend Status"
              value={metrics.systemStatus || 'UP'}
              hint={`Uptime: ${Math.floor((metrics.uptimeSeconds || 0) / 60)}m`}
              icon={Server}
              tone="success"
            />
            <StatCard
              label="PostgreSQL Database"
              value={metrics.databaseStatus || 'CONNECTED'}
              hint={`${metrics.totalPayments ?? 0} payments • ${metrics.totalReceipts ?? 0} receipts`}
              icon={Database}
              tone="info"
            />
            <StatCard
              label="JVM Memory Usage"
              value={`${metrics.usedMemoryMb} / ${metrics.totalMemoryMb} MB`}
              hint={`${memPct}% used • ${metrics.freeMemoryMb} MB free`}
              icon={Cpu}
              tone="warning"
            />
            <StatCard
              label="Mobile & Portal Entities"
              value={`${metrics.totalStudents ?? 0} Students`}
              hint={`${metrics.totalUsers ?? 0} users • ${metrics.totalFaculties ?? 0} faculties • ${metrics.totalMajors ?? 0} majors`}
              icon={Activity}
              tone="purple"
            />
          </div>
        </>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Payment Audit Trail</h3>
            <p className="card-subtitle">Every status transition, OTP verification, confirmation, and rejection</p>
          </div>
          <select
            className="select"
            style={{ width: 210 }}
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <option value="">All Audit Actions</option>
            <option value="PAYMENT_CREATED">PAYMENT_CREATED</option>
            <option value="OTP_REQUESTED">OTP_REQUESTED</option>
            <option value="OTP_VERIFIED">OTP_VERIFIED</option>
            <option value="STATUS_CHANGED">STATUS_CHANGED</option>
            <option value="PAYMENT_CONFIRMED">PAYMENT_CONFIRMED</option>
            <option value="PAYMENT_REJECTED">PAYMENT_REJECTED</option>
          </select>
        </div>

        {logs.length === 0 ? (
          <EmptyState icon={ShieldAlert} title={loading ? 'Loading audit logs...' : 'No audit logs found'} />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Payment ID</th>
                    <th>Action</th>
                    <th>Status Transition</th>
                    <th>Actor</th>
                    <th>Note</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, i) => (
                    <tr key={log.id || i}>
                      <td className="mono">#{log.paymentId}</td>
                      <td><span className="badge badge-neutral">{log.action}</span></td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {log.previousStatus && <StatusBadge status={log.previousStatus} />}
                          {log.previousStatus && <span>→</span>}
                          {log.newStatus && <StatusBadge status={log.newStatus} />}
                        </div>
                      </td>
                      <td className="mono">{log.actorUsername || log.performedBy || '—'}</td>
                      <td style={{ fontSize: 12.5 }}>{log.note || log.details || '—'}</td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        {formatDateTime(log.createdAt || log.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>
                Page {pageInfo.page + 1} of {Math.max(pageInfo.totalPages, 1)} ({pageInfo.totalElements} events)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={pageInfo.page <= 0}
                  onClick={() => loadData(pageInfo.page - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={pageInfo.page + 1 >= pageInfo.totalPages}
                  onClick={() => loadData(pageInfo.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
