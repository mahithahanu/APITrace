import { useState } from 'react'
import { ArrowRight, Activity, Eye, EyeOff, KeyRound, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useAuth } from './auth/useAuth'
import { api } from './lib/api'
import DashboardOverview from './pages/DashboardOverview'
import ProjectsPage from './pages/ProjectsPage'
import ProjectDetailsPage from './pages/ProjectDetailsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import ErrorsPage from './pages/ErrorsPage'
import IntegrationGuidePage from './pages/IntegrationGuidePage'
import SettingsPage from './pages/SettingsPage'
import DashboardProjectProvider from './context/DashboardProjectProvider'
import './App.css'

function Brand({ compact = false }) {
  return (
    <Link className={`brand${compact ? ' brand-compact' : ''}`} to="/">
      <span className="brand-mark"><Activity size={19} strokeWidth={2.5} /></span>
      <span>trace<span className="brand-light">lite</span></span>
    </Link>
  )
}

function AuthLayout({ children, mode }) {
  return (
    <main className="auth-page">
      <section className="auth-aside">
        <div className="aside-glow" />
        <Brand />
        <div className="aside-content">
          <div className="eyebrow"><span className="pulse-dot" /> API OBSERVABILITY, SIMPLIFIED</div>
          <h1>Know what your<br />APIs are <span>doing.</span></h1>
          <p>Catch issues early, understand performance, and keep every endpoint in check.</p>
          <div className="feature-list">
            <div><span className="feature-icon"><Activity size={17} /></span><span>Real-time API performance insights</span></div>
            <div><span className="feature-icon"><KeyRound size={17} /></span><span>Secure, project-scoped API keys</span></div>
            <div><span className="feature-icon"><LockKeyhole size={17} /></span><span>Your data stays yours</span></div>
          </div>
        </div>
        <div className="aside-footer">© 2026 TraceLite <span>•</span> Built for developers</div>
      </section>

      <section className="auth-main">
        <div className="mobile-brand"><Brand compact /></div>
        <div className="auth-card">
          {children}
        </div>
        <div className="auth-footer">
          {mode === 'login' ? 'New to TraceLite?' : 'Already have an account?'}{' '}
          <Link to={mode === 'login' ? '/register' : '/login'}>
            {mode === 'login' ? 'Create an account' : 'Log in'}
          </Link>
        </div>
      </section>
    </main>
  )
}

function FormField({ id, label, type, value, onChange, placeholder, icon: Icon, autoComplete, suffix }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <Icon className="input-icon" size={18} />
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
        />
        {suffix}
      </div>
    </div>
  )
}

function getErrorMessage(error) {
  const data = error.response?.data
  if (data?.details?.length) return data.details.map((item) => item.message).join(' ')
  return data?.error || data?.message || 'Something went wrong. Please try again.'
}

function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/api/auth/login', values)
      login(data.token, data.user)
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout mode="login">
      <div className="form-heading">
        <div className="form-kicker">WELCOME BACK</div>
        <h2>Sign in to your account</h2>
        <p>Enter your details to continue to TraceLite.</p>
      </div>
      <form onSubmit={handleSubmit}>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <FormField
          id="email"
          label="Email address"
          type="email"
          value={values.email}
          onChange={(event) => setValues({ ...values, email: event.target.value })}
          placeholder="you@company.com"
          icon={Mail}
          autoComplete="email"
        />
        <FormField
          id="password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          value={values.password}
          onChange={(event) => setValues({ ...values, password: event.target.value })}
          placeholder="Enter your password"
          icon={LockKeyhole}
          autoComplete="current-password"
          suffix={
            <button className="password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          }
        />
        <button className="submit-button" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" /> Signing in...</> : <>Sign in <ArrowRight size={17} /></>}
        </button>
      </form>
      <div className="form-bottom">Secure access to your API workspace</div>
    </AuthLayout>
  )
}

function RegisterPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (values.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (values.password !== values.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await api.post('/api/auth/register', {
        name: values.name,
        email: values.email,
        password: values.password,
      })
      setSuccess('Account created successfully. Signing you in...')
      const { data } = await api.post('/api/auth/login', {
        email: values.email,
        password: values.password,
      })
      login(data.token, data.user)
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout mode="register">
      <div className="form-heading">
        <div className="form-kicker">GET STARTED FOR FREE</div>
        <h2>Create your account</h2>
        <p>Start monitoring your APIs in minutes.</p>
      </div>
      <form onSubmit={handleSubmit}>
        {error && <div className="form-alert" role="alert">{error}</div>}
        {success && <div className="form-success" role="status">{success}</div>}
        <FormField
          id="name"
          label="Full name"
          type="text"
          value={values.name}
          onChange={(event) => setValues({ ...values, name: event.target.value })}
          placeholder="Your name"
          icon={UserRound}
          autoComplete="name"
        />
        <FormField
          id="email"
          label="Email address"
          type="email"
          value={values.email}
          onChange={(event) => setValues({ ...values, email: event.target.value })}
          placeholder="you@company.com"
          icon={Mail}
          autoComplete="email"
        />
        <FormField
          id="password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          value={values.password}
          onChange={(event) => setValues({ ...values, password: event.target.value })}
          placeholder="At least 8 characters"
          icon={LockKeyhole}
          autoComplete="new-password"
          suffix={
            <button className="password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          }
        />
        <FormField
          id="confirmPassword"
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          value={values.confirmPassword}
          onChange={(event) => setValues({ ...values, confirmPassword: event.target.value })}
          placeholder="Re-enter your password"
          icon={LockKeyhole}
          autoComplete="new-password"
        />
        <button className="submit-button" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" /> Creating account...</> : <>Create account <ArrowRight size={17} /></>}
        </button>
      </form>
      <div className="form-bottom">By continuing, you agree to our Terms of Service.</div>
    </AuthLayout>
  )
}

function DashboardPage() {
  return <DashboardOverview />
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <div className="route-loading"><span className="spinner" /> Loading your session...</div>
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <DashboardProjectProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/projects" element={<ProtectedRoute><ProjectsPage /></ProtectedRoute>} />
        <Route path="/projects/:projectId" element={<ProtectedRoute><ProjectDetailsPage /></ProtectedRoute>} />
        <Route path="/dashboard/projects" element={<Navigate to="/projects" replace />} />
        <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
        <Route path="/dashboard/analytics" element={<Navigate to="/analytics" replace />} />
        <Route path="/errors" element={<ProtectedRoute><ErrorsPage /></ProtectedRoute>} />
        <Route path="/dashboard/errors" element={<Navigate to="/errors" replace />} />
        <Route path="/integration" element={<ProtectedRoute><IntegrationGuidePage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/dashboard/settings" element={<Navigate to="/settings" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </DashboardProjectProvider>
  )
}
