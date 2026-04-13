import { useState, useRef, useEffect } from 'react'
import { ACTION_GROUPS } from './actions'
import { getAIResponse } from './aiService'
import './chat.css'

const WELCOME = {
  id: 0,
  role: 'assistant',
  text: '¡Hola! Soy tu asistente de escritura. Selecciona un texto en el documento o escribe tu consulta. También puedes usar las acciones rápidas.',
}

function makeMessage(role, text, actionLabel = null, contextText = null) {
  return { id: Date.now() + Math.random(), role, text, actionLabel, contextText }
}

// ── Sub-componentes de presentación ────────────────────────────────────────

function Message({ msg }) {
  return (
    <div className={`chat-msg chat-msg--${msg.role}`}>
      {msg.role === 'assistant' && <div className="chat-avatar">✦</div>}
      <div className="chat-bubble">
        {msg.actionLabel && <span className="chat-action-tag">{msg.actionLabel}</span>}
        {msg.contextText && (
          <blockquote className="chat-context">
            "{msg.contextText.slice(0, 120)}{msg.contextText.length > 120 ? '…' : ''}"
          </blockquote>
        )}
        <p className="chat-bubble-text">{msg.text}</p>
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="chat-msg chat-msg--assistant">
      <div className="chat-avatar">✦</div>
      <div className="chat-bubble chat-bubble--loading">
        <span /><span /><span />
      </div>
    </div>
  )
}

function SelectionBar({ text, onClear }) {
  return (
    <div className="chat-selection-bar">
      <span className="chat-selection-label">Seleccionado:</span>
      <span className="chat-selection-text">
        "{text.slice(0, 80)}{text.length > 80 ? '…' : ''}"
      </span>
      <button className="chat-selection-clear" onClick={onClear} title="Deseleccionar">×</button>
    </div>
  )
}

function QuickActions({ groups, disabled, onAction }) {
  return (
    <div className="chat-actions">
      {groups.map((group) => (
        <div key={group.label} className="chat-action-group">
          <p className="chat-action-group-label">{group.label}</p>
          <div className="chat-action-buttons">
            {group.actions.map((a) => (
              <button
                key={a.key}
                className="chat-action-btn"
                onClick={() => onAction(a.key, a.label)}
                disabled={disabled}
                title={a.label}
              >
                {a.icon} {a.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function ChatInput({ value, onChange, onSend, disabled, hasSelection }) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      onSend()
    }
  }

  return (
    <div className="chat-input-area">
      <textarea
        className="chat-input"
        placeholder={hasSelection ? 'Pregunta sobre el texto seleccionado…' : 'Escribe tu consulta…'}
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        rows={2}
        disabled={disabled}
      />
      <button className="chat-send-btn" onClick={onSend} disabled={disabled || !value.trim()}>
        ➤
      </button>
    </div>
  )
}

// ── Componente principal ────────────────────────────────────────────────────

export default function Chat({ selectedText, onClearSelection }) {
  const [messages, setMessages]       = useState([WELCOME])
  const [input, setInput]             = useState('')
  const [loading, setLoading]         = useState(false)
  const [showActions, setShowActions] = useState(true)
  const bottomRef                     = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function handleAction(actionKey, actionLabel) {
    if (!selectedText) {
      push(makeMessage('assistant', 'Selecciona un texto en el documento para aplicar esta acción.'))
      return
    }
    push(makeMessage('user', `Acción: ${actionLabel}`, actionLabel, selectedText))
    setLoading(true)
    const reply = await getAIResponse(actionKey, selectedText, null)
    setLoading(false)
    push(makeMessage('assistant', reply, actionLabel, selectedText))
  }

  async function handleSend() {
    const text = input.trim()
    if (!text) return
    push(makeMessage('user', text, null, selectedText || null))
    setInput('')
    setLoading(true)
    const reply = await getAIResponse(null, selectedText, text)
    setLoading(false)
    push(makeMessage('assistant', reply))
  }

  function push(msg) {
    setMessages((prev) => [...prev, msg])
  }

  return (
    <aside className="chat-panel">
      <div className="chat-header">
        <span className="chat-header-icon">✦</span>
        <span className="chat-header-title">Asistente IA</span>
        <button
          className="chat-header-toggle"
          title="Mostrar / ocultar acciones"
          onClick={() => setShowActions((v) => !v)}
        >
          {showActions ? '⬆' : '⬇'}
        </button>
      </div>

      {selectedText && <SelectionBar text={selectedText} onClear={onClearSelection} />}

      {showActions && (
        <QuickActions groups={ACTION_GROUPS} disabled={loading} onAction={handleAction} />
      )}

      <div className="chat-messages">
        {messages.map((msg) => <Message key={msg.id} msg={msg} />)}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      <ChatInput
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onSend={handleSend}
        disabled={loading}
        hasSelection={!!selectedText}
      />
    </aside>
  )
}
