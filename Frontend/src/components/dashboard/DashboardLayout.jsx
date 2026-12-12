import { useState } from 'react'
import { useAuth } from '../../auth/useAuth'
import DashboardHeader from './DashboardHeader'
import Sidebar from './Sidebar'

export default function DashboardLayout({
  children,
  projects = [],
  selectedProjectId = '',
  onProjectChange = () => {},
}) {
  const { user, logout } = useAuth()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  function toggleMobileNav() {
    setMobileNavOpen((open) => !open)
  }

  return (
    <div className="dashboard-layout">
      <div
        className={`sidebar-backdrop${mobileNavOpen ? ' visible' : ''}`}
        onClick={toggleMobileNav}
        aria-hidden="true"
      />
      <div className={`sidebar-container${mobileNavOpen ? ' mobile-open' : ''}`}>
        <Sidebar onNavigate={() => setMobileNavOpen(false)} />
      </div>
      <div className="dashboard-main-column">
        <DashboardHeader
          projects={projects}
          selectedProjectId={selectedProjectId}
          onProjectChange={onProjectChange}
          user={user}
          onLogout={logout}
          onMenuToggle={toggleMobileNav}
        />
        {children}
      </div>
    </div>
  )
}
