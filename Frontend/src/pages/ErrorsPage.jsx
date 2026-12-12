import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, ChevronLeft, ChevronRight, CircleCheck, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import { useDashboardProject } from '../context/useDashboardProject'
import { fetchProjectErrors, fetchProjects } from '../services/dashboardApi'

const methodOptions = ['All', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE']
const pageSizeOptions = [10, 20, 50]

function getErrorMessage(error) {
  if (error.response?.status === 401) return 'Your session has expired. Please sign in again.'
  return error.response?.data?.error || 'Unable to load project errors. Please try again.'
}

function formatTimestamp(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date)
}

function MethodBadge({ method }) {
  const normalizedMethod = typeof method === 'string' ? method.toLowerCase() : ''
  return <span className={`method-badge method-${normalizedMethod}`}>{method || 'Unknown'}</span>
}

function SummaryCard({ icon: Icon, label, value, note, tone }) {
  return (
    <article className="errors-summary-card">
      <span className={`errors-summary-icon ${tone}`}><Icon size={18} /></span>
      <div>
        <span className="errors-summary-label">{label}</span>
        <strong>{Number(value || 0).toLocaleString()}</strong>
        <small>{note}</small>
      </div>
    </article>
  )
}

function ErrorDetails({ record, onClose }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="errors-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section
        className="errors-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="error-details-title"
      >
        <div className="errors-details-heading">
          <div>
            <div className="dashboard-eyebrow">REQUEST DETAILS</div>
            <h2 id="error-details-title">Error record</h2>
          </div>
          <button type="button" className="errors-modal-close" onClick={onClose} aria-label="Close details">
            <X size={18} />
          </button>
        </div>
        <dl className="errors-details-grid">
          <div><dt>Endpoint</dt><dd><code>{record.endpoint || 'Unavailable'}</code></dd></div>
          <div><dt>HTTP method</dt><dd><MethodBadge method={record.method} /></dd></div>
          <div><dt>Status code</dt><dd><StatusBadge statusCode={record.statusCode} /></dd></div>
          <div><dt>Response time</dt><dd>{Number.isFinite(Number(record.responseTime)) ? `${record.responseTime} ms` : 'Unavailable'}</dd></div>
          <div className="errors-details-wide"><dt>Timestamp</dt><dd>{formatTimestamp(record.timestamp)}</dd></div>
          {typeof record.errorMessage === 'string' && record.errorMessage.trim() && (
            <div className="errors-details-wide"><dt>Error message</dt><dd>{record.errorMessage}</dd></div>
          )}
        </dl>
      </section>
    </div>
  )
}

function StatusBadge({ statusCode }) {
  const statusClass = Number(statusCode) >= 500 ? 'server' : 'client'
  return <span className={`errors-status-badge ${statusClass}`}>{statusCode || 'Unknown'}</span>
}

