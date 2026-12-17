// =====================================================================
// PREGUNTAS DE YAKU · ANDALGALÁ (borrador)
// Mismo formato que preguntas.js de la raíz. Lugares: 'cuenca', 'proyecto', 'glaciares', 'ciudad'.
// «¿Qué cambió en el cerro?» se suma cuando estén revisados los cambios 2023–2026.
// =====================================================================

const PREGUNTAS = [
  {
    id: 'rios',
    corto: 'Ríos',
    titulo: '¿Qué ríos nacen acá y adónde van?',
    frase: 'Las dos cuencas y el camino del agua',
    icono: 'agua',
    opciones: [
      {
        nombre: 'Las dos cuencas',
        texto: 'La zona de Agua Rica está sobre la divisoria de dos cuencas. Violeta: el agua baja hacia Andalgalá y el Salar de Pipanaco. Naranja: hacia Campo del Arenal y el río Santa María. Tocá «?» en «Sobre Yaku» para saber de dónde salen las líneas.',
        capas: ['cuencas', 'rios'],
        lugar: 'cuenca'
      },
      {
        nombre: 'Cerca del cerro',
        texto: 'Los cauces que nacen en el cerro, con los glaciares. Los ríos son provisorios: están calculados con el relieve y no son la capa oficial.',
        capas: ['cuencas', 'rios', 'glaciares_ing2'],
        lugar: 'proyecto',
        zoom: 10
      }
    ]
  },
  {
    id: 'glaciares',
    corto: 'Glaciares',
    titulo: '¿Dónde están los glaciares?',
    frase: 'Inventario Nacional de Glaciares',
    icono: 'hielo',
    opciones: [
      {
        nombre: 'Inventario actualizado',
        texto: 'Los glaciares de escombros del Aconquija según la actualización del inventario (imágenes de 2020). Tocá uno para ver su ficha.',
        capas: ['glaciares_ing2', 'cuencas', 'rios'],
        lugar: 'glaciares',
        zoom: 12
      },
      {
        nombre: 'Primer inventario',
        texto: 'Los mismos glaciares en el primer inventario (imágenes de 2010). La diferencia entre los dos no es una medida de cuánto hielo se perdió.',
        capas: ['glaciares_ing1', 'cuencas', 'rios'],
        lugar: 'glaciares',
        zoom: 12
      }
    ]
  }
];

const ICONOS_PREGUNTA = {
  agua: '<path d="M12 3c-3.5 4.6-6 8-6 11a6 6 0 0 0 12 0c0-3-2.5-6.4-6-11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  vega: '<path d="M4 20h16M7 20c0-5 1-8 3-11M12 20c0-6 0-9 0-13M17 20c0-5-1-8-3-11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  nuevo: '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  comunidad: '<circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16.5" cy="9" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6M13.5 20c.3-3 1.6-5 3-5 2.4 0 4.5 2 4.5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  hielo: '<path d="M3 19 9.5 8l3.5 6 2.5-4L21 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 11.5l1.5 1 1.5-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
};
