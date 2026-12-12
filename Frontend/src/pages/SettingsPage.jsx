import { useEffect, useState } from 'react'
import { KeyRound, LockKeyhole, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import frontendPackage from '../../package.json'
import { useAuth } from '../auth/useAuth'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import { useDashboardProject } from '../context/useDashboardProject'
import { fetchProjects } from '../services/dashboardApi'

function ReadOnlyField({ label, value, icon: Icon }) {
  return (
    <div className="settings-readonly-field">
      <label>{label}</label>
      <div className="settings-field-value">
        <Icon size={16} aria-hidden="true" />
        <span>{value || 'Not available'}</span>
      </div>
    </div>
  )
}

function SettingsCard({ icon: Icon, title, description, children }) {
  return (
    <section className="settings-card">
      <div className="settings-card-heading">
        <span className="settings-card-icon"><Icon size={17} /></span>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

export default function SettingsPage() {
  const { user } = useAuth()
  const { selectedProjectId, setSelectedProjectId } = useDashboardProject()
  const [projects, setProjects] = useState([])
  const [projectError, setProjectError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true

    async function loadProjects() {
      setProjectError('')
      try {
        const result = await fetchProjects()
        if (!active) return
        setProjects(result)
        setSelectedProjectId((current) => (
          result.some((project) => project.id === current) ? current : result[0]?.id || ''
        ))
      } catch (error) {
        if (active) {
          setProjectError(
            error.response?.status === 401
              ? 'Your session has expired. Please sign in again.'
              : error.response?.data?.error || 'Unable to load your projects for the project selector.',
          )
        }
      }
    }

    loadProjects()
    return () => { active = false }
  }, [reload, setSelectedProjectId])

  return (
    <DashboardLayout
      projects={projects}
      selectedProjectId={selectedProjectId}
      onProjectChange={setSelectedProjectId}
    >
      <main className="dashboard-content settings-content">
        <div className="dashboard-page-heading">
          <div>
            <div className="dashboard-eyebrow">PREFERENCES & SECURITY</div>
            <h1>Settings</h1>
            <p>View your account details and TraceLite application information.</p>
          </div>
        </div>

        {projectError && (
          <div className="dashboard-error settings-error" role="alert">
            <span>{projectError}</span>
            <button type="button" onClick={() => setReload((current) => current + 1)}>Retry</button>
          </div>
        )}

        <div className="settings-sections">
          <SettingsCard
            icon={UserRound}
            title="Account information"
            description="Details associated with your signed-in TraceLite account."
          >
            <div className="settings-fields">
              <ReadOnlyField label="Name" value={user?.name} icon={UserRound} />
              <ReadOnlyField label="Email" value={user?.email} icon={LockKeyhole} />
            </div>
            <p className="settings-footnote">Account details are read-only because profile editing is not currently available.</p>
          </SettingsCard>

          <SettingsCard
            icon={KeyRound}
            title="Application information"
            description="About the TraceLite application."
          >
            <dl className="settings-info-list">
              <div><dt>Application</dt><dd>TraceLite</dd></div>
              <div><dt>Description</dt><dd>Lightweight API monitoring for developers.</dd></div>
              {frontendPackage.version && (
                <div><dt>Frontend package version</dt><dd>{frontendPackage.version}</dd></div>
              )}
            </dl>
          </SettingsCard>

          <SettingsCard
            icon={LockKeyhole}
            title="Security"
            description="Protect the credentials used to send metrics to TraceLite."
          >
            <div className="settings-security-notice">
              <LockKeyhole size={17} />
              <p>Keep project API keys secret. Store them in environment variables or a secrets manager, and never commit them to source control. Regenerating a project key invalidates the previous key immediately.</p>
            </div>
            <Link to="/projects" className="settings-projects-link">
              <KeyRound size={15} /> Manage project API keys
            </Link>
          </SettingsCard>
        </div>
      </main>
    </DashboardLayout>
  )
}
