import { useState } from 'react';
import { BarChart3, Boxes, ShieldCheck, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function LoginPage() {
  const { login, register, registrationEnabled } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isRegister = mode === 'register' && registrationEnabled;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="brand-mark" style={{ width: 42, height: 42 }}>
              <Boxes size={22} />
            </span>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>StockFlow</div>
              <div style={{ fontSize: 12.5, color: '#93c5fd' }}>Warehouse & Inventory Management</div>
            </div>
          </div>

          <h1 style={{ fontSize: 36, lineHeight: 1.18, marginTop: 44, letterSpacing: '-0.03em' }}>
            Real-time control over every SKU, movement, and reorder point.
          </h1>
          <p style={{ marginTop: 14, color: '#cbd5e1', fontSize: 15, maxWidth: 460 }}>
            Track warehouse inventory, prevent stockouts, record auditable stock adjustments, and monitor valuation from one central dashboard.
          </p>

          <div className="auth-hero-features">
            <div className="auth-hero-item">
              <span className="auth-hero-icon"><BarChart3 size={16} /></span>
              <div>
                <strong style={{ color: '#fff', display: 'block' }}>Live inventory analytics</strong>
                Instant visibility into total units, stock valuation, and 14-day movement trends.
              </div>
            </div>
            <div className="auth-hero-item">
              <span className="auth-hero-icon"><ShieldCheck size={16} /></span>
              <div>
                <strong style={{ color: '#fff', display: 'block' }}>Atomic, auditable updates</strong>
                Every stock-in, dispatch, return, and write-off is validated server-side and logged with user attribution.
              </div>
            </div>
            <div className="auth-hero-item">
              <span className="auth-hero-icon"><Truck size={16} /></span>
              <div>
                <strong style={{ color: '#fff', display: 'block' }}>Categories & suppliers</strong>
                Organize products by category, track vendor contacts, and respond early to reorder warnings.
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12, color: '#94a3b8' }}>
          StockFlow — Business Inventory Platform · Ready for Docker & AWS Deployment
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
              {isRegister ? 'Create an account' : 'Sign in to StockFlow'}
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 4 }}>
              {isRegister
                ? 'First account on a fresh database receives admin access.'
                : 'Enter your credentials to access your warehouse workspace.'}
            </p>
          </div>

          {error ? <div className="alert alert-danger">{error}</div> : null}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {isRegister ? (
              <div className="field">
                <label className="field-label" htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  className="input"
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            ) : null}

            <div className="field">
              <label className="field-label" htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                className="input"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className="input"
                placeholder={isRegister ? 'Minimum 8 chars with letters & numbers' : 'Enter password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={isRegister ? 'new-password' : 'current-password'}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', height: 40, marginTop: 4 }}
              disabled={submitting}
            >
              {submitting ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          {registrationEnabled ? (
            <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
              {isRegister ? 'Already have an account? ' : "Don't have an account? "}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--accent)', padding: '0 4px', height: 'auto' }}
                onClick={() => {
                  setError('');
                  setMode(isRegister ? 'login' : 'register');
                }}
              >
                {isRegister ? 'Sign in' : 'Create one'}
              </button>
            </div>
          ) : null}

          {!isRegister && import.meta.env.DEV ? (
            <div className="demo-box">
              <strong>Demo accounts (after running seed script):</strong>
              <span>Admin: <code className="mono">admin@stockflow.local</code> / <code className="mono">Admin123!</code></span>
              <span>Staff: <code className="mono">staff@stockflow.local</code> / <code className="mono">Staff123!</code></span>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
