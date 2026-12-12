import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, CalendarDays, FolderKanban, MoreHorizontal, Plus, Trash2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import ApiKeyReveal from '../components/projects/ApiKeyReveal'
import ProjectFormModal from '../components/projects/ProjectFormModal'
import { createProject, deleteProject, fetchProjects } from '../services/dashboardApi'

function getErrorMessage(error) {
  if (error.response?.status === 401) return 'Your session has expired. Please sign in again.'
  return error.response?.data?.error || 'Unable to complete that request. Please try again.'
}

function formatDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
}

export default function ProjectsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(() => location.state?.notice || '')
  const [showCreate, setShowCreate] = useState(false)
  const [newApiKey, setNewApiKey] = useState('')

  const loadProjects = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setProjects(await fetchProjects())
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(loadProjects)
  }, [loadProjects])

  async function handleCreate(name) {
    if (submitting) return
    setSubmitting(true)
    setError('')
    try {
      const result = await createProject(name)
      setProjects((current) => [result.project, ...current])
      setShowCreate(false)
      setNewApiKey(result.apiKey)
      setNotice('')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(project) {
    const confirmed = window.confirm(
      `Delete "${project.name}"?\n\nThis removes the project. The current backend does not cascade-delete its stored metrics; related monitoring data may remain.`,
    )
    if (!confirmed || deletingId) return

    setDeletingId(project.id)
    setError('')
    setNotice('')
    try {
      await deleteProject(project.id)
      setProjects((current) => current.filter((item) => item.id !== project.id))
      setNotice(`"${project.name}" was deleted.`)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setDeletingId('')
    }
  }

  return (
    <DashboardLayout
      projects={projects}
      selectedProjectId={projects[0]?.id || ''}
      onProjectChange={(id) => navigate(`/projects/${encodeURIComponent(id)}`)}
    >
      <main className="projects-content">
        <div className="projects-page-heading">
          <div>
            <div className="dashboard-eyebrow">WORKSPACE</div>
            <h1>Projects</h1>
            <p>Manage the APIs you monitor with TraceLite.</p>
          </div>
          <button className="primary-button create-project-button" type="button" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> Create project
          </button>
        </div>

        {error && (
          <div className="projects-alert" role="alert">
            <span>{error}</span>
            <button type="button" onClick={loadProjects}>Retry</button>
          </div>
        )}
        {notice && <div className="projects-notice" role="status">{notice}</div>}

        {loading ? (
          <div className="projects-state"><span className="dashboard-spinner" /> Loading your projects…</div>
        ) : !projects.length ? (
          <section className="projects-empty">
            <div className="projects-empty-icon"><FolderKanban size={24} /></div>
            <h2>No projects yet</h2>
            <p>Create your first project to get an API key and start monitoring requests.</p>
            <button className="primary-button" type="button" onClick={() => setShowCreate(true)}>
              <Plus size={16} /> Create your first project
            </button>
          </section>
        ) : (
          <section className="projects-list" aria-label="Your projects">
            <div className="projects-list-heading">
              <span>Your projects</span><span>{projects.length} total</span>
            </div>
            {projects.map((project) => (
              <article className="project-row" key={project.id}>
                <div className="project-row-icon"><FolderKanban size={18} /></div>
                <div className="project-row-main">
                  <Link className="project-row-name" to={`/projects/${encodeURIComponent(project.id)}`}>{project.name}</Link>
                  <span className="project-row-id">ID: {project.id}</span>
                </div>
                <div className="project-row-created"><CalendarDays size={14} /> Created {formatDate(project.createdAt)}</div>
                <div className="project-row-actions">
                  <Link className="project-view-link" to={`/projects/${encodeURIComponent(project.id)}`}>
                    View details <ArrowRight size={14} />
                  </Link>
                  <button
                    className="project-delete-button"
                    type="button"
                    onClick={() => handleDelete(project)}
                    disabled={Boolean(deletingId)}
                    aria-label={`Delete ${project.name}`}
                    title="Delete project"
                  >
                    {deletingId === project.id ? <span className="button-spinner dark" /> : <Trash2 size={16} />}
                  </button>
                  <MoreHorizontal className="project-more-icon" size={17} />
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {showCreate && (
        <ProjectFormModal
          onClose={() => setShowCreate(false)}
          onCreate={handleCreate}
          submitting={submitting}
        />
      )}
      {newApiKey && (
        <ApiKeyReveal
          apiKey={newApiKey}
          message="Your project has been created. Configure your SDK with this key."
          onClose={() => setNewApiKey('')}
        />
      )}
    </DashboardLayout>
  )
}
