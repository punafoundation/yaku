// =====================================================================
// CAPAS DE YAKU · ANDALGALÁ (borrador)
// Mismo formato que capas.js de la raíz: para agregar una capa, copiá un bloque.
// Datos: datos/base.js (herramientas/procesar_andalgala_base.py).
// =====================================================================

const GRUPOS = [
  { id: 'cerro', nombre: 'Cambios en el cerro' },
  { id: 'agua', nombre: 'Ríos y cuencas' },
  { id: 'hielo', nombre: 'Glaciares y ambiente periglacial' },
  { id: 'aguacerro', nombre: 'Agua en el cerro' }
];

const RES_GLACIARES = GLACIARES_ANDALGALA.resumen;
const km2Texto = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });
const conPunto = (n) => n.toLocaleString('es-AR');

const CAPAS = [
  // ------------------------------------------------------------ PERÍMETRO DE AGUA RICA (prendido en todos los pasos)
  {
    id: 'perimetro_agua_rica',
    grupo: 'cerro',
    nombre: 'Perímetro del Grupo Minero Agua Rica',
    frase: 'Las concesiones mineras del proyecto: 16.867 hectáreas',
    nivel: 5,
    tipo: 'linea',
    trazo: 'continuo',
    datos: PERIMETRO_AGUA_RICA,
    color: '#d7191c',
    sombra: '#ffffff',
    sombraOpacidad: 0.85,
    ancho: 3,
    leyenda: { colores: [['#d7191c', 'Perímetro del Grupo Minero Agua Rica (16.867 ha)']] },
    info: {
      que: 'El borde de las concesiones mineras del Grupo Minero Agua Rica: 16.867 hectáreas en las nacientes del agua de Andalgalá.',
      leer: 'La línea marca hasta dónde llegan las concesiones. No quiere decir que todo lo de adentro esté trabajado.',
      fuente: 'Plano de mensura del Grupo Minero Agua Rica (expediente 271 M/08), digitalizado por Fundación Puna. La superficie coincide con la resolución 1000/2024, hoja 2.'
    }
  },
  // ------------------------------------------------------------ CAMBIOS EN EL CERRO
  {
    id: 'cambios',
    grupo: 'cerro',
    nombre: 'Cambios vistos 2023–2026',
    frase: 'Huellas y explanadas que aparecieron (trazo aproximado)',
    nivel: 2,
    tipo: 'linea',
    // Línea fina y punteada, para no tapar la huella real de la foto
    datos: CAMBIOS_GEO, // datos/cambios.js (herramientas/procesar_andalgala_cambios.py)
    color: '#ff2bd6', // fucsia: no se usa para otra cosa en Andalgalá
    sombra: '#ffffff', // borde blanco
    sombraOpacidad: 1,
    sombraPunteada: true,
    ancho: 2,
    leyenda: { colores: [['#ff2bd6', 'Cambio visto en la imagen (trazo aproximado; las áreas, como recuadro)']] },
    info: {
      que: 'Huellas, explanadas y obras que no estaban en noviembre de 2023 y se ven en 2026.',
      como: 'Comparamos imágenes del satélite Sentinel-2, que ve detalles de unos 10 metros, de noviembre de 2023 a noviembre de 2026.',
      leer: 'Cada número abre su ficha: qué se ve, qué dicen los papeles y qué falta confirmar.',
      cuidado: 'El trazo es aproximado y nadie lo verificó todavía en el terreno. Un camino de menos de 10 metros puede no verse: que no haya marca no quiere decir que no haya obras.',
      fuente: 'Sentinel-2 (Copernicus). Contiene datos Copernicus Sentinel modificados (2023–2026). Trazado a mano por Fundación Puna.'
    }
  },

  // ------------------------------------------------------------ RÍOS Y CUENCAS
  {
    id: 'cuencas',
    grupo: 'agua',
    nombre: 'Límite de las cuencas',
    frase: 'Hacia dónde corre el agua que baja del cerro',
    nivel: 2,
    tipo: 'linea',
    datos: CUENCAS_ANDALGALA,
    color: ['match', ['get', 'id'], 'andalgala', '#c05cf0', '#ff8a3d'],
    leyenda: { colores: [['#c05cf0', 'Cuenca del río Andalgalá (hacia el Salar de Pipanaco)'], ['#ff8a3d', 'Cuenca del río Santa María (incluye Campo del Arenal)']] },
    info: {
      que: `La zona de Agua Rica está sobre la divisoria de dos cuencas. Al sur, la del río Andalgalá (unos ${conPunto(CUENCAS_ANDALGALA.features.find((f) => f.properties.id === 'andalgala').properties.km2)} km²): el agua baja por el río Minas y el Candado, pasa por la ciudad de Andalgalá y termina en el Salar de Pipanaco, una cuenca cerrada. Al norte, la del río Santa María (unos ${conPunto(CUENCAS_ANDALGALA.features.find((f) => f.properties.id === 'santa_maria').properties.km2)} km²), donde está Campo del Arenal.`,
      como: 'Son los límites de subcuencas que usa el Inventario Nacional de Glaciares. Se dibujan siguiendo las cumbres: la lluvia que cae de un lado escurre hacia una cuenca y la del otro lado, hacia la otra.',
      leer: 'Lo que pasa adentro de una línea puede llegar, siguiendo el agua, a los ríos, a las zonas de riego y al salar de esa misma cuenca.',
      cuidado: 'Es una línea dibujada a escala regional: en los bordes puede correrse varios cientos de metros. Que dos lugares estén en la misma cuenca no prueba que el agua lleve algo de uno al otro.',
      fuente: `Límites de subcuencas del Inventario Nacional de Glaciares (IANIGLA-CONICET), capa limite_subcuencas_pais_v17, servicio oficial de glaciaresargentinos.gob.ar (descargado el ${CUENCAS_ANDALGALA.fecha.split('-').reverse().join('/')}).`
    }
  },
  {
    id: 'rios',
    grupo: 'agua',
    nombre: 'Ríos (provisorio, no oficial)',
    frase: 'El camino del agua, calculado con el relieve',
    nivel: 2,
    tipo: 'linea',
    trazo: 'continuo',
    datos: RIOS_ANDALGALA,
    color: '#5cc8f5',
    sombra: '#06243f',
    ancho: ['interpolate', ['linear'], ['get', 'cuenca_arriba_km2'], 50, 1, 1000, 2.2, 10000, 3.6],
    leyenda: { colores: [['#5cc8f5', 'Río o arroyo (más grueso: junta agua de más lugares)']] },
    info: {
      que: 'Los cauces por donde corre el agua cuando llueve o se derrite la nieve, desde el cerro hasta el valle y el salar. Solo se dibujan los que juntan agua de 50 km² o más.',
      como: 'Están calculados por computadora con un modelo del relieve: el agua baja siempre por el camino más empinado. No es un mapa medido en el terreno.',
      leer: 'Seguí una línea cuesta abajo para ver adónde llega el agua de un lugar. El grosor dice cuánta superficie junta ese cauce.',
      cuidado: 'Es una capa provisoria y no oficial: el relieve que usa tiene cuadros de unos 90 metros, así que el cauce puede correrse varios cientos de metros, sobre todo en el llano. No trae los nombres de los ríos y muchos cauces solo llevan agua algunos meses. Se va a reemplazar por la capa oficial del Instituto Geográfico Nacional, que no respondió el 17/12/2026.',
      fuente: `HydroSHEDS (WWF; Lehner y Grill, 2013), en Google Earth Engine (descargado el ${RIOS_ANDALGALA.fecha.split('-').reverse().join('/')}).`
    }
  },

  // El camino del agua para «¿Por dónde baja el agua?» (datos/agua.js, herramientas/procesar_andalgala_agua.py)
  {
    id: 'camino_agua',
    grupo: 'agua',
    nombre: 'El camino del agua hasta Andalgalá',
    frase: 'De la zona de Agua Rica a la ciudad y al Salar de Pipanaco',
    nivel: 3,
    tipo: 'linea',
    trazo: 'continuo',
    datos: CAMINO_AGUA,
    color: '#1f7ae0',
    sombra: '#ffffff',
    sombraOpacidad: 0.9,
    ancho: 6,
    leyenda: { colores: [['#1f7ae0', 'Camino del agua calculado con el relieve (aproximado, no oficial)']] },
    info: {
      que: 'El camino que sigue el agua que baja de la zona de Agua Rica: el río Minas, el río del Candado y el río Andalgalá, que pasa por la ciudad y sigue hacia el Salar de Pipanaco. Según el informe de la empresa (2026, hoja 638), el río Minas es afluente del río Candado y después del río Blanco, «que abastece a Andalgalá».',
      como: 'Es el mismo cauce de la capa de ríos, seguido tramo por tramo cuesta abajo. Está calculado con el relieve, no medido en el terreno.',
      leer: 'La línea muestra solo por dónde baja el agua. No dice nada sobre si el agua está limpia o sucia.',
      cuidado: 'Empieza donde el cauce ya junta agua de unos 90 km². Más arriba, el tramo punteado se calculó aparte, con un modelo de elevación. Puede correrse varios cientos de metros. La línea se corta donde termina el cálculo, antes de llegar al salar. Muchos meses el río no lleva agua tan lejos.',
      fuente: `Calculado a partir de HydroSHEDS (WWF; Lehner y Grill, 2013), descargado el ${RIOS_ANDALGALA.fecha.split('-').reverse().join('/')}.`
    }
  },
  {
    id: 'camino_arenal',
    grupo: 'agua',
    nombre: 'El camino del agua hacia Campo del Arenal',
    frase: 'De Campo Río Blanco hacia el norte',
    nivel: 3,
    tipo: 'linea',
    trazo: 'continuo',
    datos: CAMINO_ARENAL,
    color: '#1f7ae0',
    sombra: '#ffffff',
    sombraOpacidad: 0.9,
    ancho: 6,
    leyenda: { colores: [['#1f7ae0', 'Camino del agua calculado con el relieve (aproximado, no oficial)']] },
    info: {
      que: 'El agua que cae al norte de la divisoria, en Campo Río Blanco, no va hacia Andalgalá: baja hacia Campo del Arenal y sigue al río Santa María.',
      como: 'Es el mismo cauce de la capa de ríos, seguido tramo por tramo cuesta abajo. Está calculado con el relieve, no medido en el terreno.',
      leer: 'La línea muestra solo por dónde baja el agua. No dice nada sobre si el agua está limpia o sucia.',
      cuidado: 'Puede correrse varios cientos de metros, sobre todo en el llano. La línea se corta en el borde norte del mapa: el río sigue más allá.',
      fuente: `Calculado a partir de HydroSHEDS (WWF; Lehner y Grill, 2013), descargado el ${RIOS_ANDALGALA.fecha.split('-').reverse().join('/')}.`
    }
  },
  {
    id: 'tramo_arriba',
    grupo: 'agua',
    guardada: true, // va con el camino del agua: une la zona de las obras con el comienzo del cauce calculado
    nombre: 'Tramo de arriba (aproximado)',
    tipo: 'linea',
    datos: TRAMO_ARRIBA,
    color: '#1f7ae0',
    sombra: '#ffffff',
    sombraOpacidad: 0.9,
    sombraPunteada: true,
    ancho: 2.5,
    leyenda: { colores: [['#1f7ae0', 'Tramo de arriba, calculado con el relieve (aproximado)']] },
    info: {
      que: 'Por dónde baja el agua desde la zona de las obras hasta donde empieza el río calculado, siguiendo la quebrada.',
      como: 'Calculado con un modelo de elevación de 30 m: el agua baja siempre hacia el lugar vecino más bajo. Para este tramo se tomaron también los arroyos chicos, que la capa de ríos no dibuja.',
      leer: 'La línea punteada muestra solo por dónde baja el agua. No dice nada sobre si el agua está limpia o sucia.',
      cuidado: 'Es aproximado: puede correrse algunas decenas de metros de la quebrada real. Nadie lo verificó en el terreno.',
      fuente: 'Calculado con Copernicus DEM GLO-30 (© DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, provisto bajo COPERNICUS por la Unión Europea y la ESA).'
    }
  },
  {
    id: 'rios_fondo',
    grupo: 'agua',
    guardada: true, // solo de fondo en «¿Por dónde baja el agua?»: en el panel ya está la capa de ríos
    nombre: 'Otros ríos',
    tipo: 'linea',
    trazo: 'continuo',
    datos: RIOS_ANDALGALA,
    color: '#bfe6fb',
    sombraOpacidad: 0,
    ancho: ['interpolate', ['linear'], ['get', 'cuenca_arriba_km2'], 50, 0.8, 10000, 1.6],
    leyenda: { colores: [['#bfe6fb', 'Otros ríos (calculados con el relieve)']] }
  },

  // ------------------------------------------------------------ GLACIARES
  {
    id: 'glaciares_ing2',
    grupo: 'hielo',
    nombre: 'Glaciares (inventario actualizado)',
    frase: 'Inventario Nacional de Glaciares, imágenes de 2020',
    nivel: 2,
    tipo: 'poligonos',
    datos: GLACIARES_ANDALGALA.ing2,
    color: '#7fd3e6',
    leyenda: { colores: [['#7fd3e6', 'Glaciar, actualización 2024 (tocalo para ver su ficha)']] },
    info: {
      que: `En la subcuenca del río Andalgalá hay ${RES_GLACIARES.ing2.andalgala.cantidad} glaciares de escombros según el inventario en línea, consultado el ${GLACIARES_ANDALGALA.fecha.split('-').reverse().join('/')}; el informe de 2018 contaba 26. Suman unos ${km2Texto(RES_GLACIARES.ing2.andalgala.km2)} km², entre los ${conPunto(RES_GLACIARES.ing2.andalgala.alt_min)} y los ${conPunto(RES_GLACIARES.ing2.andalgala.alt_max)} metros, en el Aconquija. En la del río Santa María hay ${RES_GLACIARES.ing2.santa_maria.cantidad} (unos ${km2Texto(RES_GLACIARES.ing2.santa_maria.km2)} km²).`,
      como: 'El IANIGLA los mapeó a mano con imágenes Sentinel-2 (10 metros) de 2020, mirando la forma de lengua y los surcos que deja el hielo al moverse. Desde el satélite casi no se distinguen del cerro.',
      leer: 'Son reservas de agua: guardan hielo debajo de la roca y lo van soltando de a poco, sobre todo en la época seca. Alimentan ríos y napas aguas abajo.',
      cuidado: 'El inventario registra glaciares desde 1 hectárea: que un lugar no figure no prueba que no haya hielo ni ambiente periglacial. La diferencia con el primer inventario mezcla cambios reales con mejores imágenes: no es una medida de cuánto hielo se perdió.',
      fuente: `Inventario Nacional de Glaciares, actualización Andes Desérticos (IANIGLA-CONICET, Resolución 142/2024), servicio oficial de glaciaresargentinos.gob.ar (descargado el ${GLACIARES_ANDALGALA.fecha.split('-').reverse().join('/')}).`
    }
  },
  {
    id: 'glaciares_ing1',
    grupo: 'hielo',
    nombre: 'Glaciares (primer inventario)',
    frase: 'Inventario Nacional de Glaciares, imágenes de 2010',
    nivel: 2,
    tipo: 'poligonos',
    datos: GLACIARES_ANDALGALA.ing1,
    color: '#b9a4e8',
    leyenda: { colores: [['#b9a4e8', 'Glaciar, primer inventario (tocalo para ver su ficha)']] },
    info: {
      que: `En el primer inventario, la subcuenca del río Andalgalá tenía 26 glaciares de escombros (dibujados en ${RES_GLACIARES.ing1.andalgala.cantidad} partes), que sumaban unos ${km2Texto(RES_GLACIARES.ing1.andalgala.km2)} km², entre los ${conPunto(RES_GLACIARES.ing1.andalgala.alt_min)} y los ${conPunto(RES_GLACIARES.ing1.andalgala.alt_max)} metros.`,
      como: 'Mapeados por el IANIGLA con imágenes de 2010.',
      leer: 'Sirve para comparar con el inventario actualizado: prendé las dos capas y mirá si el dibujo de un glaciar cambió.',
      cuidado: 'Las imágenes de 2010 tienen menos detalle que las de 2020. Un glaciar dibujado distinto no quiere decir que haya cambiado: muchas veces es la imagen la que cambió.',
      fuente: `Inventario Nacional de Glaciares, primer inventario (IANIGLA-CONICET), servicio oficial de glaciaresargentinos.gob.ar (descargado el ${GLACIARES_ANDALGALA.fecha.split('-').reverse().join('/')}).`
    }
  },
  // ------------------------------------------------------------ AGUA EN EL CERRO (pedido de la Asamblea El Algarrobo)
  // Datos: datos/agua_cerro.js (herramientas/procesar_agua_cerro.py). Cada lugar se toca y abre su ficha
  // con «Se ve / Qué dicen los papeles / Falta confirmar» y la distancia a la obra más cercana.
  ...(typeof AGUA_CERRO === 'undefined' ? [] : [
    {
      id: 'vegas_cerro', grupo: 'aguacerro', nivel: 4, tipo: 'aguacerro',
      nombre: 'Vegas (detectadas por satélite)', frase: 'Siguen verdes en la época seca, varios años seguidos',
      datos: AGUA_CERRO.vegas, color: '#2fa84f', borde: '#0d4d1f',
      leyenda: { colores: [['#2fa84f', 'Vega (detectada por satélite, sin verificar en el terreno)']] },
      info: AGUA_CERRO.info.vegas
    },
    {
      id: 'nieve_cerro', grupo: 'aguacerro', nivel: 4, tipo: 'aguacerro',
      nombre: 'Nieve que no se derrite (detectada por satélite)', frase: 'Sigue ahí al final del verano, varios años seguidos',
      datos: AGUA_CERRO.nieve, color: '#ffffff', borde: '#4a6fa5',
      leyenda: { colores: [['#ffffff', 'Nieve que dura (detectada por satélite, sin verificar en el terreno)']] },
      info: AGUA_CERRO.info.nieve
    },
    {
      id: 'lagunas_cerro', grupo: 'aguacerro', nivel: 4, tipo: 'aguacerro',
      nombre: 'Lagunas o humedales de altura', frase: 'Agua o suelo húmedo arriba de las obras',
      datos: AGUA_CERRO.lagunas, color: '#2b8cbe', borde: '#08306b',
      leyenda: { colores: [['#2b8cbe', 'Laguna o humedal de altura (detectado por satélite)']] },
      info: AGUA_CERRO.info.lagunas
    },
    {
      id: 'vertientes_cerro', grupo: 'aguacerro', nivel: 6, tipo: 'aguacerro',
      nombre: 'Vertientes', frase: 'Según el informe de 2026 y datos de la Asamblea',
      datos: AGUA_CERRO.vertientes, color: '#0b4f8a', borde: '#ffffff',
      leyenda: { colores: [['#0b4f8a', 'Vertiente (gota)']] },
      info: AGUA_CERRO.info.vertientes
    }
  ]),
  // ------------------------------------------------------------ AMBIENTE PERIGLACIAL PROBABLE (20/12/2026)
  ...(typeof PERIGLACIAL !== 'undefined' && typeof capaPeriglacial === 'function' ? [capaPeriglacial(PERIGLACIAL, 'hielo', true)] : [])
];
