// =====================================================================
// RECORRIDO GUIADO · ANDALGALÁ (borrador)
// Mismo formato que recorrido.js de la raíz.
// =====================================================================

const RECORRIDO = [
  {
    titulo: 'Andalgalá y sus cuencas',
    texto: () => `La zona de Agua Rica, en el Aconquija, está justo sobre una divisoria de aguas. Lo que cae al sur baja hacia la ciudad de Andalgalá y el Salar de Pipanaco. Lo que cae al norte va hacia Campo del Arenal y el río Santa María.`,
    lugar: 'cuenca',
    capas: ['cuencas', 'rios']
  },
  {
    titulo: 'El camino del agua',
    texto: 'Las líneas celestes son los cauces, calculados con el relieve. Del cerro baja el río Minas, que se junta con el Candado; el Candado y el Blanco forman el río Andalgalá. Esta capa es provisoria: falta la oficial del Instituto Geográfico Nacional.',
    lugar: 'proyecto',
    zoom: 10,
    capas: ['cuencas', 'rios']
  },
  {
    titulo: 'Los glaciares del Aconquija',
    texto: () => `En la subcuenca del río Andalgalá hay ${RES_GLACIARES.ing2.andalgala.cantidad} glaciares de escombros según el inventario en línea, consultado el ${GLACIARES_ANDALGALA.fecha.split('-').reverse().join('/')}; el informe de 2018 contaba 26. Son hielo cubierto de roca que guarda agua y la suelta de a poco en la época seca. Tocá uno para ver su ficha.`,
    lugar: 'glaciares',
    zoom: 12,
    capas: ['glaciares_ing2', 'cuencas', 'rios']
  }
];

// =====================================================================
// GUÍA: cómo se usa esta página (pedido de Victoria, 20/12/2026), para que la gente de la Asamblea
// la entienda sin ayuda. El botón «Recorrido» la abre; la primera vez que alguien entra se ofrece sola.
// Cada paso marca una parte de la pantalla y la explica en pocas palabras.
//   paso / opcion: abre ese paso de la página antes de mostrar el globo (opcion: pestaña de «El agua»)
//   abrir: abre una ficha (['cambio', 1]) o una tarjeta (['tarjeta', 1])
//   elemento: qué se marca (si no está en la pantalla, por ejemplo sin mapa, el paso se saltea)
// =====================================================================
const GUIA = [
  {
    titulo: 'Cómo se usa esta página',
    texto: 'Acá se ve, con fotos de satélite y papeles públicos, qué pasa en el cerro donde está el proyecto Agua Rica y con el agua que baja a Andalgalá. Te mostramos cómo se usa. Lleva un minuto.',
    boton: 'Empezar'
  },
  {
    paso: 'panorama', elemento: '.preguntas',
    titulo: 'Cinco pasos',
    texto: 'La página se lee en cinco pasos. Tocá un número para ir a ese paso. También podés seguirlos en orden con el botón «Siguiente», al final de cada uno.'
  },
  {
    paso: 'panorama', elemento: '#comparar-manija',
    titulo: 'Antes y hoy',
    texto: 'Arrastrá este círculo hacia los costados. A la izquierda se ve el cerro en 1987. A la derecha, cómo está hoy. Probalo.'
  },
  {
    paso: 'panorama', elemento: '.controles-fotos .comparador-botones',
    titulo: 'Si no podés arrastrar',
    texto: '«Antes» muestra solo la foto vieja y «Hoy», solo la nueva. «Comparar» vuelve a poner las dos.'
  },
  {
    paso: 'panorama', elemento: '.bloque-ve',
    titulo: 'Tres marcas',
    texto: '● Se ve: lo que muestra la foto del satélite. ■ Qué dicen los papeles: lo que dicen los documentos, con su hoja. ○ Falta confirmar: lo que todavía no sabemos.'
  },
  {
    abrir: ['cambio', 1], elemento: '.cartel-cambio.elegido',
    titulo: 'Los cambios en el cerro',
    texto: 'En el paso 2, cada número del mapa es un cambio que se ve desde el satélite. Tocá un número para ver su ficha.'
  },
  {
    abrir: ['cambio', 1], elemento: '.hoja-nav',
    titulo: 'De un cambio a otro',
    texto: 'Con las flechas pasás al cambio anterior o al siguiente. Son seis.'
  },
  {
    abrir: ['cambio', 1], elemento: '.acciones-hoja',
    titulo: 'Compartir',
    texto: '«Compartir» manda la ficha por WhatsApp o la copia para pegarla donde quieras.'
  },
  {
    abrir: ['tarjeta', 1], elemento: '.cabeza-tarjeta',
    titulo: '¿Coincide?',
    texto: 'En el paso 3 se pone lado a lado lo que dicen los papeles y lo que se ve. La etiqueta dice si coincide, si coincide en parte o si no coincide.'
  },
  {
    paso: 'agua', opcion: 3, elemento: ['#respuesta-opciones', '.opciones-lectura'],
    titulo: 'El agua',
    texto: 'En el paso 4, estas pestañas muestran por dónde baja el agua, los glaciares y el agua en el cerro: vegas, nieve, lagunas y vertientes. En el mapa, tocá una mancha o una gota para ver qué es y a qué distancia está de la obra más cercana.'
  },
  {
    paso: 'panorama', elemento: '#boton-recorrido',
    titulo: 'Para ver esta guía otra vez',
    texto: 'Tocá el botón «Recorrido» de arriba (el del triángulo ▶) cuando quieras.',
    boton: 'Terminar'
  }
];
