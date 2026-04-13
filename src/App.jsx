import { useState, useCallback } from 'react'
import Header        from './Header'
import Editor        from './Editor'
import Chat          from './Chat'
import PromptBuilder from './PromptBuilder'
import BlockEditor   from './BlockEditor'
import './base.css'

export default function App() {
  // 'editor' | 'promptBuilder' | 'blockEditor'
  const [view,         setView]         = useState('editor')
  const [title,        setTitle]        = useState('Documento sin título')
  const [saved,        setSaved]        = useState(true)
  const [wordCount,    setWordCount]    = useState(0)
  const [selectedText, setSelectedText] = useState('')

  const handleTitleChange = (e) => {
    setTitle(e.target.value)
    setSaved(false)
    setTimeout(() => setSaved(true), 1500)
  }

  const handleWordCount       = useCallback((n)    => setWordCount(n),      [])
  const handleSelectionChange = useCallback((text) => setSelectedText(text), [])

  return (
    <>
      <Header
        title={title}
        onTitleChange={handleTitleChange}
        saved={saved}
        view={view}
        onViewChange={setView}
      />

      {view === 'editor' && (
        <>
          <div className="main-layout">
            <Editor onWordCount={handleWordCount} onSelectionChange={handleSelectionChange} />
            <Chat selectedText={selectedText} onClearSelection={() => setSelectedText('')} />
          </div>
          <div className="word-count">
            {wordCount} {wordCount === 1 ? 'palabra' : 'palabras'}
          </div>
        </>
      )}

      {view === 'promptBuilder' && <PromptBuilder />}

      {view === 'blockEditor'   && <BlockEditor />}
    </>
  )
}
