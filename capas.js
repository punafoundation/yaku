// =====================================================================
// LISTA DE CAPAS DE YAKU
// Para agregar una capa nueva, copiá un bloque { ... } y cambiá los datos.
// No hace falta tocar app.js.
//
// Campos de cada capa:
//   id          nombre corto sin espacios ni tildes (único)
//   grupo       uno de los grupos de GRUPOS (abajo)
//   nombre      lo que se lee en el panel
//   frase       una línea simple debajo del nombre
//   nivel       orden en el mapa: 0 imágenes (abajo), 1 índices, 2 puntos (arriba)
//   url         dirección de las teselas. Puede llevar {año} y {fecha}
//   urlPorAño   (opcional) direcciones especiales para algunos años
//   años        (opcional) lista de años con datos. Si no tiene, la capa no cambia con el tiempo
//   fechas      (opcional) qué día del año se muestra en cada estación
//   opacidad    de 0 (invisible) a 1 (tapa todo)
//   leyenda     colores con palabras, o una imagen de leyenda
//   info        textos de "¿Qué muestra?" (explicaciones del Atlas de Óptica Ambiental)
//   lectura     (opcional) cómo traducir su color a un número para "¿Qué pasó en este lugar?":
//               'agua_frecuencia', 'agua_cambio' o 'ndvi'
//   imagen      (opcional) en vez de teselas, una imagen por año y época, calculada en Earth Engine:
//               { plantilla: 'datos/ee/..._{año}_{estacion}.png', limites: [oeste, sur, este, norte] }
//   guardada  (opcional) true: no aparece en «Todas las capas», pero sus datos se siguen usando al tocar el mapa
//   firmas      (opcional) bandas que usa la imagen: agrega a la ficha el gráfico de firmas espectrales
//   estaciones  (opcional) true si la capa tiene época de lluvias y seca
//   proximamente  true si todavía no tiene datos
//   datos       (solo para puntos) la colección de puntos, cargada antes desde la carpeta datos/
// =====================================================================

const GRUPOS = [
  { id: 'agua',      nombre: '¿Dónde hay agua?' },
  { id: 'vegas',     nombre: '¿Cómo están las vegas y el pasto?' },
  { id: 'imagen',    nombre: 'Imágenes del satélite' },
  { id: 'hielo',     nombre: 'Hielo y nieve' },
  { id: 'mineria',   nombre: 'Minería y pasivos ambientales' },
  { id: 'territorio', nombre: 'Territorio' },
  { id: 'comunidad', nombre: 'Lo que registra la comunidad' }
];

// Zona que cubren las imágenes de Earth Engine (igual que ZONA en app.js)
const ZONA_EE = [-66.7, -24.6, -65.25, -22.2];
const ZONA_IR = [-66.85, -24.6, -65.25, -22.2]; // como ZONA_EE, pero llega a las piletas del oeste
const AÑOS_EE = [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];

// ¿Ya hay registros reales de los monitores? (datos/puntos.js, generado desde Kobo)
const HAY_PUNTOS_REALES = typeof PUNTOS_COMUNIDAD !== 'undefined' && PUNTOS_COMUNIDAD.features.length > 0;

// Años 2001 a 2026, para las capas de la NASA
const DESDE_2001 = Array.from({ length: 26 }, (_, i) => 2001 + i);