export default function ErrorsPage() {
  const { selectedProjectId, setSelectedProjectId } = useDashboardProject()
  const [projects, setProjects] = useState([])
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [projectError, setProjectError] = useState('')
  const [projectReload, setProjectReload] = useState(0)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [method, setMethod] = useState('All')
  const [statusCategory, setStatusCategory] = useState('All')
  const [records, setRecords] = useState([])
  const [response, setResponse] = useState(null)
  const [responseScope, setResponseScope] = useState({ projectId: '', page: 0, limit: 0 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [errorsReload, setErrorsReload] = useState(0)
  const [selectedRecord, setSelectedRecord] = useState(null)

  useEffect(() => {
    let active = true

    async function loadProjects() {
      setProjectsLoading(true)
      setProjectError('')
      try {
        const result = await fetchProjects()
        if (!active) return
        setProjects(result)
        setSelectedProjectId((current) => (
          result.some((project) => project.id === current) ? current : result[0]?.id || ''
        ))
      } catch (requestError) {
        if (active) setProjectError(getErrorMessage(requestError))
      } finally {
        if (active) setProjectsLoading(false)
      }
    }

    loadProjects()
    return () => { active = false }
  }, [projectReload, setSelectedProjectId])

  useEffect(() => {
    if (!selectedProjectId) return undefined

    let active = true
    async function loadErrors() {
      setLoading(true)
      setError('')
      setSelectedRecord(null)
      setResponseScope({ projectId: '', page: 0, limit: 0 })
      try {
        const result = await fetchProjectErrors(selectedProjectId, page, limit)
        if (!active) return
        setRecords(Array.isArray(result.errors) ? result.errors : [])
        setResponse(result)
        setResponseScope({ projectId: selectedProjectId, page, limit })
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        if (active) setLoading(false)
      }
    }

    loadErrors()
    return () => { active = false }
  }, [selectedProjectId, page, limit, errorsReload])

  const hasCurrentResponse = responseScope.projectId === selectedProjectId
    && responseScope.page === page
    && responseScope.limit === limit
  const currentRecords = useMemo(
    () => hasCurrentResponse ? records : [],
    [hasCurrentResponse, records],
  )
  const visibleRecords = useMemo(() => currentRecords.filter((record) => {
    const matchesMethod = method === 'All' || record.method === method
    const statusCode = Number(record.statusCode)
    const matchesStatus = statusCategory === 'All'
      || (statusCategory === '4xx' && statusCode >= 400 && statusCode < 500)
      || (statusCategory === '5xx' && statusCode >= 500 && statusCode < 600)
    return matchesMethod && matchesStatus
  }), [currentRecords, method, statusCategory])

  const clientErrorCount = currentRecords.filter((record) => (
    Number(record.statusCode) >= 400 && Number(record.statusCode) < 500
  )).length
  const serverErrorCount = currentRecords.filter((record) => (
    Number(record.statusCode) >= 500 && Number(record.statusCode) < 600
  )).length
  const total = hasCurrentResponse ? Number(response?.total) || 0 : 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const noProjects = !projectsLoading && !projectError && projects.length === 0
  const noErrors = hasCurrentResponse && !currentRecords.length

  function changePageSize(event) {
    setLimit(Number(event.target.value))
    setPage(1)
  }

  return (
    <DashboardLayout
      projects={projects}
      selectedProjectId={selectedProjectId}
      onProjectChange={(projectId) => {
        setSelectedProjectId(projectId)
        setPage(1)
      }}
    >
      <main className="dashboard-content errors-content">
        <div className="dashboard-page-heading">
          <div>
            <div className="dashboard-eyebrow">MONITORING</div>
            <h1>Errors</h1>
            <p>Inspect failed requests and track error patterns for your project.</p>
          </div>
          {selectedProjectId && <div className="errors-project-note"><span className="errors-live-dot" /> Selected project only</div>}
        </div>

        {(projectError || error) && (
          <div className="dashboard-error" role="alert">
            <span>{projectError || error}</span>
            {projectError && <button type="button" onClick={() => setProjectReload((current) => current + 1)}>Retry</button>}
            {error && <button type="button" onClick={() => setErrorsReload((current) => current + 1)}>Retry</button>}
          </div>
        )}

        {projectsLoading ? (
          <div className="errors-state"><span className="dashboard-spinner" /> Loading projects…</div>
        ) : noProjects ? (
          <section className="no-projects-state">
            <div className="no-projects-icon"><AlertTriangle size={23} /></div>
            <h2>No projects to monitor</h2>
            <p>Create a project and connect the TraceLite SDK to start collecting error records.</p>
            <Link to="/projects" className="primary-link-button">Create a project</Link>
          </section>
        ) : projectError ? null : !selectedProjectId ? (
          <div className="errors-state">Select a project to view errors.</div>
        ) : (
          <>
            <section className="errors-summary-grid" aria-label="Error summary">
              <SummaryCard
                icon={AlertCircle}
                label="Total errors"
                value={total}
                note="Across all pages for this project"
                tone="rose"
              />
              <SummaryCard
                icon={CircleCheck}
                label="Client errors (4xx)"
                value={hasCurrentResponse ? clientErrorCount : 0}
                note="On this page only"
                tone="amber"
              />
              <SummaryCard
                icon={AlertTriangle}
                label="Server errors (5xx)"
                value={hasCurrentResponse ? serverErrorCount : 0}
                note="On this page only"
                tone="violet"
              />
            </section>

            <section className="panel errors-panel">
              <div className="errors-panel-heading">
                <div>
                  <h2>Error requests</h2>
                  <p>Recent failed requests for the selected project</p>
                </div>
                <div className="errors-controls">
                  <label>
                    <span>Method</span>
                    <select value={method} onChange={(event) => setMethod(event.target.value)}>
                      {methodOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </label>
                  <label>
                    <span>Status</span>
                    <select value={statusCategory} onChange={(event) => setStatusCategory(event.target.value)}>
                      {['All', '4xx', '5xx'].map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </label>
                </div>
              </div>

              <p className="errors-filter-note">
                Filters apply to the currently loaded page; use pagination to browse the full project error list.
              </p>

              {loading ? (
                <div className="errors-state"><span className="dashboard-spinner" /> Loading error requests…</div>
              ) : noErrors ? (
                <div className="errors-empty">
                  <CircleCheck size={23} />
                  <strong>No errors recorded</strong>
                  <span>Failed requests from this project will appear here.</span>
                </div>
              ) : !visibleRecords.length ? (
                <div className="errors-empty">
                  <AlertCircle size={22} />
                  <strong>No errors match these filters on this page</strong>
                  <span>Try another method or status category, or move to a different page.</span>
                </div>
              ) : (
                <div className="errors-table-scroll">
                  <table className="errors-table">
                    <thead>
                      <tr>
                        <th scope="col">Method</th>
                        <th scope="col">Endpoint</th>
                        <th scope="col">Status</th>
                        <th scope="col">Response time</th>
                        <th scope="col">Timestamp</th>
                        <th scope="col"><span className="sr-only">Details</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRecords.map((record, index) => (
                        <tr
                          key={record._id || `${record.timestamp}:${record.method}:${record.endpoint}:${index}`}
                          className={Number(record.statusCode) >= 500 ? 'server-error-row' : 'client-error-row'}
                        >
                          <td><MethodBadge method={record.method} /></td>
                          <td><code className="endpoint-path">{record.endpoint || 'Unavailable'}</code></td>
                          <td><StatusBadge statusCode={record.statusCode} /></td>
                          <td className="errors-response-time">
                            {Number.isFinite(Number(record.responseTime)) ? `${record.responseTime} ms` : 'Unavailable'}
                          </td>
                          <td className="errors-timestamp">{formatTimestamp(record.timestamp)}</td>
                          <td><button className="errors-detail-button" type="button" onClick={() => setSelectedRecord(record)}>Details</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="errors-pagination">
                <span>
                  {total ? `Page ${page} of ${totalPages} · ${total.toLocaleString()} total errors` : '0 total errors'}
                </span>
                <div className="errors-pagination-actions">
                  <label>
                    <span>Rows</span>
                    <select value={limit} onChange={changePageSize}>
                      {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
                    </select>
                  </label>
                  <button
                    type="button"
                    aria-label="Previous page"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={page <= 1 || loading}
                  ><ChevronLeft size={17} /></button>
                  <button
                    type="button"
                    aria-label="Next page"
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                    disabled={page >= totalPages || loading}
                  ><ChevronRight size={17} /></button>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
      {selectedRecord && <ErrorDetails record={selectedRecord} onClose={() => setSelectedRecord(null)} />}
    </DashboardLayout>
  )
}
