// =====================================================================
// LAS PREGUNTAS DE YAKU (pantalla de inicio y botones de arriba)
// Cada pregunta prende las capas justas para responderla.
// Para cambiar un texto o las capas de una pregunta, editalo acá.
// No hace falta tocar app.js.
//
// Campos de cada pregunta:
//   id        nombre corto sin espacios ni tildes (único)
//   corto     lo que se lee en el botón de arriba (una o dos palabras)
//   titulo    la pregunta completa
//   frase     una línea simple debajo de la pregunta, en la pantalla de inicio
//   icono     dibujo del botón: 'agua', 'vega', 'nuevo' o 'comunidad'
//   opciones  formas de mirar la pregunta (la primera es la que se abre):
//     nombre    lo que se lee en el botón de la opción
//     texto     explicación corta de lo que se ve
//     capas     las capas que se prenden (las demás se apagan). Ver capas.js
//     lugar     (opcional) 'cuenca', 'jujuy', 'tres_pozos', 'guayatayoc' o 'salinas'
//     zoom      (opcional) qué tan cerca (8 lejos, 12 cerca)
//     año, estacion  (opcional) año y época que se muestran
//     comparar  (opcional) [año antes, año ahora] para abrir "Antes y ahora"
//     ficha     (opcional) 'piletas', 'catastro' o 'territorio': agrega el botón "Ver los números"
// =====================================================================

const PREGUNTAS = [
  {
    id: 'agua',
    corto: 'Agua',
    titulo: '¿Cómo está el agua?',
    frase: 'La laguna, la salina y los lugares con agua',
    icono: 'agua',
    opciones: [
      {
        nombre: 'Este año',
        texto: 'El azul es el agua que vio el satélite. Con «Línea de tiempo» cambiás el año y la época (lluvias o seca).',
        capas: ['sentinel', 'agua_estacion', 'cuenca'],
        lugar: 'guayatayoc',
        zoom: 9,
        año: 2026,
        estacion: 'lluvias'
      },
      {
        nombre: 'Antes y ahora',
        texto: 'Rojo: lugares donde hoy hay menos agua que antes. Verde: donde hay más. Compara 1984–1999 con 2000–2021. Muestra el cambio, no la causa.',
        capas: ['sentinel', 'agua_cambio', 'cuenca'],
        lugar: 'guayatayoc',
        zoom: 9
      },
      {
        nombre: 'En infrarrojo',
        texto: 'Colores que el ojo no ve. El agua se traga el infrarrojo: lo oscuro es agua, lo rosa es sal mojada, lo naranja son vegas y lo blanco es sal seca. Cambiá entre lluvias y seca.',
        capas: ['infrarrojo', 'cuenca'],
        lugar: 'guayatayoc',
        zoom: 9,
        año: 2026,
        estacion: 'lluvias'
      },
      {
        nombre: 'Glaciares de Jujuy',
        texto: 'Cada punto celeste es un glaciar: 255 en toda Jujuy, casi todos de escombros (hielo tapado por roca). Guardan agua y la sueltan en la época seca. Tocá uno para ver su ficha.',
        capas: ['sentinel', 'glaciares_jujuy', 'cuenca'],
        lugar: 'jujuy'
      }
    ]
  },
  {
    id: 'vegas',
    corto: 'Vegas',
    titulo: '¿Cómo están las vegas?',
    frase: 'Si el pasto está verde, seco o ya no hay',
    icono: 'vega',
    opciones: [
      {
        nombre: 'Dónde están',
        texto: 'Cada mancha verde con borde amarillo es una vega. El resto del mapa queda gris para que se vean bien. Acercate con los dedos para ver cada una.',
        capas: ['sentinel', 'vegas_resaltadas', 'cuenca'],
        lugar: 'cuenca',
        año: 2025
      },
      {
        nombre: 'Cómo están este año',
        texto: 'Verde: vega verde. Amarillo: vega seca. Marrón: lugares que fueron vega y hoy no tienen pasto. Con «Línea de tiempo» cambiás el año para comparar.',
        capas: ['sentinel', 'vegas_3', 'cuenca'],
        lugar: 'cuenca',
        año: 2026,
        estacion: 'lluvias'
      },
      {
        nombre: 'Año por año',
        texto: 'Qué tan verde estuvo el pasto cada año desde 2001. Abrí «Línea de tiempo» y tocá el botón amarillo para ver los años uno tras otro.',
        capas: ['sentinel', 'verdor', 'cuenca'],
        lugar: 'cuenca',
        año: 2026,
        estacion: 'lluvias'
      }
    ]
  },
  {
    id: 'nuevo',
    corto: 'Algo nuevo',
    titulo: '¿Hay algo nuevo en el territorio?',
    frase: 'Cambios recientes para ir a mirar',
    icono: 'nuevo',
    opciones: [
      {
        nombre: 'Derechos mineros',
        texto: 'Los permisos mineros que registra Jujuy dentro de la cuenca. Rojo: minas concedidas. Amarillo: pedidos de mina. Celeste: cateos (para explorar). Verde: canteras. Tocá uno para ver su ficha.',
        capas: ['sentinel', 'catastro', 'cuenca'],
        lugar: 'cuenca',
        ficha: 'catastro'
      },
      {
        nombre: 'Territorio comunitario',
        texto: 'El territorio de Santuario de Tres Pozos (línea dorada) y los derechos mineros que caen adentro. Tocá «Ver los números» para saber cuánto está pedido o concedido.',
        capas: ['sentinel', 'catastro', 'territorios', 'cuenca'],
        lugar: 'tres_pozos',
        ficha: 'territorio'
      },
      {
        nombre: 'Piletas de litio',
        texto: 'Las piletas de Olaroz y Cauchari–Olaroz, en el borde oeste de la cuenca. Abrí «Línea de tiempo» y mové el año para ver cómo crecieron desde 2013.',
        capas: ['piletas'],
        lugar: [-66.75, -23.6],
        zoom: 12,
        año: 2026,
        ficha: 'piletas'
      },
      {
        nombre: 'Tocá una pileta',
        texto: 'Tocá cualquier pileta para ver cuánto mide, cuánta agua se evapora por año y cuánto litio tendría, más o menos.',
        capas: ['piletas', 'piletas_una'],
        lugar: [-66.75, -23.6],
        zoom: 12.5,
        año: 2026
      },
      {
        nombre: 'Piletas: antes y después',
        texto: 'A la izquierda, 2013: recién aparecía la primera pileta de Olaroz. A la derecha, 2026. Mové la línea blanca para comparar.',
        capas: ['piletas'],
        lugar: [-66.75, -23.6],
        zoom: 12,
        comparar: [2013, 2026],
        ficha: 'piletas'
      },
      {
        nombre: 'Piletas en infrarrojo',
        texto: 'Las mismas piletas en infrarrojo, sin pintar nada. La salmuera se traga el infrarrojo y se ve azul; la sal seca queda blanca y la mojada, rosa. Compará 2013 con 2026.',
        capas: ['piletas_ir'],
        lugar: [-66.75, -23.6],
        zoom: 12,
        comparar: [2013, 2026]
      }
    ]
  }
];

