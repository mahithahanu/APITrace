import { useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, ArrowDown, ArrowUp, Gauge, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import RequestTrendChart from '../components/dashboard/RequestTrendChart'
import { useDashboardProject } from '../context/useDashboardProject'
import {
  fetchProjectEndpointStats,
  fetchProjects,
  fetchProjectTimeline,
} from '../services/dashboardApi'

const methodOptions = ['All', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE']
const sortableColumns = [
  { key: 'requestCount', label: 'Requests' },
  { key: 'averageResponseTime', label: 'Avg. response' },
  { key: 'errorCount', label: 'Errors' },
]

function getErrorMessage(error) {
  if (error.response?.status === 401) return 'Your session has expired. Please sign in again.'
  return error.response?.data?.error || 'Unable to load analytics. Please try again.'
}

function InsightCard({ icon: Icon, label, endpoint, value, tone }) {
  return (
    <article className="insight-card">
      <div className={`insight-icon ${tone}`}><Icon size={17} /></div>
      <div className="insight-copy">
        <span className="insight-label">{label}</span>
        {endpoint ? (
          <>
            <strong className="insight-endpoint">{endpoint.endpoint}</strong>
            <small>{endpoint.method} · {value}</small>
          </>
        ) : (
          <strong className="insight-empty">No endpoint data</strong>
        )}
      </div>
    </article>
  )
}

function SortButton({ column, activeSort, onSort }) {
  const active = activeSort.key === column.key
  const Icon = activeSort.direction === 'asc' ? ArrowUp : ArrowDown

  return (
    <button className={`sort-button${active ? ' active' : ''}`} type="button" onClick={() => onSort(column.key)}>
      {column.label}
      {active && <Icon size={13} />}
    </button>
  )
}

function MethodBadge({ method }) {
  return <span className={`method-badge method-${method.toLowerCase()}`}>{method}</span>
}

export default function AnalyticsPage() {
  const { selectedProjectId, setSelectedProjectId } = useDashboardProject()
  const [projects, setProjects] = useState([])
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [endpointStats, setEndpointStats] = useState([])
  const [endpointProjectId, setEndpointProjectId] = useState('')
  const [timeline, setTimeline] = useState([])
  const [timelineProjectId, setTimelineProjectId] = useState('')
  const [timelinePeriod, setTimelinePeriod] = useState('')
  const [period, setPeriod] = useState('24h')
  const [method, setMethod] = useState('All')
  const [sort, setSort] = useState({ key: 'requestCount', direction: 'desc' })
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadProjects() {
      setProjectsLoading(true)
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
    if (!selectedProjectId) return undefined

    let active = true
    async function loadAnalytics() {
      setAnalyticsLoading(true)
      setError('')
      try {
        const [endpointData, timelineData] = await Promise.all([
          fetchProjectEndpointStats(selectedProjectId),
          fetchProjectTimeline(selectedProjectId, period),
        ])
        if (!active) return
        setEndpointStats(endpointData.endpoints || [])
        setEndpointProjectId(selectedProjectId)
        setTimeline(timelineData.timeline || [])
        setTimelineProjectId(selectedProjectId)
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

  const currentEndpointStats = useMemo(
    () => endpointProjectId === selectedProjectId ? endpointStats : [],
    [endpointProjectId, endpointStats, selectedProjectId],
  )
  const currentTimeline = timelineProjectId === selectedProjectId && timelinePeriod === period ? timeline : []

  const insights = useMemo(() => {
    if (!currentEndpointStats.length) {
      return { mostRequested: null, slowest: null, mostErrors: null }
    }

    return {
      mostRequested: currentEndpointStats.reduce((best, item) => (
        !best || item.requestCount > best.requestCount ? item : best
      ), null),
      slowest: currentEndpointStats.reduce((best, item) => (
        !best || item.averageResponseTime > best.averageResponseTime ? item : best
      ), null),
      mostErrors: currentEndpointStats.reduce((best, item) => (
        !best || item.errorCount > best.errorCount ? item : best
      ), null),
    }
  }, [currentEndpointStats])

  const filteredStats = useMemo(() => {
    return currentEndpointStats
      .filter((item) => method === 'All' || item.method === method)
      .slice()
      .sort((left, right) => {
        const result = Number(left[sort.key]) - Number(right[sort.key])
        return sort.direction === 'asc' ? result : -result
      })
  }, [currentEndpointStats, method, sort])

  function changeSort(key) {
    setSort((current) => ({
      key,
      direction: current.key === key && current.direction === 'desc' ? 'asc' : 'desc',
    }))
  }

  const noProjects = !projectsLoading && projects.length === 0 && !error
  const noEndpoints = !analyticsLoading && currentEndpointStats.length === 0 && Boolean(selectedProjectId)

  return (
    <DashboardLayout
      projects={projects}
      selectedProjectId={selectedProjectId}
      onProjectChange={setSelectedProjectId}
    >
      <main className="dashboard-content analytics-content">
        <div className="dashboard-page-heading">
          <div>
            <div className="dashboard-eyebrow">PERFORMANCE REPORTS</div>
            <h1>Analytics</h1>
            <p>Understand how every endpoint performs over time.</p>
          </div>
          {selectedProjectId && <div className="overview-period-note"><span className="live-dot" /> Selected project only</div>}
        </div>

        {error && <div className="dashboard-error" role="alert">{error}</div>}

        {noProjects ? (
          <section className="no-projects-state">
            <div className="no-projects-icon"><Activity size={23} /></div>
            <h2>No projects to analyze</h2>
            <p>Create a project and connect the TraceLite SDK to start collecting endpoint metrics.</p>
            <Link to="/projects" className="primary-link-button">Create a project</Link>
          </section>
        ) : (
          <>
            {projectsLoading && <div className="analytics-loading"><span className="dashboard-spinner" /> Loading projects…</div>}
            {!projectsLoading && selectedProjectId && (
              <>
                <section className="insights-grid" aria-label="Performance insights">
                  <InsightCard
                    icon={TrendingUp}
                    label="Most requested"
                    endpoint={insights.mostRequested}
                    value={insights.mostRequested ? `${Number(insights.mostRequested.requestCount).toLocaleString()} requests` : null}
                    tone="teal"
                  />
                  <InsightCard
                    icon={Gauge}
                    label="Slowest endpoint"
                    endpoint={insights.slowest}
                    value={insights.slowest ? `${Number(insights.slowest.averageResponseTime).toFixed(2)} ms avg.` : null}
                    tone="blue"
                  />
                  <InsightCard
                    icon={AlertTriangle}
                    label="Most errors"
                    endpoint={insights.mostErrors}
                    value={insights.mostErrors ? `${Number(insights.mostErrors.errorCount).toLocaleString()} errors` : null}
                    tone="rose"
                  />
                </section>

                <RequestTrendChart
                  data={currentTimeline}
                  period={period}
                  onPeriodChange={setPeriod}
                  loading={analyticsLoading || !currentTimeline.length && !timelineProjectId}
                />

                <section className="panel endpoint-panel">
                  <div className="endpoint-panel-heading">
                    <div>
                      <h2>Endpoint performance</h2>
                      <p>Metrics grouped by route and HTTP method</p>
                    </div>
                    <label className="method-filter-wrap">
                      <span>Method</span>
                      <select value={method} onChange={(event) => setMethod(event.target.value)}>
                        {methodOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    </label>
                  </div>
                  {analyticsLoading ? (
                    <div className="analytics-table-state"><span className="dashboard-spinner" /> Loading endpoint analytics…</div>
                  ) : noEndpoints ? (
                    <div className="analytics-table-state analytics-empty">
                      <Activity size={22} />
                      <strong>No endpoint metrics yet</strong>
                      <span>Requests will appear here after the SDK sends metrics for this project.</span>
                    </div>
                  ) : !filteredStats.length ? (
                    <div className="analytics-table-state analytics-empty">
                      <strong>No endpoints match this method</strong>
                      <span>Choose another HTTP method to see its endpoint metrics.</span>
                    </div>
                  ) : (
                    <div className="endpoint-table-scroll">
                      <table className="endpoint-table">
                        <thead>
                          <tr>
                            <th scope="col">Method</th>
                            <th scope="col">Endpoint</th>
                            {sortableColumns.map((column) => (
                              <th scope="col" key={column.key} className="numeric-heading">
                                <SortButton column={column} activeSort={sort} onSort={changeSort} />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {filteredStats.map((item) => (
                            <tr
                              key={`${item.method}:${item.endpoint}`}
                              className={`${item.errorCount > 0 ? 'has-errors' : ''}${item.averageResponseTime >= 500 ? ' is-slow' : ''}`}
                            >
                              <td><MethodBadge method={item.method} /></td>
                              <td><code className="endpoint-path">{item.endpoint}</code></td>
                              <td className="numeric-cell">{Number(item.requestCount).toLocaleString()}</td>
                              <td className={`numeric-cell response-cell${item.averageResponseTime >= 500 ? ' slow-value' : ''}`}>
                                {Number(item.averageResponseTime).toFixed(2)} <small>ms</small>
                              </td>
                              <td className={`numeric-cell error-cell${item.errorCount ? ' error-value' : ''}`}>
                                {Number(item.errorCount).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {!analyticsLoading && currentEndpointStats.length > 0 && (
                    <div className="endpoint-table-footer">
                      Showing {filteredStats.length} of {currentEndpointStats.length} endpoint/method combinations
                    </div>
                  )}
                </section>
              </>
            )}
            {!projectsLoading && !selectedProjectId && !error && (
              <div className="analytics-loading">Select a project to view analytics.</div>
            )}
          </>
        )}
      </main>
    </DashboardLayout>
  )
}
