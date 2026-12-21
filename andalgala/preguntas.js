// =====================================================================
// PREGUNTAS DE YAKU · ANDALGALÁ (borrador)
// Mismo formato que preguntas.js de la raíz. Lugares: 'cuenca', 'proyecto', 'glaciares', 'ciudad'.
// En Andalgalá las preguntas son CINCO PASOS numerados, en orden (MODO_PASOS): la página abre en el
// paso 1 y cada paso termina con un botón «Siguiente».
// vista: 'panorama', 'cambio', 'tarjeta' o 'alumbrera' abre una hoja de seguimiento.js.
// =====================================================================

const MODO_PASOS = true;
// Capas que quedan prendidas en todos los pasos: el perímetro de Agua Rica, en rojo
const CAPAS_SIEMPRE = ['perimetro_agua_rica'];
// Cartel fijo del perímetro: debajo de su borde sur (arriba quedan las vegas, las vertientes y Campo Río Blanco)
const CARTELES_FIJOS = [
  { lugar: [-66.2953, -27.4477], texto: 'Grupo Minero Agua Rica · 16.867 ha', clase: 'cartel-perimetro', ancla: 'top' }
];

// Rectángulo que encierra una línea (para encuadrar el camino del agua entero)
function limitesDeLinea(fc) {
  const pts = fc.features.flatMap((f) => f.geometry.coordinates);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
}

const PREGUNTAS = [
  {
    id: 'panorama',
    corto: 'Panorama',
    titulo: '¿Qué es Agua Rica y cuánto ocupa?',
    frase: 'El perímetro entero, antes y hoy',
    icono: 'hielo',
    opciones: [{ nombre: 'Panorama', texto: '', capas: [], vista: 'panorama' }]
  },
  {
    id: 'cerro',
    corto: 'Qué cambió',
    titulo: '¿Qué cambió en el cerro?',
    frase: 'Los cambios que se ven desde el satélite, con antes y después',
    icono: 'hielo',
    opciones: [
      { nombre: 'Los cambios', texto: '', capas: ['cambios'], vista: 'cambio' }
    ]
  },
  {
    id: 'papeles',
    corto: '¿Coincide?',
    titulo: '¿Coincide con lo que dijeron?',
    frase: 'Lo que dijo la empresa y lo que se ve',
    icono: 'papel',
    opciones: [
      { nombre: 'Las tarjetas', texto: '', capas: ['cambios'], vista: 'tarjeta' }
    ]
  },
  {
    id: 'agua',
    corto: 'El agua',
    titulo: '¿Por dónde baja el agua?',
    frase: 'Del cerro a la ciudad y al salar',
    icono: 'agua',
    opciones: [
      {
        nombre: 'Hacia Andalgalá',
        texto: 'El agua que baja de la zona de Agua Rica llega a la ciudad de Andalgalá.',
        capas: ['rios_fondo', 'tramo_arriba', 'camino_agua'],
        encuadre: limitesDeLinea(CAMINO_AGUA),
        fondo: FONDO_AGUA, // zona B, Sentinel-2 del 20 nov 2026, 20 m
        // Lugares calculados en datos/agua.js. Solo dicen por dónde baja el agua.
        paradas: [
          { lugar: PARADAS_AGUA.nace, texto: 'Dónde nace: de la zona de las obras de Agua Rica baja el río Minas.' },
          { lugar: PARADAS_AGUA.junta, texto: 'Cerca de acá, el río Minas se junta con el río del Candado (punto aproximado).' },
          { lugar: PARADAS_AGUA.ciudad, texto: 'Pasa junto a la ciudad de Andalgalá.' },
          { lugar: PARADAS_AGUA.fin, zoom: 9, texto: 'El agua sigue hacia el Salar de Pipanaco, una cuenca cerrada: de ahí no sale a ningún río.' }
        ],
        carteles: [
          { lugar: PARADAS_AGUA.medio_arriba, texto: 'Tramo de arriba, aproximado', lado: 'izquierda', desdeZoom: 10 },
          { lugar: PARADAS_AGUA.fin, texto: 'Hacia el Salar de Pipanaco', flecha: PARADAS_AGUA.rumbo_fin, lado: 'derecha' }
        ]
      },
      {
        nombre: 'Hacia Campo del Arenal',
        texto: 'El agua que cae al norte, en Campo Río Blanco, no va hacia Andalgalá: baja hacia Campo del Arenal y el río Santa María.',
        capas: ['rios_fondo', 'camino_arenal'],
        encuadre: limitesDeLinea(CAMINO_ARENAL),
        carteles: [
          { lugar: PARADAS_AGUA.fin_arenal, texto: 'Sigue hacia el río Santa María', flecha: PARADAS_AGUA.rumbo_fin_arenal, lado: 'izquierda' }
        ]
      },
      {
        nombre: 'Glaciares',
        texto: 'Los glaciares de escombros del Aconquija, del inventario nacional (imágenes de 2020). Tocá uno para ver su ficha.',
        capas: ['glaciares_ing2', 'cuencas', 'rios'],
        lugar: 'glaciares',
        zoom: 11
      },
      // Pedido de la Asamblea El Algarrobo (20/12/2026): todas las fuentes de agua del cerro.
      // Los datos están en datos/agua_cerro.js (herramientas/procesar_agua_cerro.py).
      {
        nombre: 'Agua en el cerro',
        texto: 'En el cerro el agua está en glaciares, nieve, vegas, lagunas y vertientes. Todos están conectados: lo que pasa arriba llega a los ríos de abajo. Tocá cada uno para ver su ficha.',
        pie: 'Pedido de la Asamblea El Algarrobo.',
        capas: ['periglacial', 'glaciares_ing2', 'vegas_cerro', 'nieve_cerro', 'lagunas_cerro', 'vertientes_cerro'],
        encuadre: typeof AGUA_CERRO !== 'undefined' ? AGUA_CERRO.encuadre : null,
        carteles: typeof AGUA_CERRO !== 'undefined' ? AGUA_CERRO.carteles : []
      }
    ]
  },
  {
    id: 'alumbrera',
    corto: 'Qué deja una mina',
    titulo: '¿Qué dejó la minería en Alumbrera?',
    frase: 'Bajo de la Alumbrera, antes y hoy',
    icono: 'hielo',
    opciones: [{ nombre: 'Alumbrera', texto: '', capas: [], vista: 'alumbrera' }]
  }
];

const ICONOS_PREGUNTA = {
  agua: '<path d="M12 3c-3.5 4.6-6 8-6 11a6 6 0 0 0 12 0c0-3-2.5-6.4-6-11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  vega: '<path d="M4 20h16M7 20c0-5 1-8 3-11M12 20c0-6 0-9 0-13M17 20c0-5-1-8-3-11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  nuevo: '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  comunidad: '<circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16.5" cy="9" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6M13.5 20c.3-3 1.6-5 3-5 2.4 0 4.5 2 4.5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  papel: '<path d="M7 3h7l4 4v14H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14 3v4h4M10 12h5M10 16h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  hielo: '<path d="M3 19 9.5 8l3.5 6 2.5-4L21 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 11.5l1.5 1 1.5-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
};
