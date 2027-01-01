import { useState } from 'react';
import { ShieldCheck, Lock, User, ArrowRight, Eye, EyeOff, Wallet, BadgeCheck, LineChart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const [usernameOrEmail, setUsernameOrEmail] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(usernameOrEmail.trim(), password);
      toast.success(`Welcome back, ${user.username}`);
    } catch (err) {
      setError(err.message || 'Wrong username or password. Check both and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(user, pass) {
    setUsernameOrEmail(user);
    setPassword(pass);
    setError('');
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src="/rupp-logo.png" alt="RUPP Logo" className="brand-logo" />
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: '#fff' }}>Royal University of Phnom Penh</div>
            <div style={{ fontSize: 12, color: '#9bc4b0' }}>Official Tuition &amp; Fee System</div>
          </div>
        </div>
        <div>
          <h2>Every payment, verified and on record.</h2>
          <p>
            Track tuition and campus service payments, confirm transfers, and keep the student
            mobile app in sync from one place.
          </p>
          <div className="login-points">
            <div className="login-point">
              <span><Wallet size={17} /></span>
              Review and verify incoming payments
            </div>
            <div className="login-point">
              <span><LineChart size={17} /></span>
              See revenue by faculty, month and payment method
            </div>
            <div className="login-point">
              <span><BadgeCheck size={17} /></span>
              Every action is logged for audit
            </div>
          </div>
        </div>
        <div style={{ fontSize: 12.5, color: '#7fa592' }}>Admin &amp; Finance Portal</div>
      </section>

      <section className="login-panel">
      <div className="login-card">
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em' }}>Sign in</h1>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-muted)' }}>
            Use your RUPP staff account to open the dashboard.
          </p>
        </div>

        {error && (
          <div
            style={{
              background: 'var(--danger-bg)',
              border: '1px solid var(--danger-border)',
              color: 'var(--danger)',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 13,
              marginBottom: 16,
              fontWeight: 500,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-field">
            <label className="form-label" htmlFor="login-user">Username or email</label>
            <div style={{ position: 'relative' }}>
              <User
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                id="login-user"
                autoComplete="username"
                className="input"
                style={{ paddingLeft: 36, height: 44 }}
                type="text"
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                placeholder="admin or admin@rupp.edu.kh"
                required
                autoFocus
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="login-pass">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                id="login-pass"
                autoComplete="current-password"
                className="input"
                style={{ paddingLeft: 36, paddingRight: 42, height: 44 }}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button className="btn btn-primary" type="submit" disabled={submitting} style={{ marginTop: 6, height: 46, fontSize: 14.5 }}>
            {submitting ? 'Signing in…' : 'Sign in'}
            <ArrowRight size={16} />
          </button>
        </form>

        <div
          style={{
            marginTop: 22,
            paddingTop: 18,
            borderTop: '1px solid var(--border)',
          }}
        >
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--text-muted)',
              marginBottom: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <ShieldCheck size={14} /> Try a demo account
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('admin', 'admin123')}
            >
              Admin
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('finance', 'finance123')}
            >
              Finance staff
            </button>
          </div>
        </div>
      </div>
      </section>
    </div>
  );
}
