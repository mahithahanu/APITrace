import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, CircleCheck, Clock3 } from 'lucide-react'
import { fetchRecentProjectActivity } from '../../services/dashboardApi'

function getErrorMessage(error) {
  if (error.response?.status === 401) return 'Your session has expired. Please sign in again.'
  return error.response?.data?.error || 'Unable to load recent API activity. Please try again.'
}

function formatTimestamp(value) {
  if (!value) return 'Date unavailable'
  const timestamp = new Date(value)
  if (Number.isNaN(timestamp.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(timestamp)
}

function MethodBadge({ method }) {
  const normalizedMethod = typeof method === 'string' ? method.toLowerCase() : ''
  return <span className={`method-badge method-${normalizedMethod}`}>{method || 'Unknown'}</span>
}

function StatusIndicator({ statusCode }) {
  const code = Number(statusCode)
  if (code >= 200 && code < 300) {
    return <span className="activity-status success"><CircleCheck size={14} /> {code}</span>
  }
  if (code >= 400 && code < 500) {
    return <span className="activity-status client-error"><AlertTriangle size={14} /> {code}</span>
  }
  if (code >= 500 && code < 600) {
    return <span className="activity-status server-error"><AlertTriangle size={14} /> {code}</span>
  }
  return <span className="activity-status unknown">{statusCode || 'Unknown'}</span>
}

export default function RecentActivity({ projectId }) {
  const [activities, setActivities] = useState([])
  const [responseProjectId, setResponseProjectId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [errorProjectId, setErrorProjectId] = useState('')
  const [reload, setReload] = useState(0)
  const currentActivities = responseProjectId === projectId ? activities : []
  const currentError = errorProjectId === projectId ? error : ''
  const currentLoading = Boolean(projectId) && (
    loading || (responseProjectId !== projectId && errorProjectId !== projectId)
  )

  useEffect(() => {
    if (!projectId) return undefined

    let active = true
    async function loadActivity() {
      setLoading(true)
      setError('')
      setErrorProjectId('')
      setResponseProjectId('')
      try {
        const result = await fetchRecentProjectActivity(projectId)
        if (!active) return
        setActivities(Array.isArray(result.activities) ? result.activities : [])
        setResponseProjectId(projectId)
      } catch (requestError) {
        if (active) {
          setError(getErrorMessage(requestError))
          setErrorProjectId(projectId)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadActivity()
    return () => { active = false }
  }, [projectId, reload])

  return (
    <section className="panel activity-panel">
      <div className="panel-heading">
        <div>
          <h2>Recent API activity</h2>
          <p>Latest requests from this project</p>
        </div>
        <span className="activity-count">{currentActivities.length} / 10</span>
      </div>
      {currentLoading ? (
        <div className="activity-state"><span className="dashboard-spinner" /> Loading recent activity…</div>
      ) : currentError ? (
        <div className="activity-state activity-error" role="alert">
          <span>{currentError}</span>
          <button type="button" onClick={() => setReload((current) => current + 1)}>Retry</button>
        </div>
      ) : !projectId ? (
        <div className="activity-empty">
          <span className="activity-empty-icon"><Activity size={19} /></span>
          <div><strong>Select a project to view activity</strong><p>Choose a project from the dashboard header.</p></div>
        </div>
      ) : !currentActivities.length ? (
        <div className="activity-empty">
          <span className="activity-empty-icon"><Clock3 size={19} /></span>
          <div><strong>No API requests recorded yet</strong><p>Requests will appear after the SDK sends metrics for this project.</p></div>
        </div>
      ) : (
        <div className="activity-table-scroll">
          <table className="activity-table">
            <thead>
              <tr>
                <th scope="col">Method</th>
                <th scope="col">Endpoint</th>
                <th scope="col">Status</th>
                <th scope="col">Response time</th>
                <th scope="col">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {currentActivities.map((item, index) => (
                <tr key={item._id || `${item.timestamp}:${item.method}:${item.endpoint}:${index}`}>
                  <td><MethodBadge method={item.method} /></td>
                  <td><code className="endpoint-path">{item.endpoint || 'Unavailable'}</code></td>
                  <td><StatusIndicator statusCode={item.statusCode} /></td>
                  <td className="activity-response-time">
                    {Number.isFinite(Number(item.responseTime)) ? `${Number(item.responseTime).toFixed(2)} ms` : 'Unavailable'}
                  </td>
                  <td className="activity-timestamp">{formatTimestamp(item.timestamp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
