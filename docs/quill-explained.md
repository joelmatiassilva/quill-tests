# Guía didáctica: Quill 1.3.7 en este proyecto

> Explicación detallada de qué partes de [v1.quilljs.com/docs/quickstart](https://v1.quilljs.com/docs/quickstart) usamos, dónde, por qué, y qué problemas surgieron.

---

## Tabla de contenidos

1. [¿Qué es Quill y qué construimos?](#1-qué-es-quill-y-qué-construimos)
2. [Instalación: las 2 piezas obligatorias del Quickstart](#2-instalación-las-2-piezas-obligatorias-del-quickstart)
3. [Anatomía de `Editor.jsx` línea por línea](#3-anatomía-de-editorjsx-línea-por-línea)
4. [La configuración del toolbar (la parte más rica)](#4-la-configuración-del-toolbar-la-parte-más-rica)
5. [Los eventos: `text-change` y `selection-change`](#5-los-eventos-text-change-y-selection-change)
6. [La API de selección y rangos](#6-la-api-de-selección-y-rangos)
7. [Las clases CSS de Quill que sobrescribimos](#7-las-clases-css-de-quill-que-sobrescribimos)
8. [Complejidad real: los 5 problemas que enfrentamos](#8-complejidad-real-los-5-problemas-que-enfrentamos)
9. [Qué más se puede hacer con Quill](#9-qué-más-se-puede-hacer-con-quill)
10. [Recursos oficiales](#10-recursos-oficiales)

---

## 1. ¿Qué es Quill y qué construimos?

**Quill** es un editor de texto enriquecido (rich text / WYSIWYG) construido sobre `contenteditable` (la API nativa del navegador) pero abstrayendo todas sus rarezas. En lugar de manipular HTML directamente, Quill trabaja con un formato propio llamado **Delta** (un JSON estructurado tipo Operational Transform, ideal para colaboración en tiempo real).

En este proyecto Quill es **el componente central del editor**, pero está rodeado de UI propia (Header tipo Google Docs, Chat lateral con IA, Prompt Builder). Quill solo se encarga de la zona de escritura.

**Lo que el Quickstart te muestra (mínimo viable):**

```html
<link href="https://cdn.quilljs.com/1.3.7/quill.snow.css" rel="stylesheet">
<div id="editor"></div>
<script src="https://cdn.quilljs.com/1.3.7/quill.js"></script>
<script>
  const quill = new Quill('#editor', { theme: 'snow' });
</script>
```

**Lo que nosotros construimos:** lo mismo, pero integrado en React, con un toolbar personalizado, eventos enganchados a estado de React, y CSS sobrescrito para verse como una hoja A4.

---

## 2. Instalación: las 2 piezas obligatorias del Quickstart

El Quickstart de Quill tiene dos requisitos no negociables:

### 2a. La hoja de estilos del tema

Archivo: **`index.html` línea 8**

```html
<link href="https://cdn.quilljs.com/1.3.7/quill.snow.css" rel="stylesheet" />
```

**¿Por qué desde CDN y no como `import`?** Quill 1.3.7 distribuye el CSS junto con el paquete npm (`node_modules/quill/dist/quill.snow.css`), así que podríamos haberlo importado en JS. Lo cargamos por CDN porque es la forma exacta que muestra el Quickstart y simplifica el bundle de Vite (no tiene que procesar ese CSS).

**¿Qué trae ese CSS?** Estilos para todos los elementos generados por Quill:
- `.ql-toolbar` (la barra de herramientas)
- `.ql-container` (el contenedor del editor)
- `.ql-editor` (el área editable)
- Iconos SVG inline para cada botón del toolbar
- Estilos del menú desplegable (font, size, color picker)
- Tooltips para inserción de links e imágenes

**Alternativa: Bubble theme.** Si en vez de `quill.snow.css` cargás `quill.bubble.css`, el toolbar se vuelve flotante (aparece arriba de la selección de texto, como Medium). Cambio mínimo, comportamiento muy distinto.

### 2b. El paquete JavaScript

Lo instalamos con `npm install quill@1` (`package.json` línea ~17). Esto hace dos cosas:

- Nos da el constructor `Quill` que importamos en `Editor.jsx` línea 2:
  ```js
  import Quill from 'quill'
  ```
- Vite resuelve el módulo y lo incluye en el bundle al hacer `npm run build`.

**Versión:** Usamos `quill@1.3.7` (la última 1.x). El usuario pidió específicamente la primera versión. La v2.x tiene API ligeramente distinta, especialmente en módulos y formatos custom.

---

## 3. Anatomía de `Editor.jsx` línea por línea

Vamos a diseccionar el archivo completo. Es el único lugar donde "tocamos" Quill directamente.

```jsx
// Línea 1
import { useEffect, useRef } from 'react'
// Línea 2
import Quill from 'quill'
// Línea 3
import './editor.css'
```

**Línea 2** es la única importación de Quill en todo el proyecto. Todo lo que hacemos depende de ese constructor.

**Línea 3** trae nuestros overrides de CSS (la "hoja A4"). El CSS oficial de Quill ya está cargado vía CDN en `index.html`.

```jsx
// Líneas 5-16: configuración del toolbar
const TOOLBAR = [
  [{ font: [] }, { size: ['small', false, 'large', 'huge'] }],
  ['bold', 'italic', 'underline', 'strike'],
  // ...
]
```

Esta constante es la **configuración declarativa del toolbar**. La explicaremos en detalle en la sección 4. Por ahora basta con saber que es un array de arrays, donde cada sub-array es un grupo visual de botones separado por una barra vertical.

```jsx
// Línea 18
export default function Editor({ onWordCount, onSelectionChange }) {
  // Línea 19-20
  const containerRef = useRef(null)
  const quillRef     = useRef(null)
```

Dos refs:

| Ref | Apunta a | Por qué es ref y no state |
|---|---|---|
| `containerRef` | El `<div>` donde Quill va a inyectar su DOM | Necesitamos el elemento DOM real, no un valor reactivo |
| `quillRef` | La instancia de Quill | Es un objeto mutable y no se renderiza, no necesita reactividad |

```jsx
// Línea 22
useEffect(() => {
  // Línea 23: guarda contra doble inicialización
  if (quillRef.current) return
```

**¡Ojo!** Esta línea 23 es crítica. En React 18 con `<StrictMode>` (ver `main.jsx` línea 6), `useEffect` se ejecuta **dos veces** en desarrollo. Si no tuviéramos esta guarda, Quill se inicializaría dos veces sobre el mismo `<div>`, lo que causa:

- DOM duplicado dentro del contenedor
- Dos toolbars renderizados
- Eventos disparados dos veces

```jsx
// Línea 25-32
const quill = new Quill(containerRef.current, {
  theme: 'snow',
  placeholder: 'Empieza a escribir…',
  modules: {
    toolbar: TOOLBAR,
    history: { delay: 1000, maxStack: 500, userOnly: true },
  },
})
```

**Esta es _la_ línea del Quickstart**, adaptada. El Quickstart muestra:

```js
const quill = new Quill('#editor', { theme: 'snow' });
```

Diferencias con nosotros:

| Quickstart | Nuestro código |
|---|---|
| Selector CSS string `'#editor'` | Elemento DOM directo (`containerRef.current`) |
| Solo `theme: 'snow'` | Theme + placeholder + 2 módulos configurados |

Quill acepta ambos: un selector CSS o un nodo DOM. En React nunca usamos selectores porque es frágil (puede haber colisiones de IDs si renderizamos múltiples editores).

**`theme: 'snow'`** activa el CSS del tema "snow" (toolbar fijo arriba). El otro tema oficial es `'bubble'`.

**`placeholder`** es el texto gris que aparece cuando el editor está vacío. Quill lo renderiza vía CSS (`.ql-editor.ql-blank::before { content: attr(data-placeholder) }`), por eso podemos restilarlo en `editor.css` líneas 35-39.

**`modules.toolbar`** acepta:
1. Un array de configuración (lo que usamos)
2. Un selector CSS apuntando a un toolbar HTML que vos diseñás
3. Un objeto con opciones avanzadas (handlers custom, container, etc.)

**`modules.history`** controla el undo/redo:
- `delay: 1000` → cambios dentro de 1 segundo se agrupan en una sola entrada del historial. Sin esto, cada tecleo sería un undo individual (insoportable).
- `maxStack: 500` → guarda hasta 500 estados.
- `userOnly: true` → solo registra cambios hechos por el usuario, no los hechos programáticamente con `quill.insertText()`. Útil cuando hacés pegado automático o transformaciones que no querés que se puedan deshacer.

```jsx
// Línea 34-38
quill.on('text-change', () => {
  const text  = quill.getText().trim()
  const words = text.length === 0 ? 0 : text.split(/\s+/).length
  onWordCount(words)
})
```

**`text-change`** es uno de los 3 eventos principales de Quill. Se dispara cada vez que el contenido cambia (escribir, borrar, pegar, formatear). El handler real recibe `(delta, oldDelta, source)`, pero no los necesitamos.

**`quill.getText()`** devuelve el contenido como string plano (sin formato). Quill internamente maneja Delta, pero `getText()` te abstrae de eso para casos simples como contar palabras.

```jsx
// Línea 40-43
quill.on('selection-change', (range) => {
  const selected = range?.length > 0
    ? quill.getText(range.index, range.length).trim()
    : ''
  onSelectionChange(selected)
})
```

**`selection-change`** se dispara cuando el cursor o la selección cambian, incluyendo cuando el editor pierde foco (en ese caso `range === null`).

**El objeto `range`** tiene la forma `{ index: number, length: number }`:
- `index` = posición del cursor (en caracteres, contando desde 0)
- `length` = cuántos caracteres están seleccionados (0 si solo hay cursor sin selección)

Si `range?.length > 0` significa que hay texto seleccionado. Llamamos a `quill.getText(index, length)` para obtener exactamente esa porción.

Este evento es **el puente** entre Quill y nuestro componente Chat. Cada vez que el usuario marca texto, el chat lateral lo recibe vía la prop `selectedText`.

```jsx
// Línea 45
quillRef.current = quill
```

Guardamos la instancia para que la guarda de la línea 23 funcione en re-renders.

```jsx
// Línea 48-54: el JSX que renderizamos
return (
  <div className="editor-area">
    <div className="page">
      <div ref={containerRef} />
    </div>
  </div>
)
```

Este `<div ref={containerRef} />` es **el único elemento que React controla**. Una vez que Quill se inicializa, **inyecta su propio DOM dentro** de este div: el toolbar, el container, el editor, los tooltips. React **no debe tocar nada** dentro de este div, porque destruiría la sincronización con Quill.

Por eso el `<div>` no tiene `children` y nunca lo re-renderizamos manualmente.

**Las dos divs envolventes (`.editor-area` y `.page`)** son puramente cosméticas: dan el look de hoja A4 sobre fondo gris.

---

## 4. La configuración del toolbar (la parte más rica)

Esto es lo que el Quickstart **no** explica en profundidad pero tiene la mayor cantidad de opciones. Está en la página separada de [Toolbar Module](https://v1.quilljs.com/docs/modules/toolbar/).

```js
const TOOLBAR = [
  [{ font: [] },         { size: ['small', false, 'large', 'huge'] }],   // Grupo 1
  ['bold', 'italic', 'underline', 'strike'],                              // Grupo 2
  [{ color: [] },        { background: [] }],                             // Grupo 3
  [{ script: 'sub' },    { script: 'super' }],                            // Grupo 4
  [{ header: [1, 2, 3, 4, 5, 6, false] }],                                // Grupo 5
  [{ list: 'ordered' }, { list: 'bullet' }, { indent: '-1' }, { indent: '+1' }], // Grupo 6
  [{ align: [] }],                                                         // Grupo 7
  ['blockquote', 'code-block'],                                            // Grupo 8
  ['link', 'image'],                                                       // Grupo 9
  ['clean'],                                                               // Grupo 10
]
```

### Reglas del lenguaje de configuración

**Reglas:**
1. El array externo es el toolbar.
2. Cada array interno es un grupo visual (con separador entre grupos).
3. Un **string** = un botón simple (`'bold'`, `'italic'`).
4. Un **objeto `{ format: valor }`** = un botón con opciones:
   - `valor` es un array → genera un dropdown
   - `valor` es un valor concreto → genera un botón con ese valor preestablecido
   - `valor === []` → genera un dropdown con los valores por defecto del navegador

### Análisis grupo por grupo

**Grupo 1 — Fuente y tamaño**
```js
[{ font: [] }, { size: ['small', false, 'large', 'huge'] }]
```
- `{ font: [] }` → dropdown de fuentes. **Ojo:** las fuentes disponibles las define Quill por defecto (`Sans Serif`, `Serif`, `Monospace`). Para agregar más necesitás registrarlas con `Quill.register()` y agregar CSS. No lo hicimos.
- `{ size: [...] }` → dropdown con 4 tamaños. El `false` significa "tamaño normal por defecto" (ese es el valor seleccionado al inicio).

**Grupo 2 — Estilos inline**
```js
['bold', 'italic', 'underline', 'strike']
```
Los más comunes. Cada uno aplica `<strong>`, `<em>`, `<u>`, `<s>` respectivamente (en realidad Quill usa clases propias internamente, pero al exportar HTML produce eso).

**Grupo 3 — Color de texto y fondo**
```js
[{ color: [] }, { background: [] }]
```
Genera dos pickers de color. El array vacío `[]` usa la paleta por defecto de Quill. Podríamos pasar `['#FF0000', '#00FF00', ...]` para definir colores propios.

**Grupo 4 — Subíndice y superíndice**
```js
[{ script: 'sub' }, { script: 'super' }]
```
Botones individuales (no dropdown). Útiles para fórmulas químicas (H₂O) o referencias (X²).

**Grupo 5 — Headers**
```js
[{ header: [1, 2, 3, 4, 5, 6, false] }]
```
Dropdown con H1-H6 + "Normal" (`false`). En Google Docs es lo mismo.

**Grupo 6 — Listas e indentación**
```js
[{ list: 'ordered' }, { list: 'bullet' }, { indent: '-1' }, { indent: '+1' }]
```
- `{ list: 'ordered' }` y `{ list: 'bullet' }` son **dos botones separados** (no dropdown).
- `{ indent: '-1' }` y `{ indent: '+1' }` son botones de indentar/desindentar.

**Grupo 7 — Alineación**
```js
[{ align: [] }]
```
Dropdown con: izquierda (default), centro, derecha, justificado.

**Grupo 8 — Bloques especiales**
```js
['blockquote', 'code-block']
```
Cita y bloque de código.

**Grupo 9 — Inserción de link e imagen**
```js
['link', 'image']
```
- `link` abre un tooltip pidiendo URL.
- `image` abre un selector de archivo. **Por defecto codifica la imagen como base64** dentro del Delta. Esto es problemático para imágenes grandes (infla el documento). En producción habría que registrar un handler custom (ver sección 9).

**Grupo 10 — Limpiar formato**
```js
['clean']
```
Quita todos los formatos del texto seleccionado. Útil para pegar texto de Word.

---

## 5. Los eventos: `text-change` y `selection-change`

Quill expone 3 eventos principales (documentados en [API › Events](https://v1.quilljs.com/docs/api/#events)):

| Evento | Cuándo se dispara | Argumentos del handler |
|---|---|---|
| `text-change` | El contenido cambia | `(delta, oldDelta, source)` |
| `selection-change` | La selección o cursor cambia, o el editor pierde/gana foco | `(range, oldRange, source)` |
| `editor-change` | Cualquiera de los anteriores | `(eventName, ...args)` |

### El argumento `source`

Tanto `text-change` como `selection-change` reciben un tercer parámetro `source` que puede ser:
- `'user'` → el cambio vino del usuario tecleando, pegando, etc.
- `'api'` → el cambio vino de tu código (`quill.insertText()`, `quill.formatText()`, etc.)
- `'silent'` → cambio interno sin disparar eventos posteriores.

**Por qué importa:** En `Chat.jsx` cuando "aplicamos una acción de IA" al texto, idealmente lo haríamos llamando a `quill.deleteText()` y `quill.insertText()` con `source: 'api'` para que esos cambios no se confundan con escritura del usuario. **No lo implementamos** porque las respuestas de IA son simuladas y solo se muestran en el chat, no se aplican al editor todavía. Sería el siguiente paso.

### El objeto `delta`

El primer argumento de `text-change` es un Delta que representa el **cambio**, no el documento entero. Por ejemplo, si escribís la letra "h" al inicio de un documento vacío, el delta es:

```json
{ "ops": [{ "insert": "h" }] }
```

Si formateás un texto existente como negrita, el delta es:

```json
{ "ops": [{ "retain": 5 }, { "retain": 3, "attributes": { "bold": true } }] }
```

Esto es **OT (Operational Transform)** y es lo que hace que Quill sea apto para colaboración en tiempo real (Google Docs usa la misma idea). No lo aprovechamos en este proyecto pero está ahí gratis.

---

## 6. La API de selección y rangos

Documentada en [API › Selection](https://v1.quilljs.com/docs/api/#selection).

### Métodos relevantes

| Método | Qué hace |
|---|---|
| `quill.getSelection()` | Devuelve `{index, length}` o `null` si no hay foco |
| `quill.getSelection(true)` | Igual, pero **fuerza el foco** primero |
| `quill.setSelection(index, length)` | Selecciona texto programáticamente |
| `quill.getText(index, length)` | Devuelve el texto plano de un rango |

### Lo que usamos

En `Editor.jsx` línea 41:
```js
quill.getText(range.index, range.length)
```

Esto es lo que pasa cuando seleccionás texto en el editor:
1. El usuario hace click + drag.
2. El navegador genera un cambio en `Selection` (API nativa).
3. Quill detecta ese cambio y dispara `selection-change` con un `range` calculado en su sistema de índices propio (no índices del DOM).
4. Nosotros pedimos el texto de ese rango y lo enviamos a React via `onSelectionChange`.

**Sutileza importante:** El `index` de Quill cuenta caracteres lógicos, no nodos DOM ni offsets de `Range` del navegador. Si tu documento tiene una imagen embed, la imagen cuenta como **1 carácter** en el sistema de Quill. Esto es muy distinto a manipular `window.getSelection()` directamente.

---

## 7. Las clases CSS de Quill que sobrescribimos

El CSS de Quill (`quill.snow.css`) define decenas de clases. En `editor.css` (líneas 1-44) sobrescribimos solo 4:

### `.ql-toolbar.ql-snow` (líneas 2-12)

```css
.ql-toolbar.ql-snow {
  position: fixed;
  top: 112px;
  left: 0;
  right: 340px;
  z-index: 99;
  background: #fff;
  border: none;
  border-bottom: 1px solid #e0e0e0;
  padding: 6px 24px;
}
```

**Por defecto** Quill renderiza el toolbar arriba del container, en flujo normal del documento, con un borde fino. Lo cambiamos a `position: fixed` para que se quede pegado abajo del header (replicando Google Docs). El `right: 340px` es para dejar espacio al panel del Chat.

**Problema que tuvimos:** los pixeles `top: 112px` no son arbitrarios. Son la altura exacta del header (56 + 32 + 22 + 2 ≈ 112). Si el header cambia de tamaño, hay que recalcular. Más robusto sería usar CSS variables o medir con JS.

### `.ql-container.ql-snow` (líneas 22-26)

```css
.ql-container.ql-snow {
  border: none;
  font-size: 11pt;
  font-family: Arial, sans-serif;
}
```

Quill por defecto pone un borde alrededor del container. Lo quitamos porque ya tenemos el `box-shadow` de la "página A4". También cambiamos la fuente a algo similar a Google Docs.

### `.ql-editor` (líneas 28-32)

```css
.ql-editor {
  padding: 72px 96px;
  min-height: 1056px;
  line-height: 1.5;
}
```

`.ql-editor` es el `contenteditable` real (donde escribís). Le damos:
- **`padding: 72px 96px`** → simula los márgenes de un documento Word/Docs (≈ 1 pulgada).
- **`min-height: 1056px`** → altura mínima de hoja Letter (8.5 × 11 pulgadas a 96 dpi = 816 × 1056 px).

### `.ql-editor.ql-blank::before` (líneas 34-38)

```css
.ql-editor.ql-blank::before {
  left: 96px;
  color: #bbb;
  font-style: normal;
}
```

Quill renderiza el placeholder vía pseudo-elemento `::before`. Por defecto está en cursiva y a la izquierda del padding. Lo movemos para que respete nuestro padding lateral.

---

## 8. Complejidad real: los 5 problemas que enfrentamos

### Problema 1 — React StrictMode duplica la inicialización

**Síntoma:** Al iniciar la app aparecía un toolbar duplicado y los eventos se disparaban dos veces.

**Causa:** En React 18, `<StrictMode>` ejecuta `useEffect` dos veces en desarrollo intencionalmente para ayudarte a encontrar bugs. La primera ejecución crea Quill, la segunda lo crea otra vez en el mismo div.

**Solución:** `Editor.jsx` línea 23:
```js
if (quillRef.current) return
```

Es la estrategia recomendada por la comunidad de Quill+React. Otras soluciones más limpias serían usar `react-quill` (un wrapper oficial) o desinicializar Quill en el cleanup de `useEffect`, pero Quill 1.x no tiene un método `destroy()` real.

### Problema 2 — La toolbar quedaba debajo del header

**Síntoma:** Como tenemos toolbar `position: fixed`, había que coordinarlo con el header (también fixed).

**Causa inicial:** Pusimos `top: 96px` y `z-index: 90`, pero el header medía 111px y tenía `z-index: 100`. El toolbar quedaba **detrás** del header.

**Solución:** Recalcular `top: 112px` y subir `z-index: 99`. Documentado en el commit anterior.

**Lección:** Cuando combinás múltiples elementos `position: fixed` necesitás un sistema de z-index claro y mediciones precisas. En proyectos serios usaríamos CSS variables (`--header-height`) o medición dinámica con `getBoundingClientRect`.

### Problema 3 — Coexistencia con el Chat panel

**Síntoma:** El toolbar de Quill se metía debajo del panel del Chat (340px de ancho).

**Solución:** En `editor.css` línea 6:
```css
.ql-toolbar.ql-snow { right: 340px; }
```

Es decir: el toolbar fixed va de `left: 0` a `right: 340px`, dejando libre el espacio del chat.

### Problema 4 — El placeholder mostraba en cursiva

**Síntoma:** El texto `Empieza a escribir…` aparecía en cursiva por defecto.

**Causa:** Quill define `font-style: italic` en `.ql-editor.ql-blank::before` en su CSS oficial.

**Solución:** Sobrescribir con `font-style: normal` en `editor.css` línea 37.

### Problema 5 — Counting words con caracteres invisibles

**Síntoma:** Al estar el editor "vacío", `quill.getText()` devuelve `'\n'` (un newline), no `''`. Si hacés `text.split(/\s+/)` sobre `'\n'.trim()` que es `''`, obtenés `['']` que tiene length 1, no 0.

**Solución:** En `Editor.jsx` línea 36:
```js
const words = text.length === 0 ? 0 : text.split(/\s+/).length
```

Comprobamos primero si está vacío. Una sutileza pequeña pero real: este tipo de detalles aparecen en cualquier integración con Quill.

---

## 9. Qué más se puede hacer con Quill

Lo que NO usamos pero está disponible. Si querés profundizar en la librería estos son los siguientes pasos.

### 9.1 — Insertar contenido programáticamente

```js
quill.insertText(0, '¡Hola!', { bold: true, color: 'red' })
quill.insertEmbed(10, 'image', 'https://example.com/foo.png')
quill.deleteText(5, 3)  // borra 3 caracteres desde el índice 5
```

**Caso de uso real para nuestro proyecto:** El Chat con IA podría aplicar las respuestas directamente al editor. Cuando la IA "mejora" un párrafo, en vez de mostrar la sugerencia en el chat, podríamos hacer:

```js
quill.deleteText(range.index, range.length)
quill.insertText(range.index, mejoraDeIA)
```

### 9.2 — Formatear texto

```js
quill.formatText(0, 5, 'bold', true)
quill.formatLine(0, 1, 'header', 2)  // convierte la línea en H2
quill.format('italic', true)  // aplica al cursor actual
```

### 9.3 — Custom blots (formatos personalizados)

Quill internamente representa el contenido como árbol de **Blots** (de la librería Parchment, que viene con Quill). Podés crear tu propio Blot para tipos de contenido personalizados.

**Ejemplo: un blot de "mención"** (`@usuario`):

```js
import Quill from 'quill'
const Embed = Quill.import('blots/embed')

class MentionBlot extends Embed {
  static blotName = 'mention'
  static tagName  = 'span'
  static className = 'ql-mention'

  static create(value) {
    const node = super.create()
    node.dataset.id = value.id
    node.textContent = `@${value.username}`
    return node
  }
}

Quill.register(MentionBlot)

// Usarlo:
quill.insertEmbed(10, 'mention', { id: 42, username: 'joel' })
```

### 9.4 — Custom modules

Los módulos son piezas de funcionalidad reutilizable. `toolbar` y `history` son módulos. Podés crear los tuyos:

```js
class WordCounter {
  constructor(quill, options) {
    this.quill = quill
    this.options = options
    quill.on('text-change', this.update.bind(this))
  }

  update() {
    const words = this.quill.getText().trim().split(/\s+/).length
    document.getElementById('count').textContent = `${words} palabras`
  }
}

Quill.register('modules/wordcount', WordCounter)

new Quill('#editor', {
  modules: { wordcount: { unit: 'word' } }
})
```

En nuestro proyecto el word counter está implementado en React (vía `text-change`), pero también podría ser un módulo de Quill.

### 9.5 — Image upload custom

El handler default de imágenes mete la imagen como base64 en el Delta. Para subirlas a tu servidor:

```js
const toolbar = quill.getModule('toolbar')
toolbar.addHandler('image', () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = async () => {
    const file = input.files[0]
    const url = await uploadToServer(file)  // tu API
    const range = quill.getSelection(true)
    quill.insertEmbed(range.index, 'image', url, 'user')
  }
  input.click()
})
```

### 9.6 — Keyboard bindings custom

```js
new Quill('#editor', {
  modules: {
    keyboard: {
      bindings: {
        'tab': {
          key: 9,
          handler: function(range, context) {
            this.quill.insertText(range.index, '    ')  // 4 espacios
            return false
          }
        }
      }
    }
  }
})
```

Por defecto, Tab en Quill aumenta la indentación de la lista. Podés sobreescribirlo.

### 9.7 — Modo solo lectura

```js
quill.enable(false)        // deshabilita
quill.disable()            // alias
quill.enable(true)         // re-habilita
```

Útil para mostrar el documento sin permitir edición.

### 9.8 — Convertir entre Delta y HTML

```js
const html  = quill.root.innerHTML       // exportar a HTML
const delta = quill.getContents()         // exportar a Delta
quill.setContents(delta)                  // importar desde Delta
quill.clipboard.dangerouslyPasteHTML(html) // importar desde HTML
```

**Cuidado:** `dangerouslyPasteHTML` es exactamente eso, peligroso. No le pases HTML de fuentes no confiables sin sanitizar.

### 9.9 — Múltiples editores compartiendo toolbar

Podés tener un solo toolbar en HTML y conectarlo a varios editores:

```html
<div id="shared-toolbar">…</div>
<div id="editor-1"></div>
<div id="editor-2"></div>
```

```js
const editor1 = new Quill('#editor-1', { modules: { toolbar: '#shared-toolbar' } })
const editor2 = new Quill('#editor-2', { modules: { toolbar: '#shared-toolbar' } })
```

El toolbar afecta al editor que tenga el foco actual.

### 9.10 — Colaboración en tiempo real

Quill no incluye sincronización pero su formato Delta está hecho para esto. Las opciones populares son:
- **ShareDB** + WebSockets: el patrón clásico, OT puro
- **Yjs** + `y-quill` binding: usa CRDTs en lugar de OT, más moderno
- **Hocuspocus**: servidor pre-armado de Yjs

El plumbing es: capturar `text-change` con `source === 'user'`, mandar el delta al servidor, broadcastearlo a otros clientes, aplicarlo con `quill.updateContents(delta, 'silent')`.

---

## 10. Recursos oficiales

| Recurso | URL | Para qué |
|---|---|---|
| Quickstart | https://v1.quilljs.com/docs/quickstart/ | Iniciar |
| Configuration | https://v1.quilljs.com/docs/configuration/ | Opciones globales |
| Toolbar Module | https://v1.quilljs.com/docs/modules/toolbar/ | Configuración de toolbar |
| Formats | https://v1.quilljs.com/docs/formats/ | Lista completa de formatos disponibles |
| API | https://v1.quilljs.com/docs/api/ | Métodos de la instancia |
| Delta | https://quilljs.com/docs/delta/ | El formato Delta explicado |
| Parchment | https://github.com/quilljs/parchment | Sistema de Blots |
| Playground | https://v1.quilljs.com/playground/ | Probar configuraciones online |

---

## Resumen rápido

| Lo que el Quickstart te enseña | Lo que aprendimos haciendo este proyecto |
|---|---|
| Cómo poner un editor con `theme: 'snow'` | Cómo integrarlo en React 18 con StrictMode |
| El CSS por CDN | Qué clases sobrescribir y por qué |
| Que hay módulos | Cómo configurar `toolbar` con 10 grupos y `history` |
| Que hay eventos | Cómo conectar `text-change` y `selection-change` a estado React |
| Que hay un objeto `range` | Que sus índices son lógicos, no del DOM |

**El Quickstart es ~10 líneas. La realidad de integrarlo con un layout custom y un framework como React tiene como mínimo los 5 problemas que documentamos arriba.** Quill es robusto pero su superficie real es enorme: módulos, formatos, blots, deltas, selección, clipboard, keyboard, themes... cada uno con su propia subdocumentación.

Para este proyecto usamos solo la punta del iceberg, pero es suficiente para tener un editor funcional tipo Google Docs.
