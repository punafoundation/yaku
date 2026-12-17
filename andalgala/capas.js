// =====================================================================
// CAPAS DE YAKU · ANDALGALÁ (borrador)
// Mismo formato que capas.js de la raíz: para agregar una capa, copiá un bloque.
// Datos: datos/base.js (herramientas/procesar_andalgala_base.py).
// =====================================================================

const GRUPOS = [
  { id: 'agua', nombre: 'Ríos y cuencas' },
  { id: 'hielo', nombre: 'Glaciares' }
];

const RES_GLACIARES = GLACIARES_ANDALGALA.resumen;
const km2Texto = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });
const conPunto = (n) => n.toLocaleString('es-AR');

const CAPAS = [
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
      fuente: `HydroRIVERS v1.0 (WWF, HydroSHEDS; Lehner y Grill, 2013), en Google Earth Engine (descargado el ${RIOS_ANDALGALA.fecha.split('-').reverse().join('/')}).`
    }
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
      que: `En la subcuenca del río Andalgalá hay ${RES_GLACIARES.ing2.andalgala.cantidad} glaciares de escombros, que suman unos ${km2Texto(RES_GLACIARES.ing2.andalgala.km2)} km², entre los ${conPunto(RES_GLACIARES.ing2.andalgala.alt_min)} y los ${conPunto(RES_GLACIARES.ing2.andalgala.alt_max)} metros, en el Aconquija. En la del río Santa María hay ${RES_GLACIARES.ing2.santa_maria.cantidad} (unos ${km2Texto(RES_GLACIARES.ing2.santa_maria.km2)} km²).`,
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
      que: `En el primer inventario, la subcuenca del río Andalgalá tenía ${RES_GLACIARES.ing1.andalgala.cantidad} glaciares de escombros, que sumaban unos ${km2Texto(RES_GLACIARES.ing1.andalgala.km2)} km², entre los ${conPunto(RES_GLACIARES.ing1.andalgala.alt_min)} y los ${conPunto(RES_GLACIARES.ing1.andalgala.alt_max)} metros.`,
      como: 'Mapeados por el IANIGLA con imágenes de 2010.',
      leer: 'Sirve para comparar con el inventario actualizado: prendé las dos capas y mirá si el dibujo de un glaciar cambió.',
      cuidado: 'Las imágenes de 2010 tienen menos detalle que las de 2020. Un glaciar dibujado distinto no quiere decir que haya cambiado: muchas veces es la imagen la que cambió.',
      fuente: `Inventario Nacional de Glaciares, primer inventario (IANIGLA-CONICET), servicio oficial de glaciaresargentinos.gob.ar (descargado el ${GLACIARES_ANDALGALA.fecha.split('-').reverse().join('/')}).`
    }
  }
];
