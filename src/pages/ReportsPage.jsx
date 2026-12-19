import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  RefreshCw,
  TrendingUp,
  PieChart as PieChartIcon,
  DollarSign,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
} from 'lucide-react';
import { reportsApi, facultiesApi, academicYearsApi } from '../api/services';
import { useToast } from '../context/ToastContext';
import { StatCard, StatusBadge, EmptyState, formatMoney, formatDateTime } from '../components/UI';

const CHART_COLORS = ['#0f8a4f', '#1d6fb8', '#e0a100', '#6d4bc3', '#0e9aa7', '#c62828'];
const STATUS_OPTIONS = ['', 'PENDING', 'VERIFIED', 'CONFIRMED', 'REJECTED', 'REFUNDED', 'CANCELLED'];

function DailyLineChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '44px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5 }}>
        No daily revenue points in the selected date range.
      </div>
    );
  }

  const width = 620;
  const height = 210;
  const padX = 42;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const values = data.map((d) => Number(d.totalRevenue || 0));
  const maxVal = Math.max(...values, 1);

  const points = data.map((d, idx) => {
    const x = data.length === 1 ? padX + innerW / 2 : padX + (idx / (data.length - 1)) * innerW;
    const y = padY + innerH - (Number(d.totalRevenue || 0) / maxVal) * innerH;
    return { x, y, raw: d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <linearGradient id="dailyAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f8a4f" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0f8a4f" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
        const y = padY + innerH * (1 - t);
        return (
          <g key={i}>
            <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#e1ebe4" strokeDasharray="3 3" />
            <text x={padX - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#67796e">
              ${Math.round(maxVal * t)}
            </text>
          </g>
        );
      })}

      {points.length > 1 && <path d={areaPath} fill="url(#dailyAreaGrad)" />}
      {points.length > 1 && (
        <path d={linePath} fill="none" stroke="#0f8a4f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      )}

      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="#ffffff" stroke="#0f8a4f" strokeWidth="2.2">
            <title>{`${p.raw.date}: ${formatMoney(p.raw.totalRevenue)} (${p.raw.transactionCount ?? 0} txns)`}</title>
          </circle>
          {(data.length <= 10 || i % Math.ceil(data.length / 8) === 0 || i === data.length - 1) && (
            <text x={p.x} y={height - 4} textAnchor="middle" fontSize="10" fill="#67796e">
              {String(p.raw.date || '').slice(5)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

function MonthlyBarGraph({ data }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '44px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5 }}>
        No monthly revenue data for this year.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((m) => Number(m.totalRevenue || 0)), 1);

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 210, paddingTop: 20 }}>
      {data.map((m, idx) => {
        const val = Number(m.totalRevenue || 0);
        const pct = Math.max((val / maxVal) * 100, val > 0 ? 6 : 2);
        const label = m.monthName ? m.monthName.slice(0, 3) : `M${m.month}`;
        return (
          <div
            key={idx}
            style={{
              flex: 1,
              minWidth: 22,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 6,
            }}
            title={`${m.monthName || label}: ${formatMoney(val)} (${m.transactionCount ?? 0} txns)`}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
              {val > 0 ? `$${Math.round(val)}` : ''}
            </div>
            <div
              style={{
                width: '100%',
                maxWidth: 34,
                height: `${pct}%`,
                background: 'linear-gradient(180deg, #35d58a 0%, #0b7040 100%)',
                borderRadius: '6px 6px 2px 2px',
              }}
            />
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
          </div>
        );
      })}
    </div>
  );
}

function FacultyDonutChart({ breakdown }) {
  const entries = Object.entries(breakdown || {}).map(([name, stat]) => ({
    name,
    amount: Number(stat.totalAmount ?? stat.totalRevenue ?? 0),
    count: Number(stat.count ?? stat.transactionCount ?? 0),
  }));

  const total = entries.reduce((acc, e) => acc + e.amount, 0);

  if (entries.length === 0 || total <= 0) {
    return (
      <div style={{ padding: '44px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5 }}>
        No faculty revenue breakdown for current filter.
      </div>
    );
  }

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
      <svg width="170" height="170" viewBox="0 0 170 170" style={{ flexShrink: 0 }}>
        <g transform="translate(85, 85) rotate(-90)">
          {entries.map((item, idx) => {
            const frac = item.amount / total;
            const dash = frac * circumference;
            const seg = (
              <circle
                key={item.name}
                r={radius}
                cx="0"
                cy="0"
                fill="transparent"
                stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                strokeWidth="24"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              >
                <title>{`${item.name}: ${formatMoney(item.amount)} (${Math.round(frac * 100)}%)`}</title>
              </circle>
            );
            offset += dash;
            return seg;
          })}
        </g>
        <text x="85" y="81" textAnchor="middle" fontSize="11" fill="#67796e" fontWeight="600">
          TOTAL
        </text>
        <text x="85" y="99" textAnchor="middle" fontSize="14" fill="#0e1f16" fontWeight="800">
          {formatMoney(total)}
        </text>
      </svg>

      <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {entries.map((item, idx) => {
          const pct = Math.round((item.amount / total) * 100);
          return (
            <div key={item.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: CHART_COLORS[idx % CHART_COLORS.length],
                    display: 'inline-block',
                  }}
                />
                <span style={{ fontWeight: 600 }}>{item.name}</span>
              </div>
              <div style={{ fontWeight: 700 }}>
                {formatMoney(item.amount)}{' '}
                <span className="text-muted" style={{ fontWeight: 500 }}>({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const toast = useToast();
  const currentYear = new Date().getFullYear();

  const [faculties, setFaculties] = useState([]);
  const [years, setYears] = useState([]);
  const [chartYear, setChartYear] = useState(currentYear);

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    facultyId: '',
    academicYearId: '',
    status: '',
  });

  const [summary, setSummary] = useState(null);
  const [daily, setDaily] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [reportPage, setReportPage] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([facultiesApi.list(), academicYearsApi.list()])
      .then(([f, y]) => {
        setFaculties(f || []);
        setYears(y || []);
      })
      .catch(() => {});
  }, []);

  const loadReports = useCallback(
    async (page = 0) => {
      setLoading(true);
      try {
        const [sumRes, payRes, dailyRes, monthlyRes] = await Promise.all([
          reportsApi.summary(filters),
          reportsApi.payments({ ...filters, page, size: 20, sortBy: 'paymentDate', sortDir: 'desc' }),
          reportsApi.dailyRevenue(filters.startDate || undefined, filters.endDate || undefined),
          reportsApi.monthlyRevenue(chartYear),
        ]);
        setSummary(sumRes);
        setReportPage({
          content: payRes?.content || [],
          page: payRes?.page ?? page,
          totalPages: payRes?.totalPages ?? 0,
          totalElements: payRes?.totalElements ?? 0,
        });
        setDaily(dailyRes || []);
        setMonthly(monthlyRes || []);
      } catch (err) {
        toast.error(err.message || 'Failed to generate report');
      } finally {
        setLoading(false);
      }
    },
    [filters, chartYear, toast]
  );

  useEffect(() => {
    loadReports(0);
  }, [loadReports]);

  const methodEntries = useMemo(() => {
    const raw = summary?.methodBreakdown || {};
    return Object.entries(raw).map(([method, stat]) => ({
      method,
      count: Number(stat.count || 0),
      totalAmount: Number(stat.totalAmount || 0),
    }));
  }, [summary]);

  const maxMethodAmount = Math.max(...methodEntries.map((m) => m.totalAmount), 1);

  function exportCsv() {
    const rows = reportPage.content;
    if (!rows.length) {
      toast.info('No report rows to export');
      return;
    }
    const headers = ['ID', 'Student', 'Email', 'Faculty', 'Academic Year', 'Type', 'Method', 'Transaction Ref', 'Amount', 'Status', 'Payment Date'];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...rows.map((p) =>
        [
          p.id,
          p.studentName,
          p.studentEmail,
          p.facultyName,
          p.academicYearLabel,
          p.paymentType === 'SERVICE' ? p.serviceFeeName || 'SERVICE' : 'TUITION',
          p.details?.[0]?.method || '',
          p.details?.[0]?.transactionRef || '',
          p.totalPaid,
          p.status,
          p.paymentDate,
        ]
          .map(escape)
          .join(',')
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rupp-financial-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast.success('CSV report exported');
  }

  return (
    <>
      <div className="toolbar">
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Financial Reports &amp; Graphs</h2>
          <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 13.5 }}>
            Filterable revenue reports, interactive trend graphs, faculty distribution charts, and CSV/PDF export
          </p>
        </div>
        <div className="filter-row no-print">
          <button className="btn btn-secondary btn-sm" onClick={() => loadReports(reportPage.page)} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="btn btn-secondary btn-sm" onClick={exportCsv}>
            <Download size={14} /> Export CSV
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
            <Printer size={14} /> Print Report
          </button>
        </div>
      </div>

      <div className="card no-print">
        <div className="card-body">
          <div className="filter-row">
            <input
              className="input"
              style={{ width: 155 }}
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
              title="Start Date"
            />
            <input
              className="input"
              style={{ width: 155 }}
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
              title="End Date"
            />
            <select
              className="select"
              style={{ width: 210 }}
              value={filters.facultyId}
              onChange={(e) => setFilters((f) => ({ ...f, facultyId: e.target.value }))}
            >
              <option value="">All Faculties</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>{f.facultyName}</option>
              ))}
            </select>
            <select
              className="select"
              style={{ width: 170 }}
              value={filters.academicYearId}
              onChange={(e) => setFilters((f) => ({ ...f, academicYearId: e.target.value }))}
            >
              <option value="">All Academic Years</option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>{y.yearLabel}</option>
              ))}
            </select>
            <select
              className="select"
              style={{ width: 165 }}
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s || 'ALL'} value={s}>{s || 'All Statuses'}</option>
              ))}
            </select>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setFilters({ startDate: '', endDate: '', facultyId: '', academicYearId: '', status: '' })}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Filtered Revenue"
          value={formatMoney(summary?.totalRevenue)}
          hint={`${summary?.confirmedCount ?? 0} confirmed`}
          icon={DollarSign}
          tone="success"
        />
        <StatCard
          label="Pending Amount"
          value={formatMoney(summary?.totalPendingAmount)}
          hint={`${summary?.pendingCount ?? 0} pending • ${summary?.verifiedCount ?? 0} verified`}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Total Transactions"
          value={summary?.totalTransactions ?? 0}
          hint={`${summary?.rejectedCount ?? 0} rejected • ${summary?.refundedCount ?? 0} refunded`}
          icon={CheckCircle2}
          tone="info"
        />
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Daily Revenue Graph</h3>
              <p className="card-subtitle">Confirmed collections by day</p>
            </div>
            <TrendingUp size={18} color="var(--brand)" />
          </div>
          <div className="card-body">
            <DailyLineChart data={daily} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Monthly Revenue Graph</h3>
              <p className="card-subtitle">12-month performance</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <select
                className="select"
                style={{ width: 95, padding: '5px 8px', fontSize: 12.5 }}
                value={chartYear}
                onChange={(e) => setChartYear(Number(e.target.value))}
              >
                {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
              <BarChart3 size={18} color="var(--info)" />
            </div>
          </div>
          <div className="card-body">
            <MonthlyBarGraph data={monthly} />
          </div>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Faculty Revenue Share</h3>
              <p className="card-subtitle">Proportional breakdown for active filters</p>
            </div>
            <PieChartIcon size={18} color="var(--text-muted)" />
          </div>
          <div className="card-body">
            <FacultyDonutChart breakdown={summary?.facultyBreakdown} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Payment Method Volume</h3>
              <p className="card-subtitle">KHQR Bakong, ABA PayWay, Wing, ACLEDA, Cash</p>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {methodEntries.length === 0 ? (
              <div className="text-muted" style={{ fontSize: 13.5, textAlign: 'center', padding: 28 }}>
                No payment method records for active filters.
              </div>
            ) : (
              methodEntries.map((m, idx) => {
                const pct = Math.round((m.totalAmount / maxMethodAmount) * 100);
                return (
                  <div key={m.method}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                      <span style={{ fontWeight: 700 }}>{m.method}</span>
                      <span style={{ fontWeight: 700 }}>
                        {formatMoney(m.totalAmount)}{' '}
                        <span className="text-muted" style={{ fontWeight: 500 }}>({m.count} txns)</span>
                      </span>
                    </div>
                    <div style={{ height: 9, background: '#e8f6ee', borderRadius: 999, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: CHART_COLORS[idx % CHART_COLORS.length],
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
            <h3 className="card-title">Detailed Payments Report</h3>
            <p className="card-subtitle">{reportPage.totalElements} matching records</p>
          </div>
          <FileSpreadsheet size={18} color="var(--text-muted)" />
        </div>

        {reportPage.content.length === 0 ? (
          <EmptyState title="No report records" description="Adjust filters to view payment report rows." />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Faculty / Year</th>
                    <th>For</th>
                    <th>Channel</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {reportPage.content.map((p) => (
                    <tr key={p.id}>
                      <td className="mono">#{p.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.studentName}</div>
                        <div className="text-muted" style={{ fontSize: 12 }}>{p.studentEmail}</div>
                      </td>
                      <td>
                        <div>{p.facultyName || '—'}</div>
                        <div className="text-muted" style={{ fontSize: 12 }}>{p.academicYearLabel || ''}</div>
                      </td>
                      <td>{p.paymentType === 'SERVICE' ? p.serviceFeeName || 'Service' : 'Tuition'}</td>
                      <td className="mono">{p.details?.[0]?.method || '—'}</td>
                      <td style={{ fontWeight: 700 }}>{formatMoney(p.totalPaid)}</td>
                      <td><StatusBadge status={p.status} /></td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{formatDateTime(p.paymentDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination no-print">
              <span>
                Page {reportPage.page + 1} of {Math.max(reportPage.totalPages, 1)} ({reportPage.totalElements} total)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={reportPage.page <= 0}
                  onClick={() => loadReports(reportPage.page - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={reportPage.page + 1 >= reportPage.totalPages}
                  onClick={() => loadReports(reportPage.page + 1)}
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
