/**
 * blockTypes.js
 *
 * Datos puros que definen los tipos de bloque disponibles.
 * Sin lógica: solo configuración. Cualquier componente puede importar esto.
 *
 * Cada tipo describe:
 *  - type        → identificador interno
 *  - label       → nombre visible en el selector
 *  - shortcut    → texto del comando slash (ej: /h1)
 *  - placeholder → texto gris cuando el bloque está vacío
 *  - quillFormat → qué formato aplicar en Quill (null = sin formato especial)
 *  - noQuill     → true si NO necesita instancia de Quill (ej: divisor)
 */
export const BLOCK_TYPES = [
  {
    type:        'paragraph',
    label:       'Párrafo',
    shortcut:    '/texto',
    placeholder: "Escribe algo, o '/' para comandos…",
    quillFormat: null,
    noQuill:     false,
  },
  {
    type:        'h1',
    label:       'Título 1',
    shortcut:    '/h1',
    placeholder: 'Título 1',
    quillFormat: { header: 1 },
    noQuill:     false,
  },
  {
    type:        'h2',
    label:       'Título 2',
    shortcut:    '/h2',
    placeholder: 'Título 2',
    quillFormat: { header: 2 },
    noQuill:     false,
  },
  {
    type:        'h3',
    label:       'Título 3',
    shortcut:    '/h3',
    placeholder: 'Título 3',
    quillFormat: { header: 3 },
    noQuill:     false,
  },
  {
    type:        'quote',
    label:       'Cita',
    shortcut:    '/cita',
    placeholder: 'Escribe una cita…',
    quillFormat: { blockquote: true },
    noQuill:     false,
  },
  {
    type:        'code',
    label:       'Código',
    shortcut:    '/codigo',
    placeholder: '// Escribe código…',
    quillFormat: { 'code-block': true },
    noQuill:     false,
  },
  {
    type:        'divider',
    label:       'Divisor',
    shortcut:    '/divisor',
    placeholder: '',
    quillFormat: null,
    noQuill:     true,   // render como <hr>, sin Quill
  },
]

/** Devuelve la configuración de un tipo. Fallback a 'paragraph'. */
export function getBlockType(type) {
  return BLOCK_TYPES.find((b) => b.type === type) ?? BLOCK_TYPES[0]
}

/** Crea un nuevo objeto de bloque con un id único. */
export function makeBlock(type = 'paragraph') {
  return {
    id:      `block-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type,
    content: null,   // Delta de Quill, null hasta que se escribe algo
  }
}

/** Los INITIAL_BLOCKS que se muestran al abrir el Block Editor */
export const INITIAL_BLOCKS = [
  { ...makeBlock('h1'),       id: 'block-init-1' },
  { ...makeBlock('paragraph'), id: 'block-init-2' },
  { ...makeBlock('paragraph'), id: 'block-init-3' },
]
