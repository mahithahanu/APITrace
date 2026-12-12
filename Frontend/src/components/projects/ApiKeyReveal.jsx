import { useState } from 'react'
import { Check, Copy, KeyRound, X } from 'lucide-react'

export default function ApiKeyReveal({ apiKey, onClose, message }) {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(apiKey)
      setCopied(true)
      setCopyError('')
    } catch {
      setCopied(false)
      setCopyError('Clipboard access failed. Select and copy the key manually.')
    }
  }

  if (!apiKey) return null

  return (
    <div className="project-modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section
        className="project-modal api-key-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="api-key-title"
      >
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close API key dialog">
          <X size={18} />
        </button>
        <div className="modal-icon key-modal-icon"><KeyRound size={21} /></div>
        <div className="modal-eyebrow">KEEP THIS KEY SAFE</div>
        <h2 id="api-key-title">Your API key is ready</h2>
        <p className="modal-description">{message}</p>
        <div className="api-key-value" aria-label="New project API key">{apiKey}</div>
        <div className="api-key-warning">
          This key is shown only once. Copy it now and store it securely. It won’t be available from TraceLite again.
        </div>
        {copyError && <p className="inline-form-error" role="alert">{copyError}</p>}
        <div className="modal-actions">
          <button className="secondary-button" type="button" onClick={onClose}>Close</button>
          <button className="primary-button" type="button" onClick={copyKey}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied' : 'Copy API key'}
          </button>
        </div>
      </section>
    </div>
  )
}
