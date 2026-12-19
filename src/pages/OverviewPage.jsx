import { useCallback, useEffect, useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Clock,
  Calendar,
  RefreshCw,
  ArrowRight,
  CreditCard,
  Building2,
} from 'lucide-react';
import { reportsApi, paymentsApi } from '../api/services';
import { useToast } from '../context/ToastContext';
import { StatCard, StatusBadge, formatMoney, formatDateTime, EmptyState } from '../components/UI';

function RevenueBarChart({ items, labelKey, valueKey }) {
  if (!items || items.length === 0) {
    return (
      <div style={{ padding: '36px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5 }}>
        No revenue data available for this period.
      </div>
    );
  }

  const maxVal = Math.max(...items.map((i) => Number(i[valueKey] || 0)), 1);

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 190, paddingTop: 18 }}>
      {items.map((item, idx) => {
        const val = Number(item[valueKey] || 0);
        const pct = Math.max((val / maxVal) * 100, val > 0 ? 6 : 2);
        return (
          <div
            key={idx}
            style={{
              flex: 1,
              minWidth: 28,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              height: '100%',
              justifyContent: 'flex-end',
              gap: 6,
            }}
            title={`${item[labelKey]}: ${formatMoney(val)}`}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
              {val > 0 ? `$${Math.round(val)}` : ''}
            </div>
            <div
              style={{
                width: '100%',
                maxWidth: 38,
                height: `${pct}%`,
                background: 'linear-gradient(180deg, #a8242b 0%, #6f151a 100%)',
                borderRadius: '6px 6px 2px 2px',
                transition: 'height 0.25s ease',
              }}
            />
            <div
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}
            >
              {item[labelKey]}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function OverviewPage({ onNavigate }) {
  const toast = useToast();
  const [summary, setSummary] = useState(null);
  const [faculties, setFaculties] = useState([]);
  const [methods, setMethods] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [chartMode, setChartMode] = useState('monthly');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, facRes, methRes, payRes] = await Promise.all([
        reportsApi.financialSummary(),
        reportsApi.facultyBreakdown(),
        reportsApi.paymentMethods(),
        paymentsApi.search({ page: 0, size: 6, sortBy: 'paymentDate', sortDir: 'desc' }),
      ]);
      setSummary(sumRes);
      setFaculties(facRes || []);
      setMethods(methRes || []);
      setRecentPayments(payRes?.content || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load financial overview');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const monthlyItems = (summary?.monthlyBreakdown || []).map((m) => ({
    label: m.monthName ? m.monthName.slice(0, 3) : `M${m.month}`,
    total: Number(m.totalRevenue || 0),
  }));

  const dailyItems = (summary?.dailyBreakdown || []).slice(-10).map((d) => ({
    label: String(d.date || '').slice(5),
    total: Number(d.totalRevenue || 0),
  }));

  const maxFacultyRev = Math.max(...faculties.map((f) => Number(f.totalRevenue || 0)), 1);

  return (
    <>
      <div className="toolbar">
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Financial Overview</h2>
          <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 13.5 }}>
            Real-time tuition &amp; campus service revenue, verification queue, and channel metrics
          </p>
        </div>
        <div className="filter-row">
          <button className="btn btn-secondary btn-sm" onClick={loadData} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Refresh
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('payments')}>
            Verify Payments
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Total Revenue Collected"
          value={formatMoney(summary?.totalRevenue)}
          hint={`${summary?.confirmedCount ?? 0} confirmed transactions`}
          icon={DollarSign}
          tone="success"
        />
        <StatCard
          label="Current Month Revenue"
          value={formatMoney(summary?.currentMonthRevenue)}
          hint="Confirmed this month"
          icon={Calendar}
          tone="info"
        />
        <StatCard
          label="Today's Revenue"
          value={formatMoney(summary?.todayRevenue)}
          hint="Collected today"
          icon={TrendingUp}
          tone="brand"
        />
        <StatCard
          label="Pending Amount"
          value={formatMoney(summary?.totalPendingAmount)}
          hint={`${(summary?.pendingCount ?? 0) + (summary?.verifiedCount ?? 0)} awaiting action`}
          icon={Clock}
          tone="warning"
        />
      </div>

      <div className="card">
        <div className="card-body" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
            Transaction Pipeline ({summary?.totalTransactions ?? 0} total):
          </span>
          <span className="badge badge-warning">Pending: {summary?.pendingCount ?? 0}</span>
          <span className="badge badge-info">OTP Verified: {summary?.verifiedCount ?? 0}</span>
          <span className="badge badge-success">Confirmed: {summary?.confirmedCount ?? 0}</span>
          <span className="badge badge-danger">Rejected: {summary?.rejectedCount ?? 0}</span>
          <span className="badge badge-purple">Refunded: {summary?.refundedCount ?? 0}</span>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Revenue Trend</h3>
              <p className="card-subtitle">Confirmed revenue over time</p>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`btn btn-sm ${chartMode === 'monthly' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setChartMode('monthly')}
              >
                Monthly
              </button>
              <button
                className={`btn btn-sm ${chartMode === 'daily' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setChartMode('daily')}
              >
                Daily
              </button>
            </div>
          </div>
          <div className="card-body">
            <RevenueBarChart
              items={chartMode === 'monthly' ? monthlyItems : dailyItems}
              labelKey="label"
              valueKey="total"
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Revenue by Faculty</h3>
              <p className="card-subtitle">Distribution across RUPP faculties</p>
            </div>
            <Building2 size={18} color="var(--text-muted)" />
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {faculties.length === 0 ? (
              <div className="text-muted" style={{ fontSize: 13.5, textAlign: 'center', padding: 24 }}>
                No faculty revenue data yet.
              </div>
            ) : (
              faculties.map((f, i) => {
                const amt = Number(f.totalRevenue || 0);
                const pct = Math.round((amt / maxFacultyRev) * 100);
                return (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                      <span style={{ fontWeight: 600 }}>{f.facultyName || 'Unassigned'}</span>
                      <span style={{ fontWeight: 700 }}>
                        {formatMoney(amt)}{' '}
                        <span className="text-muted" style={{ fontWeight: 500 }}>
                          ({f.transactionCount ?? 0} txns)
                        </span>
                      </span>
                    </div>
                    <div style={{ height: 8, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: 'var(--brand)',
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Payment Channels</h3>
            <p className="card-subtitle">Volume by mobile banking &amp; cash method</p>
          </div>
          <CreditCard size={18} color="var(--text-muted)" />
        </div>
        <div className="card-body">
          {methods.length === 0 ? (
            <div className="text-muted" style={{ fontSize: 13.5 }}>No payment channel data yet.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              {methods.map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: 14,
                    background: 'var(--surface-muted)',
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>
                    {m.paymentMethod}
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>
                    {formatMoney(m.totalRevenue)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {m.transactionCount ?? 0} transactions
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Recent Transactions</h3>
            <p className="card-subtitle">Latest mobile &amp; tuition submissions</p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('payments')}>
            Manage All Payments
          </button>
        </div>
        {recentPayments.length === 0 ? (
          <EmptyState title="No payments yet" description="Submitted student payments will appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student</th>
                  <th>Type</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">#{p.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.studentName || '—'}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>{p.studentEmail || ''}</div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">
                        {p.paymentType === 'SERVICE' ? p.serviceFeeName || 'SERVICE' : 'TUITION'}
                      </span>
                    </td>
                    <td>{p.details?.[0]?.method || '—'}</td>
                    <td style={{ fontWeight: 700 }}>{formatMoney(p.totalPaid)}</td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{formatDateTime(p.paymentDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
