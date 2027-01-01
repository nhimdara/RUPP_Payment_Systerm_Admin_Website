import { useState } from 'react';
import {
  LayoutDashboard,
  CreditCard,
  BarChart3,
  Users,
  Smartphone,
  Shield,
  Activity,
  LogOut,
  Menu,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { StatusBadge } from './components/UI';
import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/OverviewPage';
import PaymentsPage from './pages/PaymentsPage';
import ReportsPage from './pages/ReportsPage';
import StudentsPage from './pages/StudentsPage';
import MobileDataPage from './pages/MobileDataPage';
import UsersPage from './pages/UsersPage';
import AuditMonitoringPage from './pages/AuditMonitoringPage';

function DashboardShell() {
  const { user, logout, isAdmin } = useAuth();
  const [page, setPage] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { id: 'overview', label: 'Finance Overview', icon: LayoutDashboard, section: 'Finance Control' },
    { id: 'payments', label: 'Payments & Verify', icon: CreditCard, section: 'Finance Control' },
    { id: 'reports', label: 'Reports & Graphs', icon: BarChart3, section: 'Finance Control' },
    { id: 'students', label: 'Students & Gmail', icon: Users, section: 'Mobile App Control' },
    { id: 'mobile-data', label: 'Mobile App Data', icon: Smartphone, section: 'Mobile App Control' },
    ...(isAdmin
      ? [{ id: 'users', label: 'Users & Roles', icon: Shield, section: 'Administration' }]
      : []),
    { id: 'audit', label: 'Audit & Health', icon: Activity, section: 'Administration' },
  ];

  const currentNav = navItems.find((n) => n.id === page) || navItems[0];

  function selectPage(id) {
    setPage(id);
    setSidebarOpen(false);
  }

  let lastSection = '';

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <img src="/rupp-logo.png" alt="RUPP Logo" className="brand-logo" />
          <div>
            <div className="sidebar-title">RUPP Payment</div>
            <div className="sidebar-subtitle">Admin &amp; Finance Portal</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const showSection = item.section !== lastSection;
            lastSection = item.section;
            return (
              <div key={item.id}>
                {showSection && <div className="nav-section-label">{item.section}</div>}
                <button
                  className={`nav-item ${page === item.id ? 'active' : ''}`}
                  aria-current={page === item.id ? 'page' : undefined}
                  onClick={() => selectPage(item.id)}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </button>
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-avatar">
            {(user?.username || 'A').slice(0, 2).toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.username}
            </div>
            <div style={{ fontSize: 11, color: '#7fa592', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.email}
            </div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={logout}
            title="Sign out"
            style={{ color: '#b4cdbf', padding: 6 }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="topbar-title">{currentNav.label}</h1>
              <div className="topbar-sub">{currentNav.section}</div>
            </div>
          </div>
          <div className="topbar-right">
            <div className="topbar-user">
              <StatusBadge status={user?.role} />
              <div className="user-avatar" aria-hidden="true">
                {(user?.username || 'A').slice(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="page-content">
          {page === 'overview' && <OverviewPage onNavigate={selectPage} />}
          {page === 'payments' && <PaymentsPage />}
          {page === 'reports' && <ReportsPage />}
          {page === 'students' && <StudentsPage />}
          {page === 'mobile-data' && <MobileDataPage />}
          {page === 'users' && isAdmin && <UsersPage />}
          {page === 'audit' && <AuditMonitoringPage />}
        </main>
      </div>
    </div>
  );
}

function RootRouter() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
        Connecting to the payment server…
      </div>
    );
  }
  return user ? <DashboardShell /> : <LoginPage />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <RootRouter />
      </AuthProvider>
    </ToastProvider>
  );
}
