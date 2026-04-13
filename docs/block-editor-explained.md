# Editor de Bloques — Guía de estudio

> Cómo funciona el Block Editor, qué cambia respecto al Editor A4, y por qué cada decisión.

---

## 1. Para qué sirve este feature

El Block Editor existe para responder una pregunta concreta:

**¿Qué cambia cuando, en lugar de un documento como hoja A4, cada párrafo es un bloque independiente?**

La respuesta corta: cambia casi todo internamente, aunque visualmente parezca simple.

---

## 2. Estructura de archivos (separados intencionalmente)

```
src/
├── blockTypes.js    ← datos puros, sin lógica
├── Block.jsx        ← una instancia de Quill, un bloque
├── BlockEditor.jsx  ← orquesta el array de bloques
└── blockEditor.css  ← estilos propios, sin pisar al editor A4
```

Cada archivo tiene una sola razón para existir. Si cambia el diseño, solo tocás `blockEditor.css`. Si cambia cómo se crea un bloque, solo tocás `blockTypes.js`.

---

## 3. La diferencia central con el Editor A4

| | Editor A4 (`Editor.jsx`) | Block Editor (`BlockEditor.jsx`) |
|---|---|---|
| Instancias de Quill | **1** | **N** (una por bloque) |
| Tema de Quill | `snow` (toolbar fijo arriba) | `bubble` (toolbar flotante) |
| CSS del toolbar | `position: fixed` sobrescrito | El default de bubble, sin override |
| Estado del contenido | Un solo Delta | Array de bloques con su propio Delta |
| Enter | Quill crea párrafo interno | El componente crea un **nuevo bloque** |
| Backspace | Quill lo maneja solo | El componente **fusiona bloques** |
| Foco entre secciones | No aplica | Navegación manual entre instancias |

---

## 4. `blockTypes.js` — Datos puros

```js
export const BLOCK_TYPES = [
  {
    type:        'h1',
    label:       'Título 1',
    placeholder: 'Título 1',
    quillFormat: { header: 1 },   // ← esto le dice a Quill qué formato aplicar
    noQuill:     false,
  },
  {
    type:    'divider',
    noQuill: true,                // ← este tipo NO usa Quill, solo es un <hr>
  },
  // ...
]
```

**¿Por qué `quillFormat`?**

Quill no tiene un concepto de "tipo de bloque". Lo que tiene son *formatos de línea*: `{ header: 1 }`, `{ blockquote: true }`, `{ 'code-block': true }`. Al cambiar el tipo de un bloque, lo que hacemos es llamar:

```js
quill.formatLine(0, quill.getLength(), { header: 1 }, 'silent')
```

El `'silent'` evita que ese cambio dispare el evento `text-change` y genere un ciclo de renders.

**`makeBlock(type)`** es la función fábrica: crea un objeto `{ id, type, content: null }` con un id único. Está aquí y no en otro lado porque es un detalle de la estructura de datos, no de UI.

---

## 5. `Block.jsx` — Una instancia de Quill

### Responsabilidad única

Este componente sabe cómo:
- Inicializar **una** instancia de Quill
- Detectar las teclas críticas
- Avisar al padre qué pasó

**No sabe** cuántos bloques hay, cómo crear bloques nuevos, ni cómo ordenarlos. Eso es trabajo del padre.

### El init de Quill

```js
const quill = new Quill(containerRef.current, {
  theme: 'bubble',               // ← flotante, no fijo
  placeholder: typeDef.placeholder,
  modules: {
    toolbar: BUBBLE_TOOLBAR,     // solo formatos inline: bold, italic, link, color
    history: { delay: 500, maxStack: 200, userOnly: true },
  },
})
```

La diferencia clave con el Editor A4: **`theme: 'bubble'`**.

Con `snow`, el toolbar se renderiza como un `<div>` hermano encima del editor y queda fijo (lo que nos obligó a usar `position: fixed` con cálculos de píxeles).

Con `bubble`, el toolbar aparece como un tooltip flotante sobre el texto seleccionado. No hay nada que sobreescribir en CSS para posicionarlo: Quill lo maneja solo.

