// =====================================================================
// RECORRIDO GUIADO DE YAKU
// Cada paso mueve el mapa, prende capas y muestra un texto.
// Para cambiar un texto, editalo acá. Los números salen de datos/hallazgos.js.
//
// Campos de cada paso:
//   titulo, texto   lo que se lee (texto puede ser una función que arma la frase con datos)
//   lugar           'cuenca', 'guayatayoc' o 'salinas'
//   zoom            qué tan cerca (8 lejos, 12 cerca)
//   capas           las capas que se prenden (las demás se apagan)
//   año, estacion   (opcional) año y época que se muestran
//   comparar        (opcional) [año antes, año ahora] para abrir "Antes y ahora"
// =====================================================================

const RECORRIDO = [
  {
    titulo: 'La cuenca de Salinas Grandes y Guayatayoc',
    texto: 'La línea blanca marca la cuenca: unos 17.500 km² donde toda el agua escurre hacia la Laguna de Guayatayoc y Salinas Grandes. Acá viven 33 comunidades kolla y atacama. El agua sostiene las vegas, los animales y la vida de la Puna. Yaku es una herramienta para cuidarla mirando desde el cielo y desde el territorio.',
    lugar: 'cuenca',
    capas: ['sentinel', 'cuenca'],
    año: 2025
  },
  {
    titulo: 'Cómo mira el satélite',
    texto: 'El satélite no saca fotos: mide cuánta luz del Sol rebota en cada color, también en colores que el ojo no ve. El agua se traga la luz infrarroja y se ve oscura. Las plantas sanas la reflejan y brillan. La sal devuelve casi toda la luz, como la nieve: por eso la salina se ve blanca.',
    lugar: 'salinas',
    zoom: 10,
    capas: ['sentinel'],
    año: 2025
  },
  {
    titulo: 'La laguna pierde agua',
    texto: () => {
      const g = HALLAZGOS.agua.guayatayoc;
      return `Los satélites Landsat miran esta laguna desde 1984. En el ${g.pct_perdida} % de la superficie donde alguna vez hubo agua, hoy el agua aparece menos seguido que en 1984–1999. El rojo marca esos lugares. ${fraseAguaYLluvia(-g.pct_perdida, lluviaCuenca(), false)} ${fraseFuentesLluvia()}`;
    },
    lugar: 'guayatayoc',
    zoom: 10,
    capas: ['sentinel', 'agua_cambio'],
    año: 2025
  },
  {
    titulo: 'Antes y ahora',
    texto: 'Deslizá la barra blanca para comparar 2016 con 2025. Así se ven caminos, piletas o perforaciones nuevas. Las comunidades saben leer estos cambios mejor que nadie: el satélite ayuda a mostrarlos y a dejarlos registrados.',
    lugar: 'salinas',
    zoom: 11,
    capas: ['sentinel'],
    comparar: [2016, 2025]
  },
  {
    titulo: 'Las vegas y la lluvia',
    texto: () => `${fraseVerdorCuenca()} ${fraseLluviaCuenca()} ${fraseInterpretacion(cambioVerdorCuenca(), cambioLluviaCuenca())}`,
    lugar: 'cuenca',
    capas: ['sentinel', 'verdor'],
    año: () => añoMasSeco(),
    estacion: 'lluvias'
  },
  {
    titulo: 'Los glaciares de escombros',
    texto: () => `En las sierras que rodean la cuenca hay ${GLACIARES.features.length} glaciares de escombros: hielo cubierto de roca que guarda agua y la suelta de a poco en la época seca. Están entre los 4.500 y los 5.200 metros y los protege la Ley de Glaciares. Tocá uno para ver su ficha.`,
    lugar: 'cuenca',
    capas: ['sentinel', 'cuenca', 'glaciares'],
    año: 2025
  },
  {
    titulo: 'Tocá cualquier lugar',
    texto: 'Cualquier persona puede tocar un lugar del mapa y Yaku le cuenta qué pasó ahí: si se perdió agua, cómo cambió el verdor en 26 años y cuánto llovió. Probalo cuando termine el recorrido.',
    lugar: 'guayatayoc',
    zoom: 9,
    capas: ['sentinel', 'agua_cambio'],
    año: 2025
  },
  {
    titulo: 'El monitoreo en manos de la comunidad',
    texto: 'Monitores de las comunidades pueden registrar con el celular, aun sin señal, fotos, la salinidad del agua, el nivel de los pozos y la llegada de máquinas. Los datos son de las comunidades y ellas deciden qué se muestra. Estos puntos son ejemplos. La propuesta busca financiar capacitación, talleres y equipos, siguiendo el protocolo Kachi Yupi.',
    lugar: 'cuenca',
    capas: ['sentinel', 'puntos'],
    año: 2025
  },
  {
    titulo: 'Una herramienta para cuidar el agua',
    texto: 'Yaku fue creada por Fundación Puna. Es libre y gratuita: está a disposición de las comunidades de la cuenca y de todos los pueblos que quieran cuidar su agua y su territorio.',
    lugar: 'cuenca',
    capas: ['sentinel', 'agua_cambio'],
    año: 2025
  }
];
