import { useState, useMemo, useCallback } from 'react'
import { CATEGORIES, TONES, OUTPUT_FORMATS, INITIAL_PROMPTS } from './promptsData'
import './promptBuilder.css'

// ── Utilidades ──────────────────────────────────────────────────────────────

function extractVariables(template) {
  const matches = template.match(/\{\{(\w+)\}\}/g) || []
  return [...new Set(matches.map((m) => m.slice(2, -2)))]
}

function buildPreview(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) =>
    values[key] ? `【${values[key]}】` : `{{${key}}}`
  )
}

function makeEmptyPrompt() {
  return {
    id: Date.now(),
    name: 'Nuevo Prompt',
    category: 'Blog',
    description: '',
    tone: 'Profesional',
    outputFormat: 'Markdown',
    tags: [],
    template: '',
  }
}

// ── Sub-componentes ──────────────────────────────────────────────────────────

function PromptCard({ prompt, isActive, onClick }) {
  return (
    <div
      className={`pb-prompt-card ${isActive ? 'pb-prompt-card--active' : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      aria-pressed={isActive}
    >
      <div className="pb-card-name">{prompt.name}</div>
      <div className="pb-card-desc">{prompt.description || 'Sin descripción'}</div>
      <div className="pb-card-meta">
        <span className="pb-cat-badge">{prompt.category}</span>
        {prompt.tags.slice(0, 2).map((t) => (
          <span key={t} className="pb-tag">{t}</span>
        ))}
      </div>
    </div>
  )
}

function TagsInput({ tags, onChange }) {
  const [input, setInput] = useState('')

  const addTag = () => {
    const tag = input.trim().toLowerCase()
    if (tag && !tags.includes(tag)) onChange([...tags, tag])
    setInput('')
  }

  const removeTag = (tag) => onChange(tags.filter((t) => t !== tag))

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() }
    if (e.key === 'Backspace' && !input && tags.length) removeTag(tags[tags.length - 1])
  }

  return (
    <div className="pb-tags-wrap">
      {tags.map((tag) => (
        <span key={tag} className="pb-tag-chip">
          {tag}
          <button className="pb-tag-remove" onClick={() => removeTag(tag)} aria-label={`Eliminar ${tag}`}>×</button>
        </span>
      ))}
      <input
        className="pb-tag-input"
        placeholder="Agregar tag…"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={addTag}
      />
    </div>
  )
}

function VariablesPanel({ variables, values, onChange }) {
  if (variables.length === 0) {
    return (
      <div className="pb-vars-empty">
        Usa <code>{'{{nombre_variable}}'}</code> en el template para detectar variables automáticamente.
      </div>
    )
  }

  return (
    <>
      {variables.map((v) => (
        <div key={v} className="pb-var-item">
          <div className="pb-var-name">
            <span className="pb-var-dot" />
            {v}
          </div>
          <input
            className="pb-input"
            placeholder={`Valor para ${v}…`}
            value={values[v] || ''}
            onChange={(e) => onChange({ ...values, [v]: e.target.value })}
            aria-label={v}
          />
        </div>
      ))}
    </>
  )
}

function PreviewPanel({ template, varValues, onCopy, copied }) {
  const parts = template.split(/(\{\{\w+\}\})/g)

  return (
    <>
      <div className="pb-preview-content">
        {parts.map((part, i) => {
          const match = part.match(/^\{\{(\w+)\}\}$/)
          if (!match) return <span key={i}>{part}</span>
          const key = match[1]
          return varValues[key]
            ? <span key={i} className="pb-preview-var pb-preview-var--filled">{varValues[key]}</span>
            : <span key={i} className="pb-preview-var">{part}</span>
        })}
      </div>
      {copied && <div className="pb-copy-notice">¡Copiado al portapapeles!</div>}
    </>
  )
}

// ── Componente principal ─────────────────────────────────────────────────────

export default function PromptBuilder() {
  const [prompts, setPrompts]         = useState(INITIAL_PROMPTS)
  const [activeId, setActiveId]       = useState(INITIAL_PROMPTS[0].id)
  const [search, setSearch]           = useState('')
  const [activeCategory, setCategory] = useState('Todos')
  const [varValues, setVarValues]     = useState({})
  const [activeTab, setActiveTab]     = useState('variables')
  const [copied, setCopied]           = useState(false)

  const active = prompts.find((p) => p.id === activeId) || null

  const filteredPrompts = useMemo(() => {
    return prompts.filter((p) => {
      const matchCat = activeCategory === 'Todos' || p.category === activeCategory
      const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase()) ||
        p.tags.some((t) => t.includes(search.toLowerCase()))
      return matchCat && matchSearch
    })
  }, [prompts, search, activeCategory])

  const variables = useMemo(() => active ? extractVariables(active.template) : [], [active])

  const updateActive = useCallback((patch) => {
    setPrompts((prev) => prev.map((p) => p.id === activeId ? { ...p, ...patch } : p))
  }, [activeId])

  function handleNew() {
    const p = makeEmptyPrompt()
    setPrompts((prev) => [p, ...prev])
    setActiveId(p.id)
    setVarValues({})
  }

  function handleDelete() {
    if (!active || prompts.length === 1) return
    const remaining = prompts.filter((p) => p.id !== activeId)
    setPrompts(remaining)
    setActiveId(remaining[0].id)
    setVarValues({})
  }

  function handleSelectPrompt(id) {
    setActiveId(id)
    setVarValues({})
  }

  function handleCopy() {
    const text = active ? buildPreview(active.template, varValues) : ''
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="pb-root">
      {/* ── Sidebar ── */}
      <aside className="pb-sidebar">
        <div className="pb-sidebar-header">
          <div className="pb-sidebar-title">Biblioteca de Prompts</div>
          <input
            className="pb-search"
            placeholder="Buscar prompts…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar prompts"
          />
        </div>

        <div className="pb-categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`pb-cat-btn ${activeCategory === cat ? 'pb-cat-btn--active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="pb-prompt-list">
          {filteredPrompts.length === 0 ? (
            <div className="pb-vars-empty">No hay prompts que coincidan.</div>
          ) : (
            filteredPrompts.map((p) => (
              <PromptCard
                key={p.id}
                prompt={p}
                isActive={p.id === activeId}
                onClick={() => handleSelectPrompt(p.id)}
              />
            ))
          )}
        </div>

        <div className="pb-sidebar-footer">
          <button className="pb-new-btn" onClick={handleNew} aria-label="Nuevo prompt">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Nuevo Prompt
          </button>
        </div>
      </aside>

      {/* ── Editor ── */}
      {active ? (
        <div className="pb-main">
          <div className="pb-editor-header">
            <input
              className="pb-editor-title-input"
              value={active.name}
              onChange={(e) => updateActive({ name: e.target.value })}
              aria-label="Nombre del prompt"
            />
            <div className="pb-editor-actions">
              <button className="pb-btn pb-btn--ghost" onClick={handleDelete} aria-label="Eliminar prompt">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>
                </svg>
                Eliminar
              </button>
              <button className="pb-btn pb-btn--ghost" onClick={handleCopy} aria-label="Copiar prompt">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                Copiar
              </button>
              <button className="pb-btn pb-btn--primary" aria-label="Guardar prompt">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
                </svg>
                Guardar
              </button>
            </div>
          </div>

          <div className="pb-editor-body">
            {/* Columna de edición */}
            <div className="pb-editor-left">
              <div className="pb-field-row">
                <div className="pb-field">
                  <label className="pb-label" htmlFor="pb-category">Categoría</label>
                  <select
                    id="pb-category"
                    className="pb-select"
                    value={active.category}
                    onChange={(e) => updateActive({ category: e.target.value })}
                  >
                    {CATEGORIES.filter((c) => c !== 'Todos').map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="pb-field">
                  <label className="pb-label" htmlFor="pb-tone">Tono</label>
                  <select
                    id="pb-tone"
                    className="pb-select"
                    value={active.tone}
                    onChange={(e) => updateActive({ tone: e.target.value })}
                  >
                    {TONES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="pb-field">
                  <label className="pb-label" htmlFor="pb-format">Formato de salida</label>
                  <select
                    id="pb-format"
                    className="pb-select"
                    value={active.outputFormat}
                    onChange={(e) => updateActive({ outputFormat: e.target.value })}
                  >
                    {OUTPUT_FORMATS.map((f) => <option key={f}>{f}</option>)}
                  </select>
                </div>
              </div>

              <div className="pb-field">
                <label className="pb-label" htmlFor="pb-description">Descripción</label>
                <textarea
                  id="pb-description"
                  className="pb-textarea"
                  rows={2}
                  placeholder="¿Para qué sirve este prompt?"
                  value={active.description}
                  onChange={(e) => updateActive({ description: e.target.value })}
                />
              </div>

              <div className="pb-field">
                <label className="pb-label">Tags</label>
                <TagsInput
                  tags={active.tags}
                  onChange={(tags) => updateActive({ tags })}
                />
              </div>

              <div className="pb-template-wrap">
                <div className="pb-template-label-row">
                  <span className="pb-label">Template del Prompt</span>
                  <span className="pb-template-hint">Usa {'{{variable}}'} para variables dinámicas</span>
                </div>
                <textarea
                  className="pb-template-textarea"
                  placeholder={`Escribe aquí tu prompt...\n\nEjemplo:\nEscribe un artículo sobre {{tema}} para {{audiencia}} con tono {{tono}}.`}
                  value={active.template}
                  onChange={(e) => {
                    updateActive({ template: e.target.value })
                    setVarValues({})
                  }}
                  spellCheck={false}
                  aria-label="Template del prompt"
                />
                <div style={{ fontSize: 11, color: 'var(--pb-text-soft)', marginTop: 4 }}>
                  {variables.length} variable{variables.length !== 1 ? 's' : ''} detectada{variables.length !== 1 ? 's' : ''}: {variables.map((v) => `{{${v}}}`).join(', ') || '—'}
                </div>
              </div>
            </div>

            {/* Panel derecho */}
            <div className="pb-editor-right">
              <div className="pb-panel-tabs" role="tablist">
                {['variables', 'preview'].map((tab) => (
                  <button
                    key={tab}
                    role="tab"
                    aria-selected={activeTab === tab}
                    className={`pb-panel-tab ${activeTab === tab ? 'pb-panel-tab--active' : ''}`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab === 'variables' ? 'Variables' : 'Preview'}
                  </button>
                ))}
              </div>

              <div className="pb-panel-body">
                {activeTab === 'variables' ? (
                  <VariablesPanel
                    variables={variables}
                    values={varValues}
                    onChange={setVarValues}
                  />
                ) : (
                  <PreviewPanel
                    template={active.template}
                    varValues={varValues}
                    onCopy={handleCopy}
                    copied={copied}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="pb-empty-state">
          <svg className="pb-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2"/>
          </svg>
          <div className="pb-empty-title">Sin prompt seleccionado</div>
          <div className="pb-empty-text">Selecciona un prompt de la biblioteca o crea uno nuevo.</div>
        </div>
      )}
    </div>
  )
}