// Guardada por ahora (pedido del equipo, 25/11/2026): vuelve cuando haya registros reales de los monitores.
// Para mostrarla de nuevo, pasá este bloque adentro de PREGUNTAS.
const PREGUNTAS_GUARDADAS = [
  {
    id: 'comunidad',
    corto: 'Comunidad',
    titulo: '¿Qué registró la comunidad?',
    frase: 'Pozos, agua y lo que vieron los monitores',
    icono: 'comunidad',
    opciones: [
      {
        nombre: 'Registros',
        texto: HAY_PUNTOS_REALES
          ? 'Cada punto es un registro de un monitor de la comunidad. Tocalo para ver qué se midió. Las ubicaciones están corridas para cuidar los lugares.'
          : 'Por ahora son puntos de muestra, inventados. Cuando los monitores carguen sus registros con el formulario, van a aparecer acá.',
        capas: ['sentinel', 'puntos', 'cuenca'],
        lugar: 'cuenca'
      }
    ]
  }
];

// Dibujos de los botones (líneas simples, en el color de Yaku)
const ICONOS_PREGUNTA = {
  agua: '<path d="M12 3c-3.5 4.6-6 8-6 11a6 6 0 0 0 12 0c0-3-2.5-6.4-6-11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  vega: '<path d="M4 20h16M7 20c0-5 1-8 3-11M12 20c0-6 0-9 0-13M17 20c0-5-1-8-3-11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  nuevo: '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  comunidad: '<circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16.5" cy="9" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6M13.5 20c.3-3 1.6-5 3-5 2.4 0 4.5 2 4.5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
};
