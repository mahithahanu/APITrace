import { ChevronDown, Menu, Plus, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function DashboardHeader({
  projects,
  selectedProjectId,
  onProjectChange,
  user,
  onLogout,
  onMenuToggle,
}) {
  const selectedProject = projects.find((project) => project.id === selectedProjectId)

  return (
    <header className="dashboard-topbar">
      <button className="mobile-menu-button" type="button" onClick={onMenuToggle} aria-label="Toggle navigation">
        <Menu size={20} />
      </button>
      <div className="project-select-wrap">
        <label htmlFor="project-select">Project</label>
        <div className="project-select-control">
          <select
            id="project-select"
            value={selectedProjectId}
            onChange={(event) => onProjectChange(event.target.value)}
            disabled={!projects.length}
          >
            {projects.length ? projects.map((project) => (
              <option key={project.id} value={project.id}>{project.name}</option>
            )) : <option value="">No projects</option>}
          </select>
          <ChevronDown size={15} />
        </div>
      </div>
      <div className="topbar-spacer" />
      <Link className="create-project-link" to="/projects">
        <Plus size={15} /><span>New project</span>
      </Link>
      <div className="topbar-divider" />
      <div className="profile-wrap">
        <div className="profile-avatar"><UserRound size={16} /></div>
        <div className="profile-details">
          <span>{user?.name || 'Developer'}</span>
          <small>{user?.email || 'TraceLite account'}</small>
        </div>
        <button className="profile-logout" type="button" onClick={onLogout}>Sign out</button>
      </div>
      {selectedProject && <span className="sr-only">Selected project: {selectedProject.name}</span>}
    </header>
  )
}
