export const CATEGORIES = [
  'Todos',
  'Blog',
  'Redes Sociales',
  'Email',
  'SEO',
  'Producto',
  'Legal',
  'Soporte',
]

export const TONES = ['Profesional', 'Casual', 'Formal', 'Creativo', 'Persuasivo', 'Informativo']

export const OUTPUT_FORMATS = ['Markdown', 'HTML', 'Texto plano', 'JSON']

export const INITIAL_PROMPTS = [
  {
    id: 1,
    name: 'Artículo de Blog SEO',
    category: 'Blog',
    description: 'Genera un artículo optimizado para SEO con estructura clara.',
    tone: 'Profesional',
    outputFormat: 'Markdown',
    tags: ['seo', 'blog', 'contenido'],
    template: `Escribe un artículo de blog sobre {{tema}} dirigido a {{audiencia}}.

El artículo debe:
- Tener un título atractivo con la keyword "{{keyword_principal}}"
- Incluir una introducción que enganche al lector
- Desarrollar {{num_secciones}} secciones con subtítulos H2
- Usar un tono {{tono}}
- Terminar con un CTA hacia {{cta_destino}}

Longitud aproximada: {{longitud_palabras}} palabras.`,
  },
  {
    id: 2,
    name: 'Post para LinkedIn',
    category: 'Redes Sociales',
    description: 'Crea un post de alto engagement para LinkedIn.',
    tone: 'Profesional',
    outputFormat: 'Texto plano',
    tags: ['linkedin', 'social', 'b2b'],
    template: `Crea un post de LinkedIn sobre {{tema}} para {{perfil_autor}}.

Contexto: {{contexto}}

El post debe:
- Comenzar con un gancho potente en la primera línea
- Contar una historia o insight de {{duracion_lectura}} minutos de lectura
- Incluir {{num_puntos}} puntos clave
- Terminar con una pregunta para generar comentarios
- Usar máximo 3 hashtags relevantes: {{hashtags}}`,
  },
  {
    id: 3,
    name: 'Email de Bienvenida',
    category: 'Email',
    description: 'Email de onboarding para nuevos usuarios o suscriptores.',
    tone: 'Casual',
    outputFormat: 'HTML',
    tags: ['email', 'onboarding', 'conversión'],
    template: `Escribe un email de bienvenida para {{nombre_usuario}} que acaba de registrarse en {{nombre_producto}}.

Información del producto: {{descripcion_producto}}
Beneficio principal: {{beneficio_principal}}

El email debe:
- Tener subject line: {{subject_line}}
- Saludar personalmente usando {{nombre_usuario}}
- Explicar los 3 primeros pasos para comenzar
- Incluir un CTA principal: {{cta_texto}} → {{cta_url}}
- Firma de {{nombre_remitente}}, {{cargo}}`,
  },
  {
    id: 4,
    name: 'Meta Description SEO',
    category: 'SEO',
    description: 'Genera meta descriptions optimizadas para CTR.',
    tone: 'Persuasivo',
    outputFormat: 'Texto plano',
    tags: ['seo', 'meta', 'snippets'],
    template: `Crea 3 variantes de meta description para la página de {{tipo_pagina}} sobre {{tema}}.

URL: {{url}}
Keyword principal: {{keyword}}
Propuesta de valor: {{propuesta_valor}}

Cada variante debe:
- Tener entre 150-160 caracteres
- Incluir la keyword "{{keyword}}" de forma natural
- Tener un verbo de acción
- Generar urgencia o curiosidad`,
  },
  {
    id: 5,
    name: 'Descripción de Producto',
    category: 'Producto',
    description: 'Descripción persuasiva para fichas de producto en ecommerce.',
    tone: 'Persuasivo',
    outputFormat: 'HTML',
    tags: ['ecommerce', 'producto', 'conversión'],
    template: `Escribe una descripción de producto para {{nombre_producto}} de la marca {{marca}}.

Características principales:
{{caracteristicas}}

Público objetivo: {{audiencia}}
Precio: {{precio}}
Diferenciador clave: {{diferenciador}}

La descripción debe:
- Comenzar con el beneficio principal, no con características
- Usar bullet points para especificaciones técnicas
- Incluir palabras sensoriales y emocionales
- Terminar con urgencia o escasez: {{elemento_urgencia}}`,
  },
]
