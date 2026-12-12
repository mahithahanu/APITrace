import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const periodLabels = {
  '24h': 'Last 24 hours',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
}

function formatTick(value, period) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return period === '24h'
    ? new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).format(date)
    : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date)
}

function formatTooltip(value, name, props) {
  const timestamp = props.payload?.timestamp
  const date = new Date(timestamp)
  const label = Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date)
  return [`${value} requests`, label]
}

export default function RequestTrendChart({ data, period, onPeriodChange, loading }) {
  const chartData = useMemo(() => data.map((item) => ({
    ...item,
    timestamp: new Date(item.timestamp).toISOString(),
  })), [data])

  return (
    <section className="panel trend-panel">
      <div className="panel-heading">
        <div>
          <h2>Request activity</h2>
          <p>Request volume over time for the selected project</p>
        </div>
        <label className="period-select-wrap">
          <span className="sr-only">Time period</span>
          <select value={period} onChange={(event) => onPeriodChange(event.target.value)}>
            {Object.entries(periodLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="chart-area">
        {loading ? (
          <div className="chart-message"><span className="dashboard-spinner" /> Loading request activity...</div>
        ) : !chartData.length ? (
          <div className="chart-empty">
            <div className="empty-chart-icon">⌁</div>
            <strong>No request data yet</strong>
            <span>Requests from your project will appear here.</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="requestFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#278b78" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#278b78" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#edf1f3" strokeDasharray="3 5" />
              <XAxis
                dataKey="timestamp"
                tickFormatter={(value) => formatTick(value, period)}
                tickLine={false}
                axisLine={false}
                minTickGap={30}
                tick={{ fill: '#8b97a5', fontSize: 11 }}
              />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#8b97a5', fontSize: 11 }} />
              <Tooltip
                formatter={formatTooltip}
                contentStyle={{ border: '1px solid #e6ecee', borderRadius: 9, boxShadow: '0 8px 24px rgba(31, 51, 65, .1)', fontSize: 12 }}
              />
              <Area
                type="monotone"
                dataKey="requestCount"
                name="Requests"
                stroke="#278b78"
                strokeWidth={2.3}
                fill="url(#requestFill)"
                activeDot={{ r: 4, strokeWidth: 0, fill: '#278b78' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}