### Cómo se aplica el formato del tipo

```js
function applyBlockFormat(quill, type) {
  const len = quill.getLength()

  // Paso 1: limpiar cualquier formato de bloque anterior
  quill.formatLine(0, len, { header: false, blockquote: false, 'code-block': false }, 'silent')

  // Paso 2: aplicar el nuevo
  const { quillFormat } = getBlockType(type)
  if (quillFormat) {
    quill.formatLine(0, len, quillFormat, 'silent')
  }
}
```

Se llama en dos momentos: al inicializar el bloque y cuando el usuario cambia el tipo desde el menú.

El paso 1 (limpiar) es necesario porque Quill acumula formatos. Sin eso, si convertís un H1 a `paragraph`, el `{ header: 1 }` quedaría activo aunque visualmente no se note.

### La lógica de teclado — el corazón del componente

```js
quill.root.addEventListener('keydown', (e) => {
  const range  = quill.getSelection()
  const docLen = quill.getLength()       // incluye el \n final que Quill agrega siempre
  const atStart = range.index === 0 && range.length === 0
  const atEnd   = range.index >= docLen - 1

  // ENTER
  if (e.key === 'Enter' && !e.shiftKey) {
    if (block.type === 'code') return    // en código, Enter es una nueva línea
    e.preventDefault()
    onEnter(block.id, range.index)
  }

  // BACKSPACE
  if (e.key === 'Backspace') {
    if (docLen === 1) {                  // bloque vacío (solo el \n de Quill)
      e.preventDefault()
      onBackspace(block.id)
    } else if (atStart) {               // cursor al inicio, texto en el bloque
      e.preventDefault()
      onMerge(block.id, quill.getContents())
    }
  }

  // FLECHAS
  if (e.key === 'ArrowUp' && atStart) {
    e.preventDefault()
    onFocusPrev(block.id)
  }
  if (e.key === 'ArrowDown' && atEnd) {
    e.preventDefault()
    onFocusNext(block.id)
  }
})
```

**¿Por qué `e.preventDefault()` en Enter?**

Sin eso, Quill crearía un párrafo nuevo *dentro del mismo bloque* (su comportamiento default). Lo prevenimos para poder crear un *bloque nuevo* como unidad independiente.

**La excepción del bloque `code`:**

En un bloque de código, Enter debería agregar una nueva línea dentro del mismo bloque (comportamiento normal de editor de código). `Ctrl+Enter` es el que crea el bloque nuevo.

**`docLen === 1`:**

Quill siempre tiene al menos un `\n` al final. Un bloque "vacío" en términos de Quill tiene `length === 1` (solo ese `\n`). Por eso la condición no es `=== 0`.

### El selector de tipo de bloque

```jsx
<div className="be-block-handle">       {/* visible solo en hover, CSS opacity */}
  <button onClick={() => setShowMenu(v => !v)}>
    <TypeIcon type={block.type} />
  </button>

  {showMenu && (
    <div className="be-type-menu">
      {BLOCK_TYPES.map(t => (
        <button onClick={() => handleTypeSelect(t.type)}>
          {t.label}   {t.shortcut}
        </button>
      ))}
    </div>
  )}
</div>
```

`showMenu` es estado local del bloque (`useState`), no sube al padre. El padre no necesita saber si el menú está abierto. Esto es KISS: el estado vive en el nivel más bajo posible.

### El prop `onMount`

```js
onMount(block.id, quill)
```

Este callback es clave. El padre (`BlockEditor`) necesita una referencia a cada instancia de Quill para poder manipularlas desde afuera (fusionar contenido, mover el cursor, etc.). En vez de usar `forwardRef` + `useImperativeHandle`, la solución más simple es pasar un callback que le dé al padre la instancia.

---

## 6. `BlockEditor.jsx` — El orquestador

### Estado del componente

```js
const [blocks,    setBlocks]    = useState(INITIAL_BLOCKS)  // el array de bloques
const [focusedId, setFocusedId] = useState(...)             // qué bloque tiene foco
const [wordCount, setWordCount] = useState(0)               // suma de todos los bloques

const quillsRef = useRef({})    // { [blockId]: quillInstance } — NO es state
```

