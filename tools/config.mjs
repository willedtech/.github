// Contenido editable de la portada de la organización. Cambia aquí los textos y vuelve a
// generar las imágenes. Los textos solo pueden usar letras latinas, tildes, ñ y signos comunes:
// van convertidos a trazos.

// Cuenta que muestra el perfil y dónde quedan las imágenes y el README que se actualiza.
export const PERFIL = {
  tipo: 'org', // 'persona' u 'org'
  cuenta: 'willedtech',
  salida: 'profile/assets',
  readme: 'profile/README.md',
  prompt: 'comunidad@willedtech: ~',
};

export const BANNER = {
  logo: 'logo/willedtech-horizontal-lema.svg', logoAlto: 92, alto: 420,
  titulo: ['Tecnología educativa que se', 'construye en vivo'], tam: 58,
  subtitulo: 'Plataformas, recursos y talleres abiertos para docentes y estudiantes', tamSub: 24,
  chips: [],
  y: { titulo: 262, sub: 380, chips: 0 },
};

// Tarjeta de terminal: cada entrada es un comando y sus líneas de salida.
export const TERMINAL = [
  ['cat mision.md', ['Convertimos clases en vivo en conocimiento reutilizable.']],
  ['./aprende.sh', [
    '1. Asiste a la sesión en vivo en Twitch',
    '2. Resuelve el reto de la sesión en workshops',
    '3. Si encontraste un error interesante, cuéntalo en la knowledge base',
    '4. Si tu solución se vuelve receta, proponla en snippets',
  ]],
  ['ls comunidad/', ['knowledge-base/  workshops/  snippets/']],
];

// La organización no muestra herramientas por área.
export const STACK = [];

// Proyectos destacados. `marca` usa el monograma oficial del producto; `icono`, un icono Core.
export const DESTACADOS = [
  { repo: 'willedtech/workshops', titulo: 'Workshops', icono: 'chalkboard',
    texto: 'Una carpeta por sesión en vivo, con su reto y su solución.' },
  { repo: 'willedtech/snippets', titulo: 'Snippets', icono: 'code',
    texto: 'Ejemplos mínimos reproducibles, organizados por tema y lenguaje.' },
  { repo: 'herrerawilliamh/willedtech-forge', titulo: 'WillEdTech Forge', marca: 'forge',
    texto: 'Taller local de recursos para el docente. Empaqueta lo que creas y lo entrega a un curso de Author.' },
  { repo: 'herrerawilliamh/moodle-theme_willedtech', titulo: 'WillEdTech Campus para Moodle', marca: 'campus',
    texto: 'Tema hijo de Boost para Moodle 5.x que aplica la marca WillEdTech al aula virtual.' },
];
