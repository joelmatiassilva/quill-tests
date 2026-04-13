import { useEffect, useRef } from 'react'
import Quill from 'quill'
import './editor.css'

const TOOLBAR = [
  [{ font: [] }, { size: ['small', false, 'large', 'huge'] }],
  ['bold', 'italic', 'underline', 'strike'],
  [{ color: [] }, { background: [] }],
  [{ script: 'sub' }, { script: 'super' }],
  [{ header: [1, 2, 3, 4, 5, 6, false] }],
  [{ list: 'ordered' }, { list: 'bullet' }, { indent: '-1' }, { indent: '+1' }],
  [{ align: [] }],
  ['blockquote', 'code-block'],
  ['link', 'image'],
  ['clean'],
]

export default function Editor({ onWordCount, onSelectionChange }) {
  const containerRef = useRef(null)
  const quillRef     = useRef(null)

  useEffect(() => {
    if (quillRef.current) return

    const quill = new Quill(containerRef.current, {
      theme: 'snow',
      placeholder: 'Empieza a escribir…',
      modules: {
        toolbar: TOOLBAR,
        history: { delay: 1000, maxStack: 500, userOnly: true },
      },
    })

    quill.on('text-change', () => {
      const text  = quill.getText().trim()
      const words = text.length === 0 ? 0 : text.split(/\s+/).length
      onWordCount(words)
    })

    quill.on('selection-change', (range) => {
      const selected = range?.length > 0 ? quill.getText(range.index, range.length).trim() : ''
      onSelectionChange(selected)
    })

    quillRef.current = quill
  }, [onWordCount, onSelectionChange])

  return (
    <div className="editor-area">
      <div className="page">
        <div ref={containerRef} />
      </div>
    </div>
  )
}
