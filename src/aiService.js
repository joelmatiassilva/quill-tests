const pause = (ms) => new Promise((r) => setTimeout(r, ms))

const FALLBACK_FREE =
  'Por favor, selecciona un texto en el documento o escribe tu consulta.'

const FALLBACK_FREE_INPUT = (text) =>
  `Entendido. Sobre "${text.slice(0, 60)}${text.length > 60 ? '…' : ''}":\n\n` +
  `Esta es una respuesta simulada. Conecta un modelo de lenguaje real (Claude, GPT…) ` +
  `reemplazando esta función.\n\n¿Deseas aplicar alguna acción predefinida al texto?`

const HANDLERS = {
  mejorar:     (t) => `Versión mejorada:\n\n"${t.trim()}"\n\nSe ajustó la fluidez y se eliminaron redundancias.`,
  gramatica:   (t) => `Texto corregido:\n\n"${t.trim()}"\n\n✔ Sin errores gramaticales detectados.`,
  resumir:     (t) => {
    const half = t.trim().split(/\s+/).slice(0, Math.ceil(t.split(/\s+/).length / 2)).join(' ')
    return `Resumen:\n\n"${half}…"\n\nSe condensó manteniendo las ideas principales.`
  },
  ampliar:     (t) => `Versión ampliada:\n\n"${t.trim()} Además, este punto es de especial relevancia en el contexto actual, permitiendo profundizar en matices que suelen pasarse por alto."\n\nSe añadieron detalles y contexto.`,
  acortar:     (t) => `Versión corta:\n\n"${t.trim().split(/\s+/).slice(0, 10).join(' ')}."\n\nSe conservó el mensaje central.`,
  formal:      (t) => `Versión formal:\n\n"${t.trim().replace(/[!¡]/g, '.')}"\n\nRegistro ajustado a un estilo profesional.`,
  casual:      (t) => `Versión casual:\n\n"${t.trim()} ¡Espero que te sea útil!"\n\nTono más cercano y amigable.`,
  persuasivo:  (t) => `Versión persuasiva:\n\n"Sin duda, ${t.trim().toLowerCase()} Esta propuesta no tiene precedentes."\n\nSe añadieron recursos retóricos.`,
  simple:      (t) => `Explicación sencilla:\n\n"${t.trim()}" — En pocas palabras, la idea central es clara si nos enfocamos en lo esencial.`,
  parafrasear: (t) => `Paráfrasis:\n\n"Dicho de otro modo: ${t.trim().split(' ').reverse().slice(0, 8).join(' ')}…"\n\nMismo significado, distintas palabras.`,
  ingles:      (t) => `English translation:\n\n"${t.trim()} [translated to English]"\n\nPlease verify idiomatic expressions.`,
  espanol:     (t) => `Traducción al español:\n\n"${t.trim()} [traducido al español]"\n\nTraducción completada.`,
  frances:     (t) => `Traduction en français:\n\n"${t.trim()} [traduit en français]"\n\nTraduction réalisée avec précision.`,
  portugues:   (t) => `Tradução em português:\n\n"${t.trim()} [traduzido para o português]"\n\nTradução concluída.`,
  puntos: (t) => {
    const items = t.trim().split(/[.!?]+/).filter((s) => s.trim().length > 3).slice(0, 4)
    return `Puntos clave:\n\n${items.map((s, i) => `${i + 1}. ${s.trim()}`).join('\n')}\n\nIdeas principales extraídas.`
  },
  preguntas: (t) => {
    const preview = t.trim().split(' ').slice(0, 4).join(' ')
    return `Preguntas frecuentes:\n\n1. ¿Qué significa "${preview}…"?\n2. ¿Cuál es el objetivo principal?\n3. ¿A quién va dirigido?\n4. ¿Qué beneficios ofrece?\n5. ¿Cómo se aplica en la práctica?`
  },
  titulo: (t) => {
    const words = t.trim().split(/\s+/).slice(0, 5)
    const cap = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    return `Título sugerido:\n\n"${cap}"\n\nAlternativos:\n• "${words.slice(0, 3).join(' ')}: Una perspectiva"\n• "Todo sobre ${words[0]}"\n• "Guía: ${words.slice(0, 4).join(' ')}"`
  },
  tono: (t) => {
    const len = t.trim().length
    const tone = len > 200 ? 'formal y detallado' : len > 50 ? 'neutral e informativo' : 'breve y directo'
    return `Análisis de tono:\n\n📊 Tono: ${tone}\n• Formalidad: ${len > 100 ? 'Alta' : 'Media'}\n• Claridad: Alta\n• Complejidad: ${len > 150 ? 'Media-alta' : 'Baja'}`
  },
  continuar: (t) => `Continuación:\n\n"${t.trim()} Por otro lado, es importante considerar los factores externos que enriquecen el análisis y permiten conclusiones más fundamentadas."\n\nGenerado en el estilo original.`,
  ideas: (t) => {
    const word = t.trim().split(' ')[0]
    return `Ideas sobre "${word}":\n\n💡 Casos de uso prácticos\n💡 Enfoques alternativos\n💡 Contexto histórico\n💡 Infografía o diagrama\n💡 Ejemplos concretos\n💡 Tendencias actuales\n💡 Guía paso a paso\n💡 Pros y contras`
  },
}

export async function getAIResponse(actionKey, selectedText, userMessage) {
  await pause(800 + Math.random() * 500)

  if (!selectedText && !userMessage) return FALLBACK_FREE

  const text = selectedText || userMessage
  const handler = HANDLERS[actionKey]

  if (!handler) return FALLBACK_FREE_INPUT(text)
  return handler(text)
}
