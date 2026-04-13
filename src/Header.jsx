import './header.css'

const DOC_MENU = ['Archivo', 'Editar', 'Ver', 'Insertar', 'Formato', 'Herramientas', 'Extensiones', 'Ayuda']

export default function Header({ title, onTitleChange, saved, view, onViewChange }) {
  return (
    <header className="app-header">
      <div className="header-top">
        <DocIcon />
        <input
          className="doc-title-input"
          value={title}
          onChange={onTitleChange}
          onFocus={(e) => e.target.select()}
          aria-label="Título del documento"
        />
        <div className="header-actions">
          <button className="btn-icon" title="Comentarios" aria-label="Comentarios">
            <CommentIcon />
          </button>
          <button className="btn-icon" title="Historial de versiones" aria-label="Historial">
            <HistoryIcon />
          </button>
          <button className="btn-share">
            <ShareIcon /> Compartir
          </button>
          <button className="btn-icon" title="Más opciones" aria-label="Más opciones">
            <MoreIcon />
          </button>
        </div>
      </div>

      <nav className="header-menu" aria-label="Menú principal">
        {DOC_MENU.map((item) => (
          <span key={item} className="menu-item">{item}</span>
        ))}

        <span className="menu-divider" aria-hidden="true" />

        <button
          className={`menu-item menu-item--feature ${view === 'promptBuilder' ? 'menu-item--active' : ''}`}
          onClick={() => onViewChange(view === 'promptBuilder' ? 'editor' : 'promptBuilder')}
          aria-pressed={view === 'promptBuilder'}
        >
          <PromptIcon />
          Prompts CMS
        </button>

        <button
          className={`menu-item menu-item--feature ${view === 'blockEditor' ? 'menu-item--active' : ''}`}
          onClick={() => onViewChange(view === 'blockEditor' ? 'editor' : 'blockEditor')}
          aria-pressed={view === 'blockEditor'}
        >
          <BlockIcon />
          Editor de Bloques
        </button>
      </nav>

      <div className="status-bar" aria-live="polite">
        {saved ? '✔ Guardado en Drive' : '⟳ Guardando…'}
      </div>
    </header>
  )
}

// ── Íconos SVG ───────────────────────────────────────────────────────────────

function DocIcon() {
  return (
    <svg className="doc-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14 2H6C4.9 2 4 2.9 4 4V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V8L14 2Z" fill="#4285F4" />
      <path d="M14 2L20 8H14V2Z" fill="#A8C7FA" />
      <rect x="8" y="12" width="8" height="1.5" rx=".75" fill="white" />
      <rect x="8" y="15" width="8" height="1.5" rx=".75" fill="white" />
      <rect x="8" y="9"  width="5" height="1.5" rx=".75" fill="white" />
    </svg>
  )
}

function CommentIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function HistoryIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  )
}

function ShareIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  )
}

function MoreIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="5" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="19" r="1" fill="currentColor" />
    </svg>
  )
}

function PromptIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <line x1="9" y1="12" x2="15" y2="12" /><line x1="9" y1="16" x2="13" y2="16" />
    </svg>
  )
}

function BlockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  )
}
