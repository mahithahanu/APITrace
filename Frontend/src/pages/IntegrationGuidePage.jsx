import { useEffect, useState } from 'react'
import { Check, Clipboard, ExternalLink, KeyRound, Link2, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import { useDashboardProject } from '../context/useDashboardProject'
import { fetchProjects } from '../services/dashboardApi'

const projectTree = `my-express-app/
├── SDK/
│   └── expressMonitor.js
├── server.js
└── .env`
const environmentExample = `TRACE_LITE_API_KEY=your_project_api_key
TRACE_LITE_INGESTION_URL=https://your-tracelite-backend.com/api/metrics/ingest`
const localEnvironmentExample = 'TRACE_LITE_INGESTION_URL=http://localhost:5000/api/metrics/ingest'
const expressExample = `require('dotenv').config();

const express = require('express');
const { monitor } = require('./SDK/expressMonitor');

const app = express();

app.use(express.json());

app.use(
  monitor({
    apiKey: process.env.TRACE_LITE_API_KEY,
    ingestionUrl: process.env.TRACE_LITE_INGESTION_URL
  })
);

// Register your application routes after the TraceLite middleware.

app.listen(3000, () => {
  console.log('Application running on port 3000');
});`
const npmCommand = 'npm install tracelite-sdk'
const npmImport = "const { monitor } = require('tracelite-sdk');"

const copySections = [
  { id: 'project-tree', label: 'project folder structure', value: projectTree },
  { id: 'environment', label: 'environment variable example', value: environmentExample },
  { id: 'local-environment', label: 'local ingestion URL', value: localEnvironmentExample },
  { id: 'express', label: 'Express middleware example', value: expressExample },
  { id: 'npm-command', label: 'planned npm command', value: npmCommand },
  { id: 'npm-import', label: 'planned npm import', value: npmImport },
]

function getErrorMessage(error) {
  if (error.response?.status === 401) return 'Your session has expired. Please sign in again.'
  return error.response?.data?.error || 'Unable to load your projects. Please try again.'
}

function CodeExample({ id, label, value, copied, onCopy, language }) {
  return (
    <div className="guide-code-block">
      <div className="guide-code-toolbar">
        <span>{language}</span>
        <button type="button" onClick={() => onCopy(id)} aria-label={`Copy ${label}`}>
          {copied === id ? <Check size={14} /> : <Clipboard size={14} />}
          {copied === id ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre><code>{value}</code></pre>
    </div>
  )
}

export default function IntegrationGuidePage() {
  const { selectedProjectId, setSelectedProjectId } = useDashboardProject()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [copied, setCopied] = useState('')
  const [copyError, setCopyError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProjects() {
      setLoading(true)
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
        if (active) setLoading(false)
      }
    }

    loadProjects()
    return () => { active = false }
  }, [reload, setSelectedProjectId])

  useEffect(() => {
    if (!copied) return undefined
    const timeoutId = window.setTimeout(() => setCopied(''), 2000)
    return () => window.clearTimeout(timeoutId)
  }, [copied])

  async function copySnippet(id) {
    const snippet = copySections.find((section) => section.id === id)
    if (!snippet) return

    setCopied('')
    setCopyError('')
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(snippet.value)
      setCopied(id)
    } catch {
      setCopyError(`Could not copy the ${snippet.label}. Select the code and copy it manually.`)
    }
  }

  const hasProjects = projects.length > 0

  return (
    <DashboardLayout
      projects={projects}
      selectedProjectId={selectedProjectId}
      onProjectChange={setSelectedProjectId}
    >
      <main className="dashboard-content integration-guide-content">
        <div className="dashboard-page-heading">
          <div>
            <div className="dashboard-eyebrow">GET STARTED</div>
            <h1>Integration Guide</h1>
            <p>Connect an Express application and start sending request metrics to TraceLite.</p>
          </div>
          <div className="guide-project-note"><KeyRound size={15} /> Each project has its own API key</div>
        </div>

        {error && (
          <div className="dashboard-error guide-alert" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setReload((current) => current + 1)}>Retry</button>
          </div>
        )}
        {copyError && <div className="guide-copy-error" role="alert">{copyError}</div>}

        {loading ? (
          <div className="guide-state"><span className="dashboard-spinner" /> Loading projects…</div>
        ) : !error && !hasProjects ? (
          <section className="guide-no-project">
            <span><KeyRound size={22} /></span>
            <h2>Create a project to get started</h2>
            <p>TraceLite issues a separate API key for each project. Create one to receive a key for your Express integration.</p>
            <Link to="/projects" className="primary-link-button">Go to Projects <ExternalLink size={14} /></Link>
          </section>
        ) : (
          <>
            <div className="guide-project-context">
              <span className="guide-project-context-icon"><ShieldCheck size={17} /></span>
              <div>
                <strong>{projects.find((project) => project.id === selectedProjectId)?.name || 'Selected project'}</strong>
                <p>Use a key created or regenerated for this project. TraceLite stores only its hash, so previously shown keys cannot be retrieved.</p>
              </div>
            </div>

            <div className="guide-layout">
              <div className="guide-main">
                <section className="guide-card guide-primary-option">
                  <div className="guide-section-heading">
                    <span className="guide-step-number">1</span>
                    <div><div className="guide-option-kicker">AVAILABLE NOW · RECOMMENDED</div><h2>Integrate with the SDK file</h2><p>Use the local Express middleware file in your application.</p></div>
                  </div>
                  <ol className="guide-file-steps">
                    <li><span>1</span><p>Create a TraceLite project from the <Link to="/projects">Projects page</Link>.</p></li>
                    <li><span>2</span><p>Copy the generated API key. It is displayed only once when the project is created or the key is regenerated. Store it securely; never commit it to source control.</p></li>
                    <li><span>3</span><p>Obtain <code>expressMonitor.js</code> from the TraceLite SDK source and place it in your Express project:</p></li>
                  </ol>
                  <CodeExample
                    id="project-tree"
                    label="project folder structure"
                    value={projectTree}
                    language="project structure"
                    copied={copied}
                    onCopy={copySnippet}
                  />
                  <div className="guide-section-heading guide-subheading">
                    <span className="guide-step-number">4</span>
                    <div><h2>Configure the key and ingestion URL</h2><p>Use your actual API key. Point the URL to your deployed TraceLite backend.</p></div>
                  </div>
                  <div className="guide-security-note">
                    <KeyRound size={16} />
                    <span>This guide does not retrieve or display existing raw keys. The backend stores only a key hash, so use the key copied at project creation or regeneration.</span>
                  </div>
                  <CodeExample
                    id="environment"
                    label="environment variable example"
                    value={environmentExample}
                    language=".env"
                    copied={copied}
                    onCopy={copySnippet}
                  />
                  <div className="guide-section-heading">
                    <span className="guide-step-number">5</span>
                    <div><h2>Local development URL</h2><p>For a locally running TraceLite backend, use this ingestion URL.</p></div>
                  </div>
                  <CodeExample
                    id="local-environment"
                    label="local ingestion URL"
                    value={localEnvironmentExample}
                    language=".env · local backend"
                    copied={copied}
                    onCopy={copySnippet}
                  />
                  <div className="guide-section-heading guide-subheading">
                    <span className="guide-step-number">6</span>
                    <div><h2>Register the middleware</h2><p>Load dotenv, then register TraceLite before your application routes.</p></div>
                  </div>
                  <CodeExample
                    id="express"
                    label="Express middleware example"
                    value={expressExample}
                    language="JavaScript · Express"
                    copied={copied}
                    onCopy={copySnippet}
                  />
                  <p className="guide-body-copy">The <code>app.use(monitor(...))</code> call registers TraceLite middleware. Place it before your routes so it can observe their requests. Requests passing through it are automatically sent to TraceLite using the configured API key and ingestion URL. Use your actual key and backend URL; the URL must point to the deployed TraceLite backend outside local development.</p>
                </section>

                <section className="guide-card guide-coming-option">
                  <div className="guide-section-heading">
                    <span className="guide-step-number">2</span>
                    <div><div className="guide-coming-label">COMING SOON</div><h2>Install using npm</h2><p>This option is not usable yet.</p></div>
                  </div>
                  <div className="guide-coming-copy">The TraceLite npm package has not been published yet. Once it is available, developers will be able to install it directly using npm. The package name and installation instructions may change before release.</div>
                  <CodeExample
                    id="npm-command"
                    label="planned npm command"
                    value={npmCommand}
                    language="bash · planned"
                    copied={copied}
                    onCopy={copySnippet}
                  />
                  <div className="guide-coming-import">
                    <span>Planned import</span>
                    <CodeExample
                      id="npm-import"
                      label="planned npm import"
                      value={npmImport}
                      language="JavaScript · planned"
                      copied={copied}
                      onCopy={copySnippet}
                    />
                  </div>
                </section>
              </div>

              <aside className="guide-sidebar">
                <section className="guide-card guide-steps-card">
                  <div className="guide-section-heading">
                    <span className="guide-step-icon"><Link2 size={16} /></span>
                    <div><h2>Verify your integration</h2><p>Metrics are recorded only for requests handled after middleware registration and successfully reported to TraceLite.</p></div>
                  </div>
                  <ol className="guide-checklist">
                    <li><span>1</span><div><strong>Start your Express app</strong><p>Run it with your API key and ingestion URL configured.</p></div></li>
                    <li><span>2</span><div><strong>Call your application APIs</strong><p>Send requests to routes registered after the TraceLite middleware.</p></div></li>
                    <li><span>3</span><div><strong>Open the TraceLite dashboard</strong><p>Select the corresponding project.</p></div></li>
                    <li><span>4</span><div><strong>Check request metrics</strong><p>Look for request counts, response times, and errors. No connection status is assumed.</p></div></li>
                  </ol>
                  <div className="guide-dashboard-links">
                    <Link to="/dashboard">Overview</Link>
                    <Link to="/analytics">Analytics</Link>
                    <Link to="/errors">Errors</Link>
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}
      </main>
    </DashboardLayout>
  )
}
