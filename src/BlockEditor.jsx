/**
 * BlockEditor.jsx
 *
 * Responsabilidad: orquestar el array de bloques.
 *
 * Este componente es el "cerebro" del editor de bloques. Sabe:
 *  - La lista completa de bloques
 *  - Qué bloque tiene el foco
 *  - Cómo crear, borrar, dividir y fusionar bloques
 *  - Cómo navegar entre bloques
 *
 * NO conoce los detalles internos de Quill: eso es responsabilidad de Block.jsx.
 */

import { useState, useRef, useCallback } from 'react'
import Block from './Block'
import { makeBlock, INITIAL_BLOCKS } from './blockTypes'
import './blockEditor.css'

export default function BlockEditor() {
  const [blocks,      setBlocks]      = useState(INITIAL_BLOCKS)
  const [focusedId,   setFocusedId]   = useState(INITIAL_BLOCKS[0].id)
  const [wordCount,   setWordCount]   = useState(0)

  // Mapa de instancias Quill: { [blockId]: quillInstance }
  // Se usa useRef (no state) porque cambiar esto no debe re-renderizar
  const quillsRef = useRef({})

  // ── Quill instance registry ─────────────────────────────────────────────
  const handleMount = useCallback((id, quill) => {
    quillsRef.current[id] = quill
  }, [])

  // ── Actualización de contenido ──────────────────────────────────────────
  const handleUpdate = useCallback((id, delta) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, content: delta } : b))
    )

    // Recalcular word count sumando texto de todas las instancias
    const total = Object.values(quillsRef.current)
      .map((q) => q.getText().trim())
      .filter(Boolean)
      .join(' ')
    const words = total ? total.split(/\s+/).length : 0
    setWordCount(words)
  }, [])

  // ── Tipo de bloque ──────────────────────────────────────────────────────
  const handleTypeChange = useCallback((id, newType) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, type: newType } : b))
    )
  }, [])

  // ── ENTER: crear nuevo bloque (o dividir) ───────────────────────────────
  const handleEnter = useCallback((id, cursorIndex) => {
    setBlocks((prev) => {
      const idx   = prev.findIndex((b) => b.id === id)
      const quill = quillsRef.current[id]

      // Texto después del cursor → va al nuevo bloque
      let afterContent = null
      if (quill) {
        const docLen = quill.getLength()
        const after  = quill.getContents(cursorIndex, docLen - cursorIndex - 1)
        if (after.ops?.length) {
          // Borrar ese trozo del bloque actual
          quill.deleteText(cursorIndex, docLen - cursorIndex - 1, 'user')
          afterContent = after
        }
      }

      const newBlock = makeBlock('paragraph')
      if (afterContent) newBlock.content = afterContent

      const next = [...prev]
      next.splice(idx + 1, 0, newBlock)

      // Programar foco al nuevo bloque (después del render)
      setTimeout(() => setFocusedId(newBlock.id), 0)

      return next
    })
  }, [])

  // ── BACKSPACE en bloque vacío: borrar el bloque ─────────────────────────
  const handleBackspace = useCallback((id) => {
    setBlocks((prev) => {
      if (prev.length === 1) return prev  // siempre al menos 1 bloque

      const idx = prev.findIndex((b) => b.id === id)

      // Limpiar la instancia de Quill huérfana
      delete quillsRef.current[id]

      const prevId = prev[idx - 1]?.id ?? prev[idx + 1]?.id
      setTimeout(() => {
        setFocusedId(prevId)
        // Mover cursor al final del bloque previo
        const q = quillsRef.current[prevId]
        if (q) q.setSelection(q.getLength() - 1, 0)
      }, 0)

      return prev.filter((b) => b.id !== id)
    })
  }, [])

  // ── BACKSPACE al inicio de bloque no vacío: fusionar con el anterior ─────
  const handleMerge = useCallback((id, content) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id)
      if (idx === 0) return prev  // no hay bloque anterior

      const prevBlock = prev[idx - 1]
      const prevQuill = quillsRef.current[prevBlock.id]
      if (!prevQuill) return prev

      // Posición donde se va a insertar (al final del bloque previo, antes del \n)
      const insertAt = prevQuill.getLength() - 1

      // Insertar el contenido de este bloque al final del anterior
      prevQuill.updateContents(
        { ops: [{ retain: insertAt }, ...content.ops] },
        'user'
      )

      delete quillsRef.current[id]

      setTimeout(() => {
        setFocusedId(prevBlock.id)
        prevQuill.setSelection(insertAt, 0)
      }, 0)

      return prev.filter((b) => b.id !== id)
    })
  }, [])

  // ── Navegación con flechas ───────────────────────────────────────────────
  const handleFocusPrev = useCallback((id) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id)
      if (idx > 0) {
        const prevId = prev[idx - 1].id
        setFocusedId(prevId)
        const q = quillsRef.current[prevId]
        if (q) setTimeout(() => q.setSelection(0, 0), 0)
      }
      return prev
    })
  }, [])

  const handleFocusNext = useCallback((id) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id)
      if (idx < prev.length - 1) {
        const nextId = prev[idx + 1].id
        setFocusedId(nextId)
        const q = quillsRef.current[nextId]
        if (q) setTimeout(() => q.setSelection(0, 0), 0)
      }
      return prev
    })
  }, [])

  // ── Botón nuevo bloque ──────────────────────────────────────────────────
  function addBlock() {
    const newBlock = makeBlock('paragraph')
    setBlocks((prev) => [...prev, newBlock])
    setTimeout(() => setFocusedId(newBlock.id), 0)
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="be-root">
      {/* Header del Block Editor */}
      <div className="be-header">
        <div className="be-header-info">
          <h1 className="be-header-title">Editor de Bloques</h1>
          <span className="be-header-subtitle">Cada párrafo es un bloque independiente · Quill Bubble theme</span>
        </div>
        <div className="be-header-actions">
          <span className="be-word-count">{wordCount} {wordCount === 1 ? 'palabra' : 'palabras'}</span>
          <button className="be-add-btn" onClick={addBlock} aria-label="Agregar bloque">
            <PlusIcon /> Nuevo bloque
          </button>
        </div>
      </div>

      {/* Leyenda de ayuda */}
      <div className="be-hint-bar">
        <span>Hover en el bloque → ícono de tipo · Enter = nuevo bloque · Backspace al inicio = fusionar · ↑↓ = navegar</span>
      </div>

      {/* Lista de bloques */}
      <div className="be-canvas">
        {blocks.map((block) => (
          <Block
            key={block.id}
            block={block}
            isFocused={focusedId === block.id}
            onMount={handleMount}
            onUpdate={handleUpdate}
            onEnter={handleEnter}
            onBackspace={handleBackspace}
            onMerge={handleMerge}
            onFocusPrev={handleFocusPrev}
            onFocusNext={handleFocusNext}
            onTypeChange={handleTypeChange}
          />
        ))}

        {/* Área clickeable al final para agregar bloque */}
        <div
          className="be-add-area"
          onClick={addBlock}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && addBlock()}
          aria-label="Hacer clic para agregar nuevo bloque"
        >
          Hacer clic para agregar un bloque
        </div>
      </div>
    </div>
  )
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}