const CAPAS = [
  // ------------------------------------------------------------ AGUA
  {
    id: 'agua_40',
    guardada: true, // no se muestra en «Todas las capas» (27/11/2026); Yaku la sigue usando por dentro
    grupo: 'agua',
    nombre: 'Agua en 40 años',
    frase: 'Dónde hubo agua siempre y dónde solo a veces (1984–2021)',
    nivel: 1,
    url: 'https://storage.googleapis.com/global-surface-water/tiles2021/occurrence/{z}/{x}/{y}.png',
    lectura: 'agua_frecuencia',
    opacidad: 0.9,
    leyenda: { degradado: ['#e8001a', '#7a00a0', '#0000ff'], desde: 'Pocas veces', hasta: 'Siempre' },
    info: {
      que: 'Cuántas veces hubo agua en cada lugar entre 1984 y 2021, mirando todas las imágenes de los satélites Landsat de esos años.',
      como: 'El agua se traga la luz infrarroja, una luz que el ojo no ve. En esas imágenes el agua aparece negra, y así la computadora la reconoce sin confundirla con el suelo.',
      leer: 'Azul: casi siempre hay agua. Violeta: hay agua parte del tiempo. Rojo: hubo agua pocas veces, por ejemplo después de lluvias fuertes.',
      cuidado: 'La costra de sal húmeda puede confundirse con agua poco profunda. Los datos llegan hasta 2021. Cada cuadrito mide 30 por 30 metros.',
      fuente: 'Global Surface Water, Centro Común de Investigación de la Comisión Europea (JRC) y Google. Pekel y otros, 2016, revista Nature.'
    }
  },
  {
    id: 'agua_cambio',
    grupo: 'agua',
    nombre: 'Cambio del agua',
    frase: 'Dónde hay más agua y dónde hay menos que antes',
    nivel: 1,
    url: 'https://storage.googleapis.com/global-surface-water/tiles2021/change/{z}/{x}/{y}.png',
    lectura: 'agua_cambio',
    opacidad: 0.9,
    leyenda: { colores: [['#d40000', 'Ahora hay menos agua'], ['#1a1a1a', 'Sin cambio'], ['#00d000', 'Ahora hay más agua']] },
    info: {
      que: 'Compara cuánta agua hubo en 1984–1999 con cuánta hubo en 2000–2021, lugar por lugar.',
      como: 'Usa el mismo método que "Agua en 40 años": el agua es oscura en la luz infrarroja. Se cuenta cuántas veces apareció en cada período y se comparan los dos.',
      leer: 'Rojo: ahora hay menos agua que antes. Cuanto más intenso, mayor la pérdida. Verde: ahora hay más agua. Negro o sin color: no cambió.',
      cuidado: 'Muestra el cambio, pero no la causa. Para saber si fue el clima o una actividad humana hay que mirar también la lluvia de esos años y lo que vio la comunidad.',
      fuente: 'Global Surface Water, Centro Común de Investigación de la Comisión Europea (JRC) y Google.'
    }
  },
  {
    id: 'agua_estacion',
    grupo: 'agua',
    nombre: 'Agua por estación',
    frase: 'Laguna y salina en época de lluvias y seca, 2019–2026',
    nivel: 1,
    imagen: { plantilla: 'datos/ee/agua_{año}_{estacion}.png', limites: ZONA_EE },
    años: AÑOS_EE,
    estaciones: true,
    opacidad: 0.95,
    lectura: 'agua_s2',
    leyenda: { colores: [['#1f6fb2', 'Agua en esa época']] },
    info: {
      que: 'Dónde hubo agua en la época de lluvias (enero a marzo) y en la seca (junio a septiembre) de cada año, desde 2019 hasta 2026.',
      como: 'El agua se traga la luz infrarroja. El índice MNDWI compara la luz verde, que el agua refleja un poco, con la infrarroja de onda corta, que el agua absorbe casi toda. Para no confundir la sal con agua, se pide además que el infrarrojo cercano sea bajo: la sal lo refleja mucho y el agua no.',
      leer: 'Azul: hubo agua en esa época. Mové la línea de tiempo y cambiá entre lluvias y seca para ver cómo crece y se achica la laguna.',
      cuidado: 'Cada imagen junta todas las pasadas sin nubes de esa época. Cada cuadrito mide unos 35 metros en el mapa: charcos y ojos de agua chicos pueden no verse.',
      fuente: 'Calculado por Yaku en Google Earth Engine con Sentinel-2 nivel 2A (Copernicus, Agencia Espacial Europea).'
    }
  },
  {
    id: 'infrarrojo',
    grupo: 'agua',
    nombre: 'Agua en infrarrojo',
    frase: 'Falso color: el agua y lo húmedo se ven oscuros, 2019–2026',
    nivel: 0,
    imagen: { plantilla: 'datos/ee/infrarrojo_{año}_{estacion}.jpg', limites: ZONA_IR },
    firmas: ['NIR', 'SWIR 1', 'Rojo'],   // dibuja el gráfico de firmas espectrales en la ficha
    años: AÑOS_EE,
    estaciones: true,
    opacidad: 1,
    leyenda: { colores: [
      ['#141a5c', 'Agua (azul oscuro o negro)'],
      ['#e86ad6', 'Sal mojada (rosa o violeta)'],
      ['#f2eef2', 'Sal seca (blanco)'],
      ['#d9812f', 'Vegas y vegetación (naranja)'],
      ['#9fc79a', 'Suelo seco (verde claro o gris)']
    ] },
    info: {
      que: 'Una imagen del satélite en colores que el ojo no ve. Muestra el agua, el suelo mojado, las vegas y la sal de toda la cuenca, en la época de lluvias y en la seca de cada año.',
      como: 'Es la combinación "Vegetación y agua" del Atlas de Óptica Ambiental: infrarrojo cercano en el rojo, infrarrojo de onda corta en el verde y rojo en el azul (Sentinel-2 B8A-B11-B4; en Landsat, 5-6-4). El agua se traga la luz infrarroja: por eso se ve oscura. El suelo mojado también absorbe y se ve más oscuro que el seco. La planta sana brilla en el infrarrojo cercano y sale naranja. La sal seca es como la nieve: devuelve casi toda la luz y queda blanca. Cuando la sal está mojada sigue brillando en el infrarrojo cercano, pero el agua se traga el de onda corta: por eso sale rosa o violeta.',
      leer: 'Buscá lo oscuro y lo rosa: es agua, suelo mojado o sal mojada. Compará lluvias y seca, o dos años con "Antes y ahora": si un lugar oscuro se vuelve claro, ahí hay menos humedad.',
      cuidado: 'Es una imagen para mirar, no una medición. Las sombras de los cerros también se ven oscuras. Cada cuadrito mide unos 90 metros en esta versión: vegas y ojos de agua chicos pueden no verse.',
      fuente: 'Sentinel-2 nivel 2A (Copernicus, Agencia Espacial Europea), procesado por Yaku en Google Earth Engine.'
    }
  },
  {
    id: 'humedad',
    guardada: true, // no se muestra en «Todas las capas» (27/11/2026); Yaku la sigue usando por dentro
    grupo: 'agua',
    nombre: 'Humedad y agua',
    frase: 'Qué tan húmedo está el suelo, de seco a agua, 2019–2026',
    nivel: 1,
    imagen: { plantilla: 'datos/ee/humedad_{año}_{estacion}.png', limites: ZONA_EE },
    años: AÑOS_EE,
    estaciones: true,
    opacidad: 0.8,
    leyenda: { degradado: ['#8c510a', '#d8b365', '#f5f5f5', '#67a9cf', '#2166ac'], desde: 'Suelo seco', hasta: 'Húmedo y agua' },
    info: {
      que: 'El índice de agua MNDWI en escala continua: de marrón (suelo seco) a azul (suelo húmedo y agua). Muestra los bordes húmedos de la salina, los cauces y las vegas con el suelo mojado, no solo el agua.',
      como: 'Compara la luz verde, que el agua refleja un poco, con la infrarroja de onda corta, que el agua y el suelo mojado absorben. Cuanto más húmedo, más azul.',
      leer: 'Compará la misma época en distintos años: si una zona que solía estar azul se pone marrón, se está secando.',
      cuidado: 'La sal y algunos suelos claros pueden verse blancos o celestes sin tener agua. Cada cuadrito mide unos 165 metros en esta versión.',
      fuente: 'Calculado en Google Earth Engine con Sentinel-2 nivel 2A (Copernicus, Agencia Espacial Europea).'
    }
  },
  {
    id: 'lluvia',
    guardada: true, // no se muestra en «Todas las capas» (27/11/2026); Yaku la sigue usando por dentro
    grupo: 'agua',
    nombre: 'Lluvia del año',
    frase: 'Dónde llovió más o menos que lo normal, año por año (1984–2026)',
    nivel: 1,
    tipo: 'grilla_lluvia',
    años: Array.from({ length: 43 }, (_, i) => 1984 + i),
    opacidad: 0.6,
    leyenda: { colores: [['#8c510a', 'Mucho más seco (30 % menos o más)'], ['#d8b365', 'Más seco'], ['#f0eee8', 'Normal'], ['#67a9cf', 'Más lluvioso'], ['#2166ac', 'Mucho más lluvioso (30 % más o más)']] },
    info: {
      que: 'Cuánto llovió en cada año, comparado con lo normal en ese mismo lugar. El año va de julio a junio: "2024" es de julio de 2023 a junio de 2024, e incluye las lluvias de ese verano.',
      como: 'Los satélites miden el frío de las nubes en el infrarrojo térmico: las nubes de tormenta, más altas y frías, son las que más llueven. Esa estimación se corrige con las mediciones de las estaciones meteorológicas.',
      leer: 'Marrón: llovió menos que lo normal. Azul: llovió más. Compará con "Verdor del pasto" o "Agua por estación" del mismo año: si el pasto o el agua bajan en un año normal o lluvioso, algo más puede estar pasando.',
      cuidado: 'Cada cuadro mide unos 25 km y es el promedio de los datos de 5 km que caen adentro: muestra la tendencia de la zona, no lo que pasó en cada vega. En la Puna hay pocas estaciones, así que los valores son aproximados. Lo normal se calcula con el promedio de 1984 a 2026.',
      fuente: 'CHIRPS (Climate Hazards Center, Universidad de California Santa Bárbara). Procesado por Yaku en Google Earth Engine.'
    }
  },

  // ------------------------------------------------------------ VEGAS
  {
    id: 'verdor',
    grupo: 'vegas',
    nombre: 'Verdor del pasto',
    frase: 'Qué tan verde está la vegetación, año por año (2001–2026)',
    nivel: 1,
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_L3_NDVI_16Day/default/{fecha}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png',
    maxzoom: 9,
    lectura: 'ndvi',
    años: DESDE_2001,
    fechas: { lluvias: '{año}-03-06', seca: '{año}-08-13' },
    opacidad: 0.75,
    leyenda: { degradado: ['#e9dcc0', '#c9cf7f', '#6aae45', '#0f6b2a'], desde: 'Sin verde', hasta: 'Muy verde' },
    info: {
      que: 'Qué tan verde y viva está la vegetación en cada lugar, en marzo (lluvias) o en agosto (seca) de cada año.',
      como: 'La planta sana brilla en una luz que no vemos, el infrarrojo. Cuando se seca, deja de brillar. El índice NDVI compara ese brillo con la luz roja, que la planta usa para crecer.',
      leer: 'Verde: vegetación viva, como las vegas. Amarillo y marrón claro: pasto ralo, la estepa típica de la Puna, o suelo sin plantas. Blanco o sin color: sal, agua o nieve.',
      cuidado: 'Cada cuadrito mide 250 por 250 metros: sirve para ver vegas grandes y cambios entre años, pero no vegas chicas. Para eso vendrá la capa de vegas con Sentinel-2, de 10 metros.',
      fuente: 'MODIS, satélite Terra, NDVI de 16 días. NASA, servicio GIBS.'
    }
  },
  {
    id: 'vegas_3',
    grupo: 'vegas',
    nombre: 'Vegas: verde, seca o sin pasto',
    frase: 'El estado de cada vega con detalle de 10 metros, 2019–2026',
    nivel: 1,
    imagen: { plantilla: 'datos/ee/vegas_{año}_{estacion}.png', limites: ZONA_EE },
    años: AÑOS_EE,
    estaciones: true,
    opacidad: 0.95,
    lectura: 'vega_s2',
    leyenda: { colores: [['#2e8b57', 'Vega verde'], ['#d9a441', 'Vega seca'], ['#b4602a', 'Sin pasto']] },
    info: {
      que: 'Los lugares que fueron vega en algún año desde 2019, pintados según cómo estaban en cada época: vega verde, vega seca o sin pasto.',
      como: 'Índice NDVI con Sentinel-2: la planta sana brilla en el infrarrojo y absorbe la luz roja. Verde: NDVI de 0,35 o más. Seca: entre 0,20 y 0,35. Sin pasto: menos de 0,20.',
      leer: 'Si una vega pasa de verde a seca o a sin pasto de un año a otro, en la misma época, vale la pena ir a ver qué pasó. Compará siempre la misma época: en la seca es normal que las vegas estén más amarillas.',
      cuidado: 'Los cortes entre los tres colores son provisorios: hay que ajustarlos con lo que ven los monitores de la comunidad en el campo. Solo se marcan vegas que alguna vez estuvieron verdes desde 2019.',
      fuente: 'Calculado por Yaku en Google Earth Engine con Sentinel-2 nivel 2A (Copernicus, Agencia Espacial Europea).'
    }
  },

  {
    id: 'vegas_resaltadas',
    grupo: 'vegas',
    nombre: 'Dónde están las vegas',
    frase: 'Las vegas que vuelven a estar verdes año tras año, bien marcadas',
    nivel: 1,
    imagen: { plantilla: 'datos/ee/vegas_resaltadas.png', limites: ZONA_EE },
    opacidad: 1,
    apagaFondo: true, // pone la imagen de fondo en gris y oscura para que las vegas resalten
    leyenda: { colores: [['#3ddc84', 'Vega'], ['#ffd640', 'Borde de la vega']] },
    info: {
      que: 'Dónde están las vegas de la cuenca: los lugares que estuvieron verdes en la mitad o más de las épocas, entre 2019 y 2026.',
      como: 'Se juntaron las 16 imágenes de vegas (8 años, lluvias y seca) hechas con Sentinel-2. Se dejaron solo las vegas que se repiten y se sacaron las manchas sueltas, que suelen ser verde de paso.',
      leer: 'Verde con borde amarillo: una vega. El resto del mapa queda gris a propósito, para que las vegas se vean de un vistazo. Para saber cómo está cada vega este año, elegí «Cómo están este año».',
      cuidado: 'Una vega chica o que se secó hace años puede no aparecer. La lista de vegas hay que completarla con lo que conoce la comunidad.',
      fuente: 'Calculado por Yaku con Sentinel-2 nivel 2A (Copernicus, Agencia Espacial Europea) en Google Earth Engine.'
    }
  },

  // ------------------------------------------------------------ IMÁGENES
  {
    id: 'sentinel',
    grupo: 'imagen',
    nombre: 'Imagen del satélite por año',
    frase: 'Como una foto desde el cielo, sin nubes (2016–2025)',
    nivel: 0,
    url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-{año}_3857/default/g/{z}/{y}/{x}.jpg',
    urlPorAño: { 2016: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg' },
    años: [2016, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
    opacidad: 1,
    leyenda: { texto: 'Colores reales: lo que vería el ojo desde el cielo.' },
    info: {
      que: 'Una imagen de toda la zona para cada año, armada con muchas pasadas del satélite Sentinel-2 de las que se sacaron las nubes.',
      como: 'El satélite no saca fotos: mide cuánta luz rebota en cada color. Esta imagen usa solo el rojo, el verde y el azul, los colores que ve el ojo (color real).',
      leer: 'Blanco: sal. Azul oscuro o negro: agua. Verde: vegetación. Líneas rectas y manchas nuevas: caminos, piletas o perforaciones. Compará años con "Antes y ahora".',
      cuidado: 'Cada imagen mezcla fechas de todo el año, así que no muestra una estación en particular. Cada cuadrito mide 10 por 10 metros.',
      fuente: 'Sentinel-2 cloudless, de EOX IT Services, con datos Copernicus Sentinel modificados (Agencia Espacial Europea). Uso no comercial.'
    }
  },

  // ------------------------------------------------------------ HIELO
  {
    id: 'glaciares',
    guardada: true, // reemplazada por glaciares_jujuy (inventario actualizado ING 2) el 10/12/2026
    grupo: 'hielo',
    nombre: 'Glaciares de escombros',
    frase: '50 glaciares del inventario nacional, entre los 4.500 y los 5.200 metros',
    nivel: 2,
    tipo: 'poligonos',
    datos: GLACIARES, // viene de datos/glaciares.js
    color: '#7fd3e6',
    leyenda: { colores: [['#7fd3e6', 'Glaciar de escombros (tocalo para ver su ficha)']] },
    info: {
      que: 'Los glaciares registrados dentro de la cuenca. Son 50 y todos son glaciares de escombros: suman 1,7 km² y están entre los 4.500 y los 5.200 metros, repartidos en las sierras que rodean la cuenca.',
      como: 'Un glaciar de escombros es hielo cubierto por roca y sedimentos. Desde el satélite casi no se distingue del cerro: el IANIGLA los mapeó a mano con imágenes de alta resolución, mirando la forma de lengua y los surcos que deja el hielo al moverse.',
      leer: 'Guardan agua y la van soltando de a poco, sobre todo en la época seca. En la Puna son una reserva de agua muy importante.',
      cuidado: 'Están protegidos por la Ley de Glaciares (26.639), que prohíbe actividades que los afecten, como la minería o la construcción de obras. El inventario usa imágenes de 2009 a 2013.',
      fuente: 'Inventario Nacional de Glaciares (IANIGLA-CONICET), publicado en GLIMS. Procesado en Google Earth Engine.'
    }
  },
  {
    id: 'glaciares_jujuy',
    grupo: 'hielo',
    nombre: 'Glaciares de Jujuy',
    frase: 'Los 255 glaciares de la provincia, del inventario nacional actualizado',
    nivel: 2,
    tipo: 'poligonos',
    datos: GLACIARES_JUJUY, // viene de datos/glaciares_jujuy.js (herramientas/procesar_glaciares_jujuy.py)
    color: '#7fd3e6',
    leyenda: { colores: [['#7fd3e6', 'Glaciar (tocalo para ver su ficha)']] },
    info: {
      que: 'Todos los glaciares de Jujuy según la actualización del Inventario Nacional de Glaciares: 255, que suman unos 9 km². Casi todos son glaciares de escombros. Están entre los 3.950 y los 5.560 metros, sobre todo en las sierras de Dr. Manuel Belgrano, Humahuaca, Rinconada y Cochinoca. 41 están en la subcuenca de Salinas Grandes.',
      como: 'El IANIGLA los mapeó a mano con imágenes Sentinel-2 de 2020 y 2021, mirando la forma de lengua y los surcos que deja el hielo al moverse. Desde el satélite casi no se distinguen del cerro.',
      leer: 'Son reservas de agua: guardan hielo y lo van soltando de a poco, sobre todo en la época seca. Alimentan vegas, ríos y napas aguas abajo. En el inventario anterior (imágenes de 2008 a 2013) Jujuy tenía 264 glaciares y 9,5 km²; la cuenca, 44.',
      cuidado: 'Están protegidos por la Ley de Glaciares (26.639), que prohíbe actividades que los afecten, como la minería o la construcción de obras. La diferencia entre los dos inventarios mezcla cambios reales con mejores imágenes: no es una medida exacta de cuánto hielo se perdió.',
      fuente: 'Inventario Nacional de Glaciares, actualización Andes Desérticos (IANIGLA-CONICET, Resolución 142/2024), servicio oficial de glaciaresargentinos.gob.ar. Departamentos: FAO GAUL.'
    }
  },
  {
    id: 'nieve',
    grupo: 'hielo',
    nombre: 'Nieve de cada invierno',
    frase: 'Dónde y cuánto tiempo hubo nieve, de junio a septiembre (2001–2026)',
    nivel: 1,
    imagen: { plantilla: 'datos/ee/nieve_{año}.png', limites: ZONA_EE },
    años: DESDE_2001,
    opacidad: 0.9,
    leyenda: { degradado: ['#dbe9f6', '#9ecae1', '#4292c6', '#08519c'], desde: 'Pocos días con nieve', hasta: 'Casi todo el invierno' },
    info: {
      que: 'En qué porcentaje de los días de invierno (junio a septiembre) hubo nieve en cada lugar, año por año.',
      como: 'La nieve, como la sal, devuelve casi toda la luz. Pero en el infrarrojo de onda corta la nieve se oscurece y la sal no: así se distinguen. Ese índice se llama NDSI.',
      leer: 'Más azul: más días con nieve. La nieve que se derrite en primavera alimenta los ríos, las vegas y las napas.',
      cuidado: 'Solo se muestran los lugares con nieve al menos el 10 % de los días. Cada cuadrito mide 500 metros.',
      fuente: 'MODIS (satélite Terra, NASA), producto MOD10A1. Procesado por Yaku en Google Earth Engine.'
    }
  },

  // ------------------------------------------------------------ MINERÍA
  {
    id: 'proyectos_mineros',
    grupo: 'mineria',
    nombre: 'Proyectos y pedimentos mineros',
    frase: 'Esperando datos oficiales verificados',
    proximamente: true,
    info: {
      que: 'Los proyectos mineros y los pedimentos de exploración registrados en la cuenca.',
      cuidado: 'Yaku solo va a mostrar ubicaciones que vengan de fuentes oficiales. Hoy no hay datos descargables: el sistema nacional (SIACAM) solo ofrece un visor. Se pueden pedir con la Ley de Acceso a la Información Pública (27.275) a la Secretaría de Minería de la Nación y a los juzgados de minas de Jujuy y Salta.',
      fuente: 'Pendiente: SIACAM (Secretaría de Minería de la Nación) y catastros mineros de Jujuy y Salta.'
    }
  },
  {
    id: 'pasivos',
    grupo: 'mineria',
    nombre: 'Pasivos ambientales',
    frase: 'Esperando datos oficiales verificados',
    proximamente: true,
    info: {
      que: 'Sitios con residuos o contaminación de actividades mineras pasadas.',
      cuidado: 'No hay un inventario público descargable. Se puede pedir con la Ley 27.275 al SEGEMAR y a la Secretaría de Minería. Las comunidades también pueden registrarlos como puntos de monitoreo.',
      fuente: 'Pendiente: inventarios de SEGEMAR y de la Secretaría de Minería.'
    }
  },
  {
    id: 'piletas',
    grupo: 'mineria',
    nombre: 'Piletas de litio (Olaroz y Cauchari)',
    frase: 'Cómo crecieron las piletas de evaporación, año por año (2012–2026)',
    nivel: 1,
    imagen: { plantilla: 'datos/ee/piletas_{año}.webp', limites: PILETAS_VISTA },
    años: PILETAS_SERIE.años,
    opacidad: 1,
    leyenda: { colores: [['#e0a82e', 'Piletas de evaporación de salmuera']] },
    info: {
      que: 'Las piletas donde las empresas de litio dejan evaporar al sol la salmuera que bombean del salar. Cada año se ve la imagen del satélite de la época seca con las piletas pintadas.',
      como: 'La salmuera es agua: se traga la luz infrarroja de onda corta (SWIR). Por eso el índice de agua MNDWI da positivo en las piletas y negativo en la costra de sal, que brilla en todas las bandas. Se cuenta como pileta el lugar con salmuera en la mitad o más de las pasadas de la época seca, donde antes de los proyectos no había agua.',
      leer: 'Mové el año en la línea de tiempo para ver cómo aparecen y crecen las piletas. Tocá "Ver los números" para saber cuántas hectáreas ocupan y cuánta agua representan.',
      cuidado: 'Las imágenes desde 2017 son de Sentinel-2, con cuadros de 10 metros: se ve cada pileta. Las de 2012 a 2016 son de Landsat, con cuadros de 30 metros, y se ven más borrosas. Las hectáreas se miden siempre con Landsat, igual para todos los años, para poder compararlas: los bordes tienen un error de algunas hectáreas. Una pileta vacía o en cosecha de sal puede no contarse ese año.',
      fuente: 'Imágenes: Sentinel-2 (Copernicus, Agencia Espacial Europea) desde 2017 y Landsat 7 y 8 (USGS/NASA) antes. Hectáreas: Landsat. Procesado por Yaku en Google Earth Engine. Datos de producción y de la salmuera: informes públicos de las empresas.'
    }
  },
  {
    id: 'catastro',
    grupo: 'mineria',
    nombre: 'Derechos mineros (catastro)',
    frase: 'Cateos, solicitudes y minas registradas en la parte jujeña de la cuenca',
    nivel: 2,
    tipo: 'catastro',
    datos: CATASTRO_MINERO, // viene de datos/catastro_minero.js (herramientas/procesar_catastro_minero.py)
    leyenda: { colores: [['#dd2a2a', 'Mina concedida'], ['#f2d22e', 'Solicitud de mina'], ['#40b6d6', 'Cateo (exploración)'], ['#4caf50', 'Cantera'], ['#b0a8b9', 'Otros (servidumbre, reserva, vacante, grupo)']] },
    info: {
      que: 'Los permisos mineros que registra la provincia de Jujuy dentro de la cuenca: cateos (permisos para explorar), solicitudes de mina, minas concedidas, canteras y otros. Tocá uno para ver su ficha.',
      como: 'Son los polígonos del catastro minero oficial de Jujuy, tal como los publica la Secretaría de Minería en su visor. Yaku los cruza con el borde de la cuenca y cuenta cuánta superficie cubren, sin contar dos veces los que se superponen.',
      leer: 'Un derecho minero no es una mina funcionando: muchos son permisos para explorar o pedidos en trámite. Pero muestran dónde hay interés minero y dónde podría haber obras, pozos o caminos nuevos.',
      cuidado: 'Solo cubre la parte jujeña de la cuenca: falta el catastro de Salta. Del titular se muestra solo el nombre de las empresas y organismos; cuando es una persona dice «Persona» y cuando es una comunidad, «Comunidad aborigen». La superficie de la ficha es la declarada en el registro.',
      fuente: 'Catastro minero de la Secretaría de Minería de Jujuy (visor oficial, mineriajujuy.gob.ar/visor-catastro). Procesado por Yaku.'
    }
  },
  {
    id: 'piletas_una',
    grupo: 'mineria',
    nombre: 'Cada pileta (tocala)',
    frase: 'Las piletas de 2026 una por una: tamaño, agua que evapora y litio estimado',
    nivel: 3,
    tipo: 'piletas',
    datos: PILETAS_CADA_UNA, // viene de datos/piletas_cada_una.js
    leyenda: { colores: [['#ffffff', 'Borde de cada pileta (tocala para ver sus números)']] },
    info: {
      que: 'Cada pileta de evaporación de Olaroz y Cauchari–Olaroz, separada de las demás. Al tocar una, Yaku cuenta su tamaño, el agua que se evapora por año y cuánto litio tendría.',
      como: 'En la imagen de Sentinel-2 de 2026 (cuadros de 10 metros) la salmuera se traga el infrarrojo de onda corta y los bordos de tierra no. Así se ve dónde termina una pileta y empieza la otra.',
      leer: 'El tamaño está medido. El agua evaporada se calcula con el tamaño y la evaporación que usa la empresa. La salmuera y el litio son estimados, con una profundidad supuesta.',
      cuidado: 'Una pileta vacía o en cosecha de sal puede faltar o salir más chica. Dos piletas con un bordo muy fino pueden salir juntas. El satélite no ve la profundidad ni cuánto litio hay adentro.',
      fuente: 'Sentinel-2 (Copernicus, Agencia Espacial Europea), procesado por Yaku en Google Earth Engine. Evaporación y litio en la salmuera: informes técnicos públicos de las empresas.'
    }
  },
  {
    id: 'piletas_ir',
    grupo: 'mineria',
    nombre: 'Piletas de litio en infrarrojo',
    frase: 'Las mismas piletas en falso color, año por año (2012–2026)',
    nivel: 0,
    imagen: { plantilla: 'datos/ee/piletas_ir_{año}.webp', limites: PILETAS_VISTA },
    firmas: ['NIR', 'SWIR 1', 'Rojo'],
    años: PILETAS_SERIE.años,
    opacidad: 1,
    leyenda: { colores: [
      ['#2a2ad0', 'Salmuera de las piletas (azul o violeta)'],
      ['#e86ad6', 'Sal mojada (rosa)'],
      ['#f2eef2', 'Sal seca (blanco)'],
      ['#9fc79a', 'Suelo seco']
    ] },
    info: {
      que: 'La zona de las piletas de Olaroz y Cauchari–Olaroz en la época seca de cada año, en infrarrojo y sin pintar nada encima.',
      como: 'Combinación "Vegetación y agua" del Atlas de Óptica Ambiental: Sentinel-2 B8A-B11-B4 desde 2017 y Landsat 5-6-4 antes. La salmuera de las piletas es agua con sal disuelta: se traga el infrarrojo y queda oscura sobre la costra blanca del salar.',
      leer: 'Compará 2013 con 2026 moviendo la línea: los rectángulos azules que aparecen son las piletas.',
      cuidado: 'Desde 2017 es Sentinel-2 (cuadros de 20 metros en el infrarrojo); antes, Landsat (30 metros). Las piletas recién llenadas o con sal cristalizada cambian de color de un año a otro. El color del salar (rosa si está mojado, blanco si está seco) cambia con la lluvia de cada año: solo no alcanza para decir por qué cambió. En 2012 solo había Landsat 7, que tiene rayas sin datos.',
      fuente: 'Sentinel-2 (Copernicus, Agencia Espacial Europea) y Landsat 7 y 8 (USGS/NASA), procesado por Yaku en Google Earth Engine.'
    }
  },
  {
    id: 'cambios_seca',
    guardada: true, // no se muestra en «Todas las capas» (27/11/2026); Yaku la sigue usando por dentro
    grupo: 'mineria',
    nombre: 'Cambios para revisar',
    frase: 'Agua que aparece o desaparece en la época seca (2019–2021 contra 2024–2026)',
    nivel: 1,
    imagen: { plantilla: 'datos/ee/cambios_seca.png', limites: ZONA_EE },
    opacidad: 1,
    lectura: 'cambio_seca',
    leyenda: { colores: [['#e66101', 'Agua nueva en la época seca: revisar'], ['#7b3294', 'Agua de la época seca que ya no está']] },
    info: {
      que: 'Compara la época seca (junio a septiembre) de 2019–2021 con la de 2024–2026. Naranja: lugares donde ahora hay agua en la seca y antes no había. Violeta: lugares donde había agua en la seca y ahora no.',
      como: 'En la época seca de la Puna casi toda el agua natural desaparece. Por eso, el agua que aparece en la seca donde antes no había merece una mirada: puede ser una pileta, un pozo, un canal o una obra. Se usa el mismo método que "Agua por estación".',
      leer: 'Acercate a las manchas naranjas y compará con "Imagen del satélite por año" en "Antes y ahora". Formas rectas o rectangulares suelen ser obras humanas.',
      cuidado: 'No todo cambio es una obra: también puede ser un año más lluvioso, un ojo de agua que se movió o un error del satélite. Es una lista de lugares para ir a ver, no una prueba.',
      fuente: 'Calculado por Yaku en Google Earth Engine con Sentinel-2 nivel 2A (Copernicus, Agencia Espacial Europea).'
    }
  },

  // ------------------------------------------------------------ TERRITORIO
  {
    id: 'cuenca',
    grupo: 'territorio',
    nombre: 'Límite de la cuenca',
    frase: 'Hasta dónde llega el agua que baja a la laguna y la salina',
    nivel: 2,
    tipo: 'linea',
    datos: CUENCA, // viene de datos/cuenca.js
    color: '#ffffff',
    leyenda: { colores: [['#ffffff', 'Límite de la cuenca (línea punteada)']] },
    info: {
      que: 'La línea marca la divisoria de aguas: la lluvia que cae adentro escurre hacia la Laguna de Guayatayoc y Salinas Grandes. La cuenca ocupa unos 17.500 km².',
      leer: 'Todo lo que pasa adentro de la línea (perforaciones, uso del agua, caminos) puede afectar el agua de la laguna, la salina y las vegas.',
      cuidado: 'Es un límite calculado con el relieve a partir de datos satelitales. En los bordes puede tener diferencias con lo que conocen las comunidades.',
      fuente: 'HydroSHEDS / HydroBASINS nivel 7 (WWF), simplificado. Procesado en Google Earth Engine.'
    }
  },
  {
    id: 'territorios',
    grupo: 'territorio',
    nombre: 'Territorios comunitarios',
    frase: 'Solo los que cada comunidad autorizó mostrar',
    nivel: 2,
    tipo: 'territorio',
    datos: TERRITORIOS, // viene de datos/territorios.js (herramientas/procesar_territorios.py)
    color: '#E0A82E',
    leyenda: { colores: [['#E0A82E', 'Territorio comunitario (tocá el borde)']] },
    info: {
      que: 'Los territorios de las comunidades que decidieron mostrarlos. Por ahora: Santuario de Tres Pozos (departamento Cochinoca).',
      como: 'El borde se copió del mapa de la comunidad (mapa rectificado según los límites entre provincias, entre departamentos y el río de las Burras). Ese mapa se ubicó con las líneas de su grilla y con los derechos mineros que tiene dibujados. La superficie que da Yaku difiere menos del 1 % de la del mapa.',
      leer: 'Prendé también los derechos mineros para ver cuánto del territorio está pedido o concedido.',
      cuidado: 'Es una copia de un mapa, no una mensura: el borde puede correrse unos 20 a 50 metros. Los territorios son de las comunidades: solo se muestran con su autorización.',
      fuente: 'Mapa del territorio de la comunidad Santuario de Tres Pozos. Publicado con autorización (diciembre de 2026).'
    }
  },

  // ------------------------------------------------------------ COMUNIDAD
  {
    id: 'puntos',
    guardada: !HAY_PUNTOS_REALES, // los de ejemplo no se muestran en «Todas las capas»; vuelven solos cuando haya registros reales
    grupo: 'comunidad',
    nombre: HAY_PUNTOS_REALES ? 'Puntos de monitoreo' : 'Puntos de monitoreo (ejemplo)',
    frase: HAY_PUNTOS_REALES ? 'Fotos, agua de pozos y observaciones de los monitores' : 'Fotos, agua de pozos y observaciones. Datos inventados de muestra',
    nivel: 2,
    tipo: 'puntos',
    // Los puntos reales vienen de datos/puntos.js (herramientas/importar_kobo.py); si no hay, se muestran ejemplos
    datos: HAY_PUNTOS_REALES ? PUNTOS_COMUNIDAD : PUNTOS_EJEMPLO,
    leyenda: { colores: [['#0b4f8a', 'Agua (salinidad o pozo)'], ['#2e8b57', 'Vega'], ['#d9822b', 'Máquinas u obras']] },
    info: {
      que: 'Lo que registran los monitores de la comunidad en el terreno: fotos, la salinidad del agua (conductividad), el nivel de los pozos y observaciones como máquinas o perforaciones.',
      como: 'Se cargan con el celular usando KoboToolbox o Mapeo, que funcionan sin señal. Cuando hay conexión, los datos se envían.',
      leer: 'Tocá un punto para ver su ficha.',
      cuidado: (HAY_PUNTOS_REALES ? 'Solo se muestran los registros que la comunidad autorizó, con la ubicación corrida unos 500 metros.' : 'ESTOS PUNTOS SON INVENTADOS, solo para mostrar cómo funciona.') + ' Los lugares sensibles, como ojos de agua o sitios sagrados, nunca se publican. La comunidad decide qué se muestra.',
      fuente: 'Monitores comunitarios de la cuenca, con el formulario de Yaku en KoboToolbox.'
    }
  }
];
