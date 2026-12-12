import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, Gauge, ListChecks } from 'lucide-react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import RecentActivity from '../components/dashboard/RecentActivity'
import RequestTrendChart from '../components/dashboard/RequestTrendChart'
import StatCard from '../components/dashboard/StatCard'
import { useDashboardProject } from '../context/useDashboardProject'
import { fetchProjectOverview, fetchProjects, fetchProjectTimeline } from '../services/dashboardApi'

const periodLabels = { '24h': 'Last 24 hours', '7d': 'Last 7 days', '30d': 'Last 30 days' }

function getErrorMessage(error) {
  if (error.response?.status === 401) return 'Your session has expired. Please sign in again.'
  return error.response?.data?.error || 'Unable to load dashboard data. Please try again.'
}

function DashboardPlaceholder({ section }) {
  return (
    <section className="dashboard-placeholder">
      <div className="dashboard-eyebrow">TRACE LITE WORKSPACE</div>
      <h1>{section}</h1>
      <p>This section is ready for a future TraceLite update.</p>
      <Link to="/dashboard">Return to overview</Link>
    </section>
  )
}

export default function DashboardOverview({ section = 'Overview' }) {
  const [projects, setProjects] = useState([])
  const { selectedProjectId, setSelectedProjectId } = useDashboardProject()
  const [period, setPeriod] = useState('24h')
  const [overview, setOverview] = useState(null)
  const [timeline, setTimeline] = useState([])
  const [analyticsProjectId, setAnalyticsProjectId] = useState('')
  const [timelinePeriod, setTimelinePeriod] = useState('')
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadProjects() {
      setProjectsLoading(true)
      setError('')
      try {
        const result = await fetchProjects()
        if (!active) return
        setProjects(result)
        setSelectedProjectId((current) => (
          result.some((project) => project.id === current) ? current : result[0]?.id || ''
        ))
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        if (active) setProjectsLoading(false)
      }
    }

    loadProjects()
    return () => { active = false }
  }, [setSelectedProjectId])

  useEffect(() => {
    if (!selectedProjectId) {
      return undefined
    }

    let active = true
    async function loadAnalytics() {
      setAnalyticsLoading(true)
      setError('')
      try {
        const [overviewData, timelineData] = await Promise.all([
          fetchProjectOverview(selectedProjectId),
          fetchProjectTimeline(selectedProjectId, period),
        ])
        if (!active) return
        setOverview(overviewData)
        setTimeline(timelineData.timeline || [])
        setAnalyticsProjectId(selectedProjectId)
        setTimelinePeriod(period)
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        if (active) setAnalyticsLoading(false)
      }
    }

    loadAnalytics()
    return () => { active = false }
  }, [selectedProjectId, period])

  if (section !== 'Overview') {
    return (
      <DashboardLayout
        projects={projects}
        selectedProjectId={selectedProjectId}
        onProjectChange={setSelectedProjectId}
      >
        <DashboardPlaceholder section={section} />
      </DashboardLayout>
    )
  }

  const noProjects = !projectsLoading && !error && projects.length === 0
  const currentOverview = analyticsProjectId === selectedProjectId ? overview : null
  const currentTimeline = analyticsProjectId === selectedProjectId && timelinePeriod === period ? timeline : []

  return (
    <DashboardLayout
      projects={projects}
      selectedProjectId={selectedProjectId}
      onProjectChange={setSelectedProjectId}
    >
      <main className="dashboard-content">
        <div className="dashboard-page-heading">
          <div>
            <div className="dashboard-eyebrow">MONITORING OVERVIEW</div>
            <h1>Overview</h1>
            <p>A real-time pulse on your API performance.</p>
          </div>
          <div className="overview-period-note"><span className="live-dot" /> Data from selected project</div>
        </div>

        {error && <div className="dashboard-error" role="alert">{error}</div>}

        {noProjects ? (
          <section className="no-projects-state">
            <div className="no-projects-icon"><Activity size={23} /></div>
            <h2>No projects to monitor yet</h2>
            <p>Create a project and connect the TraceLite SDK to start collecting API metrics.</p>
            <Link to="/projects" className="primary-link-button">Create your first project</Link>
          </section>
        ) : (
          <>
            <section className="stats-grid" aria-label="Project statistics">
              <StatCard label="Total requests" value={projectsLoading || analyticsLoading ? '—' : (currentOverview?.totalRequests ?? 0).toLocaleString()} detail="For selected project" icon={Activity} tone="teal" />
              <StatCard label="Avg. response time" value={projectsLoading || analyticsLoading ? '—' : `${Number(currentOverview?.averageResponseTime ?? 0).toFixed(2)} ms`} detail="Across all requests" icon={Gauge} tone="blue" />
              <StatCard label="Error rate" value={projectsLoading || analyticsLoading ? '—' : `${Number(currentOverview?.errorRate ?? 0).toFixed(2)}%`} detail="Requests with 4xx or 5xx" icon={AlertTriangle} tone="amber" />
              <StatCard label="Error count" value={projectsLoading || analyticsLoading ? '—' : (currentOverview?.errorCount ?? 0).toLocaleString()} detail="Failed requests" icon={ListChecks} tone="rose" />
            </section>

            {analyticsLoading && !currentOverview && <div className="inline-loading"><span className="dashboard-spinner" /> Loading project analytics...</div>}

            <RequestTrendChart
              data={currentTimeline}
              period={period}
              onPeriodChange={setPeriod}
              loading={analyticsLoading || projectsLoading}
              periodLabels={periodLabels}
            />
            <RecentActivity projectId={selectedProjectId} />
          </>
        )}
      </main>
    </DashboardLayout>
  )
}
