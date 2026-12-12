import {
  Activity,
  AlertTriangle,
  ChartNoAxesCombined,
  FolderKanban,
  LayoutDashboard,
  BookOpenText,
  Settings,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Projects', path: '/projects', icon: FolderKanban },
  { label: 'Analytics', path: '/analytics', icon: ChartNoAxesCombined },
  { label: 'Errors', path: '/errors', icon: AlertTriangle },
  { label: 'Integration Guide', path: '/integration', icon: BookOpenText },
  { label: 'Settings', path: '/settings', icon: Settings },
]

export default function Sidebar({ onNavigate }) {
  return (
    <aside className="dashboard-sidebar">
      <NavLink className="dashboard-brand" to="/dashboard">
        <span className="sidebar-brand-mark"><Activity size={18} strokeWidth={2.5} /></span>
        <span>trace<span>lite</span></span>
      </NavLink>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {navigation.map(({ label, path, icon: Icon, end }) => (
          <NavLink
            key={label}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            to={path}
            end={end}
            onClick={onNavigate}
          >
            <Icon size={17} strokeWidth={1.9} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-status"><span /> All systems operational</div>
        <div className="sidebar-version">TRACELITE <span>•</span> DEVELOPER PLAN</div>
      </div>
    </aside>
  )
}
