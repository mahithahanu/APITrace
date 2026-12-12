import { useState } from 'react'
import { FolderPlus, X } from 'lucide-react'

export default function ProjectFormModal({ onClose, onCreate, submitting }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Enter a project name.')
      return
    }

    setError('')
    await onCreate(trimmedName)
  }

  return (
    <div className="project-modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !submitting) onClose()
    }}>
      <section
        className="project-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-title"
      >
        <button className="modal-close" type="button" onClick={onClose} disabled={submitting} aria-label="Close dialog">
          <X size={18} />
        </button>
        <div className="modal-icon"><FolderPlus size={21} /></div>
        <div className="modal-eyebrow">NEW WORKSPACE PROJECT</div>
        <h2 id="create-project-title">Create a project</h2>
        <p className="modal-description">Give your API a name to create its project and secure monitoring key.</p>
        <form onSubmit={handleSubmit}>
          <label className="project-field-label" htmlFor="project-name">Project name</label>
          <input
            id="project-name"
            className="project-text-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Student Management API"
            maxLength={100}
            autoFocus
            disabled={submitting}
          />
          {error && <p className="inline-form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose} disabled={submitting}>Cancel</button>
            <button className="primary-button" type="submit" disabled={submitting || !name.trim()}>
              {submitting && <span className="button-spinner" />}
              {submitting ? 'Creating…' : 'Create project'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
