/**
 * Block.jsx
 *
 * Responsabilidad única: gestionar UNA instancia de Quill.
 *
 * Lo que este componente NO sabe:
 *  - Cuántos bloques hay en total
 *  - Cómo navegar entre bloques
 *  - Cómo fusionar o dividir bloques
 *
 * Lo que SÍ sabe:
 *  - Inicializar Quill con el tipo correcto
 *  - Detectar teclas críticas (Enter, Backspace, ↑, ↓)
 *  - Notificar al padre a través de callbacks
 *  - Mostrar/ocultar el selector de tipo de bloque
 */

import { useEffect, useRef, useState } from 'react'
import Quill from 'quill'
import { BLOCK_TYPES, getBlockType } from './blockTypes'

// Toolbar minimalista para el tema 'bubble' (flotante sobre selección).
// Solo formatos inline básicos — sin color para evitar el ícono "A" del snow CSS global.
const BUBBLE_TOOLBAR = [
  ['bold', 'italic', 'underline', 'strike'],
  ['link'],
  ['clean'],
]

export default function Block({
  block,          // { id, type, content }
  isFocused,      // bool: si este bloque tiene el foco
  onMount,        // (id, quillInstance) → el padre guarda la instancia
  onUpdate,       // (id, delta) → el contenido cambió
  onEnter,        // (id, cursorIndex) → se presionó Enter
  onBackspace,    // (id) → se presionó Backspace en posición 0 del bloque vacío
  onMerge,        // (id, delta) → Backspace al inicio de bloque no vacío
  onFocusPrev,    // (id) → flecha arriba al inicio
  onFocusNext,    // (id) → flecha abajo al final
  onTypeChange,   // (id, newType) → se cambió el tipo del bloque
}) {
  const containerRef  = useRef(null)
  const quillRef      = useRef(null)
  const [showMenu, setShowMenu] = useState(false)

  const typeDef = getBlockType(block.type)

  // ── Inicialización de Quill ──────────────────────────────────────────────
  useEffect(() => {
    // Guarda contra doble ejecución de React StrictMode
    if (quillRef.current) return
    // Divisores no usan Quill
    if (typeDef.noQuill) return

    const quill = new Quill(containerRef.current, {
      theme:       'bubble',
      placeholder: typeDef.placeholder,
      modules: {
        toolbar: BUBBLE_TOOLBAR,
        history: { delay: 500, maxStack: 200, userOnly: true },
      },
    })

    // Si el bloque ya tiene contenido guardado, restaurarlo
    if (block.content) {
      quill.setContents(block.content, 'silent')
    }

    // Aplicar el formato del tipo de bloque (h1, h2, blockquote, etc.)
    applyBlockFormat(quill, block.type)

    // Evento: contenido cambia
    quill.on('text-change', () => {
      onUpdate(block.id, quill.getContents())
    })

    // Teclado: lógica de navegación entre bloques
    quill.root.addEventListener('keydown', (e) => {
      handleKeyDown(e, quill)
    })

    quillRef.current = quill
    onMount(block.id, quill)
  }, []) // solo al montar

  // ── Cuando cambia el tipo desde el selector ──────────────────────────────
  useEffect(() => {
    if (!quillRef.current || typeDef.noQuill) return
    applyBlockFormat(quillRef.current, block.type)
    // Actualizar el placeholder
    quillRef.current.root.dataset.placeholder = typeDef.placeholder
  }, [block.type])

  // ── Foco externo: cuando el padre dice "este bloque tiene que tener foco" ─
  useEffect(() => {
    if (isFocused && quillRef.current) {
      quillRef.current.focus()
    }
  }, [isFocused])

  // ── Lógica de teclado ────────────────────────────────────────────────────
  function handleKeyDown(e, quill) {
    const range  = quill.getSelection()
    if (!range) return

    const docLen = quill.getLength()       // incluye el \n final
    const atStart = range.index === 0 && range.length === 0
    const atEnd   = range.index >= docLen - 1

    // ──────────────────────────────────────────────────────────────────
    // ENTER
    // En bloques de código: Enter normal dentro del bloque.
    // En el resto: Enter = crear nuevo bloque después (o dividir si hay texto).
    // ──────────────────────────────────────────────────────────────────
    if (e.key === 'Enter' && !e.shiftKey) {
      if (block.type === 'code') return  // deja que Quill lo maneje

      e.preventDefault()
      onEnter(block.id, range.index)
    }

    // Ctrl+Enter en código = nuevo bloque
    if (e.key === 'Enter' && e.ctrlKey && block.type === 'code') {
      e.preventDefault()
      onEnter(block.id, docLen - 1)
    }

    // ──────────────────────────────────────────────────────────────────
    // BACKSPACE
    // Si el bloque está vacío (solo \n) → borrar el bloque
    // Si el cursor está al inicio → fusionar con el bloque anterior
    // ──────────────────────────────────────────────────────────────────
    if (e.key === 'Backspace') {
      if (docLen === 1) {
        // Bloque vacío
        e.preventDefault()
        onBackspace(block.id)
      } else if (atStart) {
        // Inicio de bloque no vacío → fusionar con el anterior
        e.preventDefault()
        onMerge(block.id, quill.getContents())
      }
    }

    // ──────────────────────────────────────────────────────────────────
    // FLECHAS — navegar entre bloques
    // ──────────────────────────────────────────────────────────────────
    if (e.key === 'ArrowUp' && atStart) {
      e.preventDefault()
      onFocusPrev(block.id)
    }

    if (e.key === 'ArrowDown' && atEnd) {
      e.preventDefault()
      onFocusNext(block.id)
    }
  }

  // ── Cambiar tipo de bloque ───────────────────────────────────────────────
  function handleTypeSelect(newType) {
    setShowMenu(false)
    onTypeChange(block.id, newType)
  }

  // ── Render ───────────────────────────────────────────────────────────────
  if (typeDef.noQuill) {
    return (
      <div className={`be-block be-block--divider ${isFocused ? 'be-block--focused' : ''}`}>
        <hr className="be-divider" />
      </div>
    )
  }

  return (
    <div
      className={`be-block be-block--${block.type} ${isFocused ? 'be-block--focused' : ''}`}
      onClick={() => setShowMenu(false)}
    >
      {/* Botón de tipo de bloque (visible al hacer hover) */}
      <div className="be-block-handle">
        <button
          className="be-type-btn"
          onClick={(e) => { e.stopPropagation(); setShowMenu((v) => !v) }}
          title="Cambiar tipo de bloque"
          aria-label="Cambiar tipo de bloque"
          aria-expanded={showMenu}
        >
          <TypeIcon type={block.type} />
        </button>

        {/* Menú de tipos */}
        {showMenu && (
          <div className="be-type-menu" role="menu">
            {BLOCK_TYPES.filter((t) => !t.noQuill).map((t) => (
              <button
                key={t.type}
                className={`be-type-option ${block.type === t.type ? 'be-type-option--active' : ''}`}
                onClick={() => handleTypeSelect(t.type)}
                role="menuitem"
              >
                <span className="be-type-option-label">{t.label}</span>
                <span className="be-type-option-shortcut">{t.shortcut}</span>
              </button>
            ))}
            <div className="be-type-menu-divider" />
            <button
              className="be-type-option"
              onClick={() => handleTypeSelect('divider')}
              role="menuitem"
            >
              <span className="be-type-option-label">Divisor</span>
              <span className="be-type-option-shortcut">/divisor</span>
            </button>
          </div>
        )}
      </div>

      {/* El div donde Quill inyecta el editor */}
      <div className="be-block-content" ref={containerRef} />
    </div>
  )
}

// ── Helpers locales ──────────────────────────────────────────────────────────

/**
 * Aplica el formato de línea de Quill según el tipo de bloque.
 * Primero limpia formatos anteriores, luego aplica el nuevo.
 */
function applyBlockFormat(quill, type) {
  const len = quill.getLength()

  // Limpiar formatos de bloque anteriores
  quill.formatLine(0, len, { header: false, blockquote: false, 'code-block': false }, 'silent')

  const { quillFormat } = getBlockType(type)
  if (quillFormat) {
    quill.formatLine(0, len, quillFormat, 'silent')
  }
}

/** Icono de texto para mostrar el tipo actual del bloque */
function TypeIcon({ type }) {
  const ICONS = {
    paragraph: 'T',
    h1:        'H1',
    h2:        'H2',
    h3:        'H3',
    quote:     '"',
    code:      '</>',
    divider:   '—',
  }
  return <span className="be-type-icon-text">{ICONS[type] ?? 'T'}</span>
}