**¿Por qué `quillsRef` es un `useRef` y no `useState`?**

Porque guardar las instancias de Quill en state re-renderizaría el componente cada vez que un bloque se monta. Las instancias de Quill son objetos imperativos: los tenemos que consultar cuando necesitamos hacer algo (fusionar, mover cursor), no para renderizar.

### Las 5 operaciones sobre bloques

#### 1. `handleEnter(id, cursorIndex)` — Crear o dividir

```js
// Texto después del cursor → va al nuevo bloque
const after = quill.getContents(cursorIndex, docLen - cursorIndex - 1)
if (after.ops?.length) {
  quill.deleteText(cursorIndex, ...)   // borra esa parte del bloque actual
  afterContent = after
}

const newBlock = makeBlock('paragraph')
if (afterContent) newBlock.content = afterContent  // el nuevo bloque tiene el texto que sobraba

// Insertar el nuevo bloque DESPUÉS del actual en el array
next.splice(idx + 1, 0, newBlock)
setTimeout(() => setFocusedId(newBlock.id), 0)
```

**¿Por qué `setTimeout`?**

`setFocusedId` dentro del `setBlocks` updater provoca un re-render. El nuevo bloque existe en el array pero su instancia de Quill todavía no fue creada (eso ocurre en `useEffect` del componente `Block` recién montado). El `setTimeout(..., 0)` pone el foco en la cola de eventos, después de que React terminó el render y Quill se inicializó.

#### 2. `handleBackspace(id)` — Borrar bloque vacío

```js
if (prev.length === 1) return prev  // regla: siempre al menos 1 bloque

delete quillsRef.current[id]       // limpiar la referencia huérfana

setTimeout(() => {
  setFocusedId(prevId)
  quillsRef.current[prevId]?.setSelection(quill.getLength() - 1, 0)  // cursor al final del previo
}, 0)

return prev.filter(b => b.id !== id)
```

#### 3. `handleMerge(id, content)` — Fusionar con el anterior

Esta es la operación más compleja. Ocurre cuando el cursor está al inicio de un bloque con texto y el usuario presiona Backspace.

```js
const insertAt = prevQuill.getLength() - 1  // justo antes del \n final

prevQuill.updateContents(
  { ops: [{ retain: insertAt }, ...content.ops] },
  'user'
)
```

`updateContents` recibe un Delta de *cambios*, no el contenido completo. El `{ retain: insertAt }` le dice "mantené los primeros N caracteres intactos", y luego `...content.ops` agrega el contenido del bloque que se fusiona.

#### 4. `handleFocusPrev` / `handleFocusNext` — Navegación

```js
const q = quillsRef.current[prevId]
if (q) setTimeout(() => q.setSelection(0, 0), 0)
```

Llamar `quill.setSelection()` da foco al editor y posiciona el cursor. Sin el `setTimeout` puede fallar si React todavía no terminó el ciclo de render.

#### 5. `handleTypeChange(id, newType)` — Cambiar tipo

```js
setBlocks(prev => prev.map(b => b.id === id ? { ...b, type: newType } : b))
```

Solo actualiza el tipo en el array. El efecto de aplicar el formato de Quill está en `Block.jsx` en un `useEffect` que observa `block.type`.

---

## 7. `blockEditor.css` — Por qué no hay toolbar fijo

```css
/* Editor A4 — toolbar fijo sobrescrito */
.ql-toolbar.ql-snow {
  position: fixed;
  top: 112px;       /* calculado manualmente */
  right: 340px;     /* deja espacio para el chat */
}

/* Block Editor — NADA de esto */
/* El toolbar bubble es flotante, Quill lo posiciona solo */
```

Esta ausencia es intencional y es una de las diferencias más importantes para estudiar.

Con `theme: 'bubble'`, el toolbar es un tooltip que Quill genera y posiciona usando `getBoundingClientRect` del texto seleccionado. No interfiere con el layout. No necesita `z-index` calculado. No tiene conflictos con el header.

