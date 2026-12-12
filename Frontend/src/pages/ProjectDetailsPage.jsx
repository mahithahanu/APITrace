import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, ArrowLeft, CalendarDays, Check, Copy, KeyRound, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import ApiKeyReveal from '../components/projects/ApiKeyReveal'
import { deleteProject, fetchProject, fetchProjects, regenerateProjectApiKey } from '../services/dashboardApi'

function getErrorMessage(error) {
  if (error.response?.status === 401) return 'Your session has expired. Please sign in again.'
  if (error.response?.status === 404) return 'Project not found or you do not have access to it.'
  return error.response?.data?.error || 'Unable to complete that request. Please try again.'
}

function formatDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'long', day: 'numeric' }).format(date)
}

export default function ProjectDetailsPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [newApiKey, setNewApiKey] = useState('')
  const [copiedId, setCopiedId] = useState(false)

  const loadProjectData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [projectData, projectList] = await Promise.all([
        fetchProject(projectId),
        fetchProjects(),
      ])
      setProject(projectData)
      setProjects(projectList)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    Promise.resolve().then(loadProjectData)
  }, [loadProjectData])

  async function copyProjectId() {
    try {
      await navigator.clipboard.writeText(project.id)
      setCopiedId(true)
      window.setTimeout(() => setCopiedId(false), 1800)
    } catch {
      setError('Could not access the clipboard. Select and copy the project ID manually.')
    }
  }

  async function handleRegenerateKey() {
    if (busy) return
    const confirmed = window.confirm(
      'Regenerate this project API key?\n\nThe current key will become invalid immediately. Any SDK configured with it will stop sending metrics until you update the key.',
    )
    if (!confirmed) return

    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await regenerateProjectApiKey(projectId)
      setProject(result.project)
      setNewApiKey(result.apiKey)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (busy || !project) return
    const confirmed = window.confirm(
      `Delete "${project.name}"?\n\nThe project will be removed. The current backend does not cascade-delete its metrics, so existing monitoring data may remain.`,
    )
    if (!confirmed) return

    setBusy(true)
    setError('')
    try {
      await deleteProject(projectId)
      navigate('/projects', { replace: true, state: { notice: `"${project.name}" was deleted.` } })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const selectedProjectId = projects.some((item) => item.id === projectId) ? projectId : ''

  return (
    <DashboardLayout
      projects={projects}
      selectedProjectId={selectedProjectId}
      onProjectChange={(id) => navigate(`/projects/${encodeURIComponent(id)}`)}
    >
      <main className="projects-content project-detail-content">
        <Link className="back-to-projects" to="/projects"><ArrowLeft size={15} /> All projects</Link>
        {error && <div className="projects-alert" role="alert"><span>{error}</span><button type="button" onClick={loadProjectData}>Retry</button></div>}
        {notice && <div className="projects-notice" role="status">{notice}</div>}

        {loading ? (
          <div className="projects-state"><span className="dashboard-spinner" /> Loading project details…</div>
        ) : !project ? (
          <section className="projects-empty">
            <div className="projects-empty-icon error-empty-icon"><AlertTriangle size={23} /></div>
            <h2>Project unavailable</h2>
            <p>{error || 'This project could not be found.'}</p>
            <Link className="primary-button" to="/projects">Return to projects</Link>
          </section>
        ) : (
          <>
            <div className="projects-page-heading detail-heading">
              <div>
                <div className="dashboard-eyebrow">PROJECT DETAILS</div>
                <h1>{project.name}</h1>
                <p>Manage your project configuration and monitoring key.</p>
              </div>
              <button className="danger-outline-button" type="button" onClick={handleDelete} disabled={busy}>
                <Trash2 size={15} /> Delete project
              </button>
            </div>

            <section className="project-info-card">
              <div className="project-info-heading"><span className="project-info-icon"><ShieldCheck size={18} /></span><div><h2>Project information</h2><p>Basic details for this TraceLite project</p></div></div>
              <div className="project-info-grid">
                <div className="project-info-item"><span>Project name</span><strong>{project.name}</strong></div>
                <div className="project-info-item"><span>Created</span><strong><CalendarDays size={14} /> {formatDate(project.createdAt)}</strong></div>
                <div className="project-info-item full-width"><span>Project ID</span><div className="copyable-project-id"><code>{project.id}</code><button type="button" onClick={copyProjectId} aria-label="Copy project ID">{copiedId ? <Check size={15} /> : <Copy size={15} />}</button></div></div>
              </div>
            </section>

            <section className="project-info-card api-key-status-card">
              <div className="project-info-heading"><span className="project-info-icon key-status-icon"><KeyRound size={18} /></span><div><h2>API key</h2><p>Project ingestion credential status</p></div></div>
              <div className="api-key-status-row">
                <div><span className="key-status-dot" /><strong>API key configured</strong><p>The original key cannot be retrieved. Regenerate it to issue a new key.</p></div>
                <button className="secondary-action-button" type="button" onClick={handleRegenerateKey} disabled={busy}>
                  <RefreshCw size={15} /> {busy ? 'Please wait…' : 'Regenerate key'}
                </button>
              </div>
            </section>

            <section className="project-info-card integration-card">
              <div className="project-info-heading"><span className="project-info-icon integration-icon"><RefreshCw size={18} /></span><div><h2>Integration instructions</h2><p>Send API request metrics from your Express application</p></div></div>
              <div className="integration-notice">
                The example below is illustrative. The `tracelite-sdk` package is not confirmed as published; installation details and the ingestion URL depend on the SDK release and your deployed backend.
              </div>
              <div className="integration-step"><span>1</span><div><strong>Install the SDK when available</strong><p>Use the installation instructions provided with your published SDK package.</p></div></div>
              <div className="integration-step"><span>2</span><div><strong>Keep your key in an environment variable</strong><pre>{`TRACE_LITE_API_KEY=your_project_api_key\nTRACE_LITE_INGESTION_URL=https://your-backend.example/api/metrics/ingest`}</pre></div></div>
              <div className="integration-step"><span>3</span><div><strong>Register monitoring before your application routes</strong><pre>{`const { monitor } = require('tracelite-sdk');\n\napp.use(monitor({\n  apiKey: process.env.TRACE_LITE_API_KEY,\n  ingestionUrl: process.env.TRACE_LITE_INGESTION_URL\n}));`}</pre></div></div>
            </section>
          </>
        )}
      </main>
      {newApiKey && (
        <ApiKeyReveal
          apiKey={newApiKey}
          message="The new key replaces your previous project key, which is now invalid."
          onClose={() => setNewApiKey('')}
        />
      )}
    </DashboardLayout>
  )
}