**Overrides que sí hacemos:**

```css
/* Tipografía por tipo de bloque */
.be-block--h1 .ql-editor { font-size: 2em;   font-weight: 700; }
.be-block--h2 .ql-editor { font-size: 1.5em; font-weight: 700; }
.be-block--quote .ql-editor {
  border-left: 3px solid #ddd;
  padding-left: 16px;
  font-style: italic;
}
.be-block--code .ql-editor {
  font-family: 'Menlo', monospace;
  background: #f8f8f8;
  border-radius: 6px;
}
```

Aunque el *tipo* de bloque lo controla Quill (via `formatLine`), el *aspecto visual* diferenciado lo hacemos por CSS. Esto separa la lógica del dato (Quill sabe que es `header: 1`) de la presentación (CSS sabe cómo renderizar ese tipo).

---

## 8. Comparación de complejidades

### Qué es más complejo en el Block Editor

| Aspecto | Complejidad |
|---|---|
| Múltiples instancias de Quill | Gestionar montaje, desmontaje y referencias manuales |
| Enter → nuevo bloque | Coordinar split del Delta + re-render + setTimeout para foco |
| Backspace → fusionar | Construir un Delta compuesto con `updateContents` |
| Foco entre bloques | Sin `focusedId` en state el cursor se pierde |
| Word count | Hay que sumar texto de N instancias de Quill |

### Qué es más simple en el Block Editor

| Aspecto | Por qué |
|---|---|
| CSS del toolbar | No hay nada que sobreescribir (bubble es autónomo) |
| Almacenamiento | Array serializable de `{ id, type, content }` |
| Tipos de bloque | Un selector visual simple vs estilos inline en toolbar |

---

## 9. Qué se puede explorar a partir de aquí

**A. Comando `/` (slash commands)**

Cuando el usuario escribe `/` al inicio de un bloque vacío, mostrar el menú de tipos. Implementación: escuchar `text-change`, detectar si el texto del bloque es solo `/`, abrir el menú, filtrar por lo que escribe el usuario.

**B. Drag & drop para reordenar**

Usar la HTML5 Drag API o una librería como `@dnd-kit/core`. Cada `.be-block` sería draggable. Al soltar, reordenar el array `blocks`.

**C. Persistencia**

```js
// Guardar
localStorage.setItem('blocks', JSON.stringify(
  blocks.map(b => ({ ...b, content: quillsRef.current[b.id]?.getContents() }))
))

// Restaurar
const saved = JSON.parse(localStorage.getItem('blocks') ?? '[]')
setBlocks(saved.length ? saved : INITIAL_BLOCKS)
```

**D. Colaboración en tiempo real**

Cada bloque tendría su propio canal de sincronización. Un cambio en el bloque 3 solo sincroniza el Delta del bloque 3, no de todo el documento. Esto es más eficiente que sincronizar un Delta monolítico.

**E. Tipos de bloque adicionales**

- `image` → bloque sin Quill, solo una imagen con caption editable
- `table` → bloque con grid de celdas, cada celda con su Quill
- `embed` → un iframe o video de YouTube

**F. Integrar el Chat lateral**

El chat ya funciona con selección de texto en el Editor A4 via `selection-change`. En el Block Editor, la selección puede venir de cualquiera de las N instancias. Habría que agregar listener `selection-change` en cada bloque y unificar el texto seleccionado al nivel de `BlockEditor`.

---

## 10. Resumen: qué aprendiste con este feature

```
1. Quill puede usarse N veces en una misma página
2. Cada instancia es un objeto independiente con su propio Delta
3. theme:'bubble' elimina la complejidad del toolbar fijo
4. Las operaciones complejas (Enter, Backspace) requieren coordinar
   el DOM de Quill con el estado de React vía setTimeout
5. useRef es más apropiado que useState para guardar instancias imperativas
6. formatLine() es cómo Quill aplica tipos de bloque (h1, blockquote, etc.)
7. Un bloque "vacío" en Quill tiene getLength() === 1 (el \n siempre está)
```
