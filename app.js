// =====================================================================
// YAKU · Ojos del Territorio
// Este archivo hace funcionar el mapa. Las capas se definen en capas.js.
// =====================================================================

// Cada cuenca (observatorio) tiene su página y su archivo observatorio.js con OBSERVATORIO:
// nombre, zona, región, lugares e inicio. Si falta, se usan los valores de Salinas Grandes.
const OBS = window.OBSERVATORIO || {};
// Zona: la cuenca completa [oeste, sur, este, norte]
const ZONA = OBS.zona || [-66.7, -24.6, -65.25, -22.2];
let fichaNumeros = null; // qué abre «Ver los números» en la opción elegida
// Región: hasta dónde deja moverse el mapa (en Salinas Grandes, toda Jujuy: glaciares y catastro minero)
const REGION = OBS.region || [-67.25, -24.65, -64.15, -21.75];
// Centro de un lugar con nombre ('guayatayoc', 'salinas', ...): primero los del observatorio
const centroDe = (lugar) => (OBS.lugares && OBS.lugares[lugar]) || (typeof HALLAZGOS !== 'undefined' && HALLAZGOS.lugares[lugar]);

// Estado de la página: qué está prendido y qué año se mira
const estado = {
  prendidas: new Set((OBS.inicio && OBS.inicio.capas) || ['sentinel', 'agua_cambio', 'cuenca']),
  año: (OBS.inicio && OBS.inicio.año) || 2025,
  estacion: 'lluvias',
  fondo: 'satelite',
  comparando: false,
  añoA: 2010,
  añoB: 2026,
  posicion: 0.5, // dónde está la línea de "Antes y ahora" (0 a 1)
  leyendaAbierta: window.innerWidth >= 900,
  pregunta: null // la pregunta elegida (ver preguntas.js)
};

// En el artefacto de claude.ai no se pueden cargar mapas de otros servidores.
// Ahí local.js define YAKU_LOCAL con imágenes ya descargadas (ver herramientas/armar_artefacto.py).
const LOCAL = window.YAKU_LOCAL || null;

const NOMBRE_ESTACION = { lluvias: 'lluvias (marzo)', seca: 'seca (agosto)' };
const MES_ESTACION = { lluvias: 'marzo', seca: 'agosto' };
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------
// Ayudas
// ---------------------------------------------------------------------

// Crea un elemento HTML con clase y texto
function el(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}

const capaPorId = (id) => CAPAS.find((c) => c.id === id);
const capasActivas = () => CAPAS.filter((c) => estado.prendidas.has(c.id) && !c.proximamente);
// La foto del satélite de fondo ('sentinel') solo suma años cuando no hay otra capa de datos prendida:
// así la línea de tiempo no aparece en glaciares, concesiones mineras o vegas, que no cambian con el año.
const capasConTiempo = () => {
  const activas = capasActivas();
  const otras = activas.filter((c) => !['sentinel', 'cuenca'].includes(c.id));
  return activas.filter((c) => c.años && (c.id !== 'sentinel' || otras.length === 0 || otras.some((o) => o.años)));
};
const hayEstaciones = () => capasActivas().some((c) => c.fechas || c.estaciones);

// Todos los años disponibles en las capas prendidas, ordenados
function añosDisponibles() {
  const todos = new Set();
  capasConTiempo().forEach((c) => c.años.forEach((a) => todos.add(a)));
  return [...todos].sort((a, b) => a - b);
}

// El año con datos más cercano al pedido
function añoCercano(lista, año) {
  return lista.reduce((mejor, a) => (Math.abs(a - año) < Math.abs(mejor - año) ? a : mejor), lista[0]);
}

// Dirección de las teselas (o de la imagen, en el artefacto) de una capa para un año y una estación
function urlDe(capa, año, estacion = estado.estacion) {
  const a = capa.años ? añoCercano(capa.años, año) : null;
  if (capa.imagen) return capa.imagen.plantilla.replace('{año}', a).replace('{estacion}', estacion);
  if (LOCAL) return LOCAL.capas[capa.id].plantilla.replace('{año}', a).replace('{estacion}', estacion);
  if (!capa.años) return capa.url;
  let url = (capa.urlPorAño && capa.urlPorAño[a]) || capa.url;
  if (capa.fechas) url = url.replace('{fecha}', capa.fechas[estacion].replace('{año}', a));
  return url.replace('{año}', a);
}

// ---------------------------------------------------------------------
// Mapa base
// ---------------------------------------------------------------------

// Las cuatro esquinas de una imagen, en el orden que pide MapLibre
const esquinas = ([o, s, e, n]) => [[o, n], [e, n], [e, s], [o, s]];

function estiloBase() {
  if (LOCAL) {
    return {
      version: 8,
      sources: {
        ...(LOCAL.fondoProvincia ? { 'satelite-provincia': { type: 'image', url: LOCAL.fondoProvincia.url, coordinates: esquinas(LOCAL.fondoProvincia.limites) } } : {}),
        satelite: { type: 'image', url: LOCAL.fondo.url, coordinates: esquinas(LOCAL.fondo.limites) },
        // Más nitidez alrededor de las piletas (mismo mosaico, más cerca)
        ...(LOCAL.fondoDetalle ? { 'satelite-detalle': { type: 'image', url: LOCAL.fondoDetalle.url, coordinates: esquinas(LOCAL.fondoDetalle.limites) } } : {})
      },
      layers: [
        { id: 'fondo-color', type: 'background', paint: { 'background-color': '#d9cdb8' } },
        ...(LOCAL.fondoProvincia ? [{ id: 'fondo-provincia', type: 'raster', source: 'satelite-provincia' }] : []),
        { id: 'fondo-satelite', type: 'raster', source: 'satelite' },
        ...(LOCAL.fondoDetalle ? [{ id: 'fondo-detalle', type: 'raster', source: 'satelite-detalle' }] : []),
        // Marca invisible: las capas de datos se ponen debajo de esta
        { id: 'nombres', type: 'background', paint: { 'background-opacity': 0 } }
      ]
    };
  }
  return {
    version: 8,
    sources: {
      satelite: {
        // Sentinel-2 sin nubes de EOX (licencia libre para uso sin fines de lucro, con atribución)
        type: 'raster', tileSize: 256, maxzoom: 15,
        tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg'],
        attribution: 'Fondo: Sentinel-2 cloudless 2024 de EOX IT Services (datos Copernicus Sentinel modificados)'
      },
      mapa: {
        type: 'raster', tileSize: 256, maxzoom: 19,
        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
        attribution: '© colaboradores de OpenStreetMap'
      },
      nombres: {
        // Nombres de pueblos y límites de Esri, sin clave (CARTO empezó a pedir clave en nov. 2026)
        type: 'raster', tileSize: 256, maxzoom: 13,
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],
        attribution: 'Nombres: Esri, HERE, Garmin, © colaboradores de OpenStreetMap'
      }
    },
    layers: [
      { id: 'fondo-satelite', type: 'raster', source: 'satelite' },
      { id: 'fondo-mapa', type: 'raster', source: 'mapa', layout: { visibility: 'none' } },
      // Las capas de datos se ponen debajo de los nombres de lugares
      { id: 'nombres', type: 'raster', source: 'nombres' }
    ]
  };
}

function crearMapa(contenedor) {
  const mapa = new maplibregl.Map({
    container: contenedor,
    style: estiloBase(),
    bounds: ZONA,
    maxZoom: LOCAL ? 14 : 16,
    maxBounds: LOCAL ? [[REGION[0] - 2.5, REGION[1] - 1], [REGION[2] + 2.5, REGION[3] + 1]] : undefined,
    attributionControl: {
      compact: true,
      // Las imágenes guardadas no traen sus créditos: se escriben acá
      customAttribution: LOCAL ? 'Imágenes: Sentinel-2 cloudless de EOX (Copernicus), JRC Global Surface Water, NASA GIBS' : undefined
    }
  });
  // Mientras baja el mapa, un aviso en lugar de un hueco vacío
  const cargando = el('p', 'cargando-mapa', 'Cargando el mapa…');
  cargando.setAttribute('role', 'status');
  mapa.getContainer().append(cargando);
  mapa.on('load', () => { mapa.arrancado = true; cargando.remove(); }); // ver sincronizar()
  // Créditos plegados en un botón "i" para que no tapen el mapa (se abren al tocarlo)
  mapa.once('load', () => mapa.getContainer().querySelectorAll('.maplibregl-compact-show')
    .forEach((e) => e.classList.remove('maplibregl-compact-show')));
  // En el artefacto no hay nombres de lugares de fondo: se ponen los principales a mano
  if (LOCAL) {
    for (const { texto, lugar } of LOCAL.etiquetas) {
      new maplibregl.Marker({ element: el('span', 'etiqueta-lugar', texto) }).setLngLat(lugar).addTo(mapa);
    }
  }
  mapa.urls = {}; // qué dirección tiene cada capa ahora
  mapa.on('click', 'puntos', (e) => abrirFichaPunto(e.features[0].properties));
  mapa.on('mouseenter', 'puntos', () => (mapa.getCanvas().style.cursor = 'pointer'));
  mapa.on('mouseleave', 'puntos', () => (mapa.getCanvas().style.cursor = ''));
  return mapa;
}

// Pone en el mapa las capas prendidas, para el año pedido
function sincronizar(mapa, año) {
  // Antes de que el mapa termine de arrancar no se pueden poner capas: se espera al evento 'load'.
  // (No se usa isStyleLoaded(): da falso también mientras baja una imagen, y el cambio se perdía.)
  if (!mapa.arrancado) {
    if (!mapa.esperando) {
      mapa.esperando = true;
      mapa.once('load', () => actualizarMapas());
    }
    return;
  }
  if (!LOCAL) {
    mapa.setLayoutProperty('fondo-satelite', 'visibility', estado.fondo === 'satelite' ? 'visible' : 'none');
    mapa.setLayoutProperty('fondo-mapa', 'visibility', estado.fondo === 'mapa' ? 'visible' : 'none');
  }

  const ordenadas = CAPAS.filter((c) => !c.proximamente).sort((a, b) => a.nivel - b.nivel);
  for (const capa of ordenadas) {
    const prendida = estado.prendidas.has(capa.id);
    const existe = !!mapa.getLayer(capa.id);

    if (capa.zonas) { sincronizarZonas(mapa, capa, año, prendida); continue; }

    if (!prendida) {
      for (const id of [capa.id + '-encima', capa.id + '-centro', capa.id + '-borde', capa.id, capa.id + '-fondo', capa.id + '-relleno']) if (mapa.getLayer(id)) mapa.removeLayer(id);
      for (const id of [capa.id + '-centro', capa.id]) if (mapa.getSource(id)) mapa.removeSource(id);
      if (mapa.getLayer(capa.id + '-contorno')) mapa.removeLayer(capa.id + '-contorno');
      if (mapa.getSource(capa.id + '-contorno')) mapa.removeSource(capa.id + '-contorno');
      delete mapa.urls[capa.id];
      continue;
    }

    if (['puntos', 'linea', 'poligonos', 'piletas', 'catastro', 'territorio', 'aguacerro'].includes(capa.tipo)) {
      const agregar = { puntos: agregarPuntos, linea: agregarLinea, poligonos: agregarPoligonos, piletas: agregarPiletas, catastro: agregarCatastro, territorio: agregarTerritorio, aguacerro: agregarAguaCerro }[capa.tipo];
      if (!existe) agregar(mapa, capa);
      // los puntos, líneas y polígonos siempre arriba de las imágenes
      for (const id of [capa.id + '-relleno', capa.id + '-fondo', capa.id, capa.id + '-encima', capa.id + '-borde', capa.id + '-centro']) if (mapa.getLayer(id)) mapa.moveLayer(id);
      // Los bordes de cada pileta son de 2026: en otros años se esconden para no confundir
      if (capa.tipo === 'piletas') {
        const ver = año >= PILETAS_SERIE.años[PILETAS_SERIE.años.length - 1] ? 'visible' : 'none';
        for (const id of [capa.id, capa.id + '-encima', capa.id + '-borde', capa.id + '-centro']) if (mapa.getLayer(id)) mapa.setLayoutProperty(id, 'visibility', ver);
      }
      continue;
    }

    const url = urlDe(capa, año);
    const comoImagen = LOCAL || capa.imagen;
    const fuente = comoImagen
      ? { type: 'image', url, coordinates: esquinas(capa.imagen ? capa.imagen.limites : LOCAL.capas[capa.id].limites) }
      : { type: 'raster', tiles: [url], tileSize: 256, maxzoom: capa.maxzoom || 15 };
    if (!existe) {
      mapa.addSource(capa.id, fuente);
      mapa.addLayer({ id: capa.id, type: 'raster', source: capa.id, paint: { 'raster-opacity': capa.opacidad } }, 'nombres');
    } else if (mapa.urls[capa.id] !== url) {
      if (comoImagen) mapa.getSource(capa.id).updateImage({ url, coordinates: fuente.coordinates });
      else mapa.getSource(capa.id).setTiles([url]);
    }
    mapa.urls[capa.id] = url;
    mapa.moveLayer(capa.id, 'nombres'); // respeta el orden de "nivel"
    // contorno (opcional): borde de las zonas de una imagen, para que se vean con el mapa alejado
    if (capa.contorno) {
      const idc = capa.id + '-contorno';
      if (!mapa.getSource(idc)) {
        mapa.addSource(idc, { type: 'geojson', data: capa.contorno.datos });
        mapa.addLayer({ id: idc, type: 'line', source: idc, paint: {
          'line-color': capa.contorno.color,
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.6, 10, 1.2, 13, 0.8],
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, 1, 11, 0.7, 14, 0.35] } }, 'nombres');
      }
      mapa.moveLayer(idc, 'nombres');
    }
  }
  apagarFondo(mapa);
}

// Imagen del satélite de cada año: varias imágenes por año (toda la cuenca y lugares con más detalle).
// La primera se llama como la capa; las otras, capa-z1, capa-z2… Las de detalle quedan arriba.
function sincronizarZonas(mapa, capa, año, prendida) {
  const a = añoCercano(capa.años, año);
  capa.zonas.forEach((z, k) => {
    const id = k === 0 ? capa.id : `${capa.id}-z${k}`;
    if (!prendida) {
      if (mapa.getLayer(id)) mapa.removeLayer(id);
      if (mapa.getSource(id)) mapa.removeSource(id);
      return;
    }
    const url = z.plantilla.replace('{año}', a);
    const coordinates = esquinas(z.limites);
    if (!mapa.getSource(id)) {
      mapa.addSource(id, { type: 'image', url, coordinates });
      mapa.addLayer({ id, type: 'raster', source: id, paint: { 'raster-opacity': capa.opacidad, 'raster-fade-duration': 0 } }, 'nombres');
    } else if (mapa.urls[id] !== url) {
      mapa.getSource(id).updateImage({ url, coordinates });
    }
    mapa.urls[id] = url;
    mapa.moveLayer(id, 'nombres');
  });
  if (!prendida) delete mapa.urls[capa.id];
}

// Fondo gris y oscuro cuando una capa lo pide (por ejemplo, «Dónde están las vegas»)
function apagarFondo(mapa) {
  const apagar = [...estado.prendidas].some((id) => { const c = capaPorId(id); return c && c.apagaFondo; });
  const zonas = ((capaPorId('sentinel') || {}).zonas || []).map((_, k) => (k === 0 ? 'sentinel' : `sentinel-z${k}`));
  for (const id of [...new Set(['sentinel', ...zonas]), 'fondo-satelite']) {
    if (!mapa.getLayer(id)) continue;
    mapa.setPaintProperty(id, 'raster-saturation', apagar ? -1 : 0);
    mapa.setPaintProperty(id, 'raster-brightness-max', apagar ? 0.45 : 1);
  }
}

// Polígonos chicos (glaciares): relleno, borde y un círculo en el centro para verlos de lejos
function agregarPoligonos(mapa, capa) {
  mapa.addSource(capa.id, { type: 'geojson', data: capa.datos });
  const centros = capa.datos.features.map((f) => {
    const anillo = f.geometry.coordinates[0];
    const c = anillo.reduce(([x, y], [a, b]) => [x + a / anillo.length, y + b / anillo.length], [0, 0]);
    return { type: 'Feature', properties: f.properties, geometry: { type: 'Point', coordinates: c } };
  });
  mapa.addSource(capa.id + '-centro', { type: 'geojson', data: { type: 'FeatureCollection', features: centros } });
  mapa.addLayer({ id: capa.id, type: 'fill', source: capa.id, paint: { 'fill-color': capa.color, 'fill-opacity': 0.55 } });
  mapa.addLayer({ id: capa.id + '-borde', type: 'line', source: capa.id, paint: { 'line-color': '#ffffff', 'line-width': 1.2 } });
  mapa.addLayer({
    id: capa.id + '-centro', type: 'circle', source: capa.id + '-centro', maxzoom: 12,
    paint: { 'circle-radius': 5, 'circle-color': capa.color, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 }
  });
  for (const id of [capa.id, capa.id + '-centro']) {
    mapa.on('click', id, (e) => abrirFichaGlaciar(e.features[0].properties));
    mapa.on('mouseenter', id, () => (mapa.getCanvas().style.cursor = 'pointer'));
    mapa.on('mouseleave', id, () => (mapa.getCanvas().style.cursor = ''));
  }
}

// Catastro minero: cada derecho pintado según su tipo; se toca y abre su ficha
const COLOR_CATASTRO = ['match', ['get', 'tipo'], 'MC', '#dd2a2a', 'MT', '#f2d22e', 'C', '#40b6d6', 'CAN', '#4caf50', '#b0a8b9'];
const ORDEN_CATASTRO = ['match', ['get', 'tipo'], 'MC', 4, 'CAN', 3, 'MT', 2, 'C', 1, 0];
function agregarCatastro(mapa, capa) {
  mapa.addSource(capa.id, { type: 'geojson', data: capa.datos });
  mapa.addLayer({ id: capa.id, type: 'fill', source: capa.id, layout: { 'fill-sort-key': ORDEN_CATASTRO }, paint: { 'fill-color': COLOR_CATASTRO, 'fill-opacity': 0.3 } });
  mapa.addLayer({
    id: capa.id + '-borde', type: 'line', source: capa.id, layout: { 'line-sort-key': ORDEN_CATASTRO },
    paint: { 'line-color': COLOR_CATASTRO, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.6, 13, 2] }
  });
  mapa.on('click', capa.id, (e) => {
    // Si hay varios superpuestos, se elige el de mayor rango (mina antes que cateo)
    const rango = { MC: 4, CAN: 3, MT: 2, C: 1 };
    const f = e.features.slice().sort((a, b) => (rango[b.properties.tipo] || 0) - (rango[a.properties.tipo] || 0))[0];
    abrirFichaCatastro(f.properties, e.features.length);
  });
  mapa.on('mouseenter', capa.id, () => (mapa.getCanvas().style.cursor = 'pointer'));
  mapa.on('mouseleave', capa.id, () => (mapa.getCanvas().style.cursor = ''));
}

function abrirFichaCatastro(p, superpuestos) {
  const capital = (t) => t && t.charAt(0) + t.slice(1).toLowerCase();
  const titular = p.titular;
  const datos = [
    ['Nombre', p.nombre], ['Mineral', capital(p.mineral)], ['Estado', capital(p.estado)],
    ['Superficie', `${Number(p.ha).toLocaleString('es-AR')} ha`], ['Titular', titular],
    ['Expediente', p.expediente], ['Departamento', capital(p.depto)]
  ];
  const que = {
    MC: 'Una mina concedida: la provincia ya le dio al titular el derecho a explotar ese lugar. No quiere decir que esté trabajando hoy.',
    MT: 'Un pedido de mina que todavía se está tramitando.',
    C: 'Un cateo: un permiso para explorar y buscar minerales por un tiempo limitado.',
    CAN: 'Una cantera: extracción de rocas, áridos o sal para construcción o uso común.'
  }[p.tipo] || 'Una concesión o permiso minero registrado en el catastro de la provincia.';
  const partes = [seccion('Qué es', que, 'atlas'), seccionDatos('Esta concesión', datos)];
  if (superpuestos > 1) partes.push(seccion('Ojo', `En este lugar se superponen ${superpuestos} concesiones mineras. Se muestra el de mayor rango.`, 'cuidado'));
  partes.push(seccion('De dónde salen los datos', `Catastro minero de la Secretaría de Minería de Jujuy, revisado el ${CATASTRO_MINERO.resumen.revision.split('-').reverse().join('/')}.`, 'fuente'));
  abrirFicha(p.clase, partes);
}

function abrirFichaCatastroNumeros() {
  const r = CATASTRO_MINERO.resumen;
  abrirFicha('Concesiones mineras en la cuenca', [
    seccion('Cuánto ocupan', `En la parte jujeña de la cuenca hay ${r.cantidad} concesiones y permisos mineros registrados. Sin contar dos veces los que se superponen, cubren unas ${r.ha_cubiertas.toLocaleString('es-AR')} hectáreas: el ${coma(r.porcentaje, 0)} % de la cuenca.`),
    seccion('Por tipo', r.por_tipo.map(([t, n]) => `${t}: ${n}`).join(' · ') + '.'),
    seccion('En trámite', `${r.en_tramite} de los ${r.cantidad} todavía están en trámite.`),
    seccion('Para tener en cuenta', 'Una concesión minera no es una mina funcionando: la mayoría son permisos para explorar o pedidos. Falta la parte salteña de la cuenca.', 'cuidado'),
    seccion('De dónde salen los datos', `Catastro minero de la Secretaría de Minería de Jujuy, revisado el ${r.revision.split('-').reverse().join('/')}. Procesado por Yaku.`, 'fuente')
  ]);
}

// Territorios comunitarios: relleno suave y borde dorado grueso; se toca el borde o el punto del centro
const limitesDe = (fc) => {
  const xy = fc.features.flatMap((f) => f.geometry.coordinates[0]);
  const xs = xy.map((c) => c[0]), ys = xy.map((c) => c[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

function agregarTerritorio(mapa, capa) {
  mapa.addSource(capa.id, { type: 'geojson', data: capa.datos });
  const centros = capa.datos.features.map((f) => {
    const [o, s, e, n] = limitesDe({ features: [f] });
    return { type: 'Feature', properties: f.properties, geometry: { type: 'Point', coordinates: [(o + e) / 2, (s + n) / 2] } };
  });
  mapa.addSource(capa.id + '-centro', { type: 'geojson', data: { type: 'FeatureCollection', features: centros } });
  mapa.addLayer({ id: capa.id + '-relleno', type: 'fill', source: capa.id, paint: { 'fill-color': capa.color, 'fill-opacity': 0.12 } });
  mapa.addLayer({ id: capa.id + '-fondo', type: 'line', source: capa.id, paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-opacity': 0.9 } });
  mapa.addLayer({ id: capa.id, type: 'line', source: capa.id, paint: { 'line-color': capa.color, 'line-width': 3.5 } });
  mapa.addLayer({
    id: capa.id + '-centro', type: 'circle', source: capa.id + '-centro',
    paint: { 'circle-radius': 8, 'circle-color': capa.color, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 3 }
  });
  for (const id of [capa.id, capa.id + '-fondo', capa.id + '-centro']) {
    mapa.on('click', id, (e) => abrirFichaTerritorio(e.features[0].properties));
    mapa.on('mouseenter', id, () => (mapa.getCanvas().style.cursor = 'pointer'));
    mapa.on('mouseleave', id, () => (mapa.getCanvas().style.cursor = ''));
  }
}

function abrirFichaTerritorio(p) {
  const tipos = typeof p.por_tipo === 'string' ? JSON.parse(p.por_tipo) : p.por_tipo;
  const nombres = { MC: 'minas concedidas', MT: 'pedidos de mina', C: 'cateos', GM: 'grupos mineros', CAN: 'canteras', S: 'servidumbres' };
  const lista = Object.entries(tipos).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${n} ${nombres[t] || 'otros'}`).join(', ');
  abrirFicha(p.nombre, [
    seccionDatos('El territorio', [
      ['Comunidad', p.comunidad], ['Superficie', `${Number(p.ha_mapa).toLocaleString('es-AR')} ha (según el mapa de la comunidad)`], ['Límites', p.detalle]
    ]),
    seccion('Concesiones mineras adentro', `${p.derechos} concesiones y permisos mineros tocan este territorio: ${lista}. Entre todos cubren el ${p.porcentaje} % del territorio.`, 'cuidado'),
    seccion('Para tener en cuenta', 'Una concesión minera no es una mina funcionando: es un permiso o un pedido que la provincia registró. El borde del territorio se copió del mapa de la comunidad y puede correrse unos 20 a 50 metros.'),
    seccion('De dónde salen los datos', `Territorio: mapa de la comunidad, publicado con su autorización. Concesiones mineras: catastro minero de la Secretaría de Minería de Jujuy, revisado el ${p.revision_catastro.split('-').reverse().join('/')}.`, 'fuente')
  ]);
}

// Cada pileta de litio por separado: se toca y cuenta su tamaño, el agua que evapora y el litio estimado
function agregarPiletas(mapa, capa) {
  // A cada pileta se le suma el año en que aparece (datos/piletas_historia.js)
  const H = typeof PILETAS_HISTORIA !== 'undefined' ? PILETAS_HISTORIA.piletas : {};
  const datos = { ...capa.datos, features: capa.datos.features.map((f) => ({ ...f, properties: { ...f.properties, desde: H[f.properties.id]?.desde || 9999 } })) };
  mapa.addSource(capa.id, { type: 'geojson', data: datos });
  // Relleno con el color de la época en que aparece la pileta; también sirve para poder tocarla
  const color = ['step', ['get', 'desde'], PERIODOS_PILETAS[0].color];
  for (let i = 1; i < PERIODOS_PILETAS.length; i++) color.push(PERIODOS_PILETAS[i - 1].hasta + 1, PERIODOS_PILETAS[i].color);
  mapa.addLayer({ id: capa.id, type: 'fill', source: capa.id, paint: { 'fill-color': color, 'fill-opacity': 0.55 } });
  // La pileta que está debajo del mouse se ilumina
  mapa.addLayer({
    id: capa.id + '-encima', type: 'fill', source: capa.id, filter: ['==', ['get', 'id'], ''],
    paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.5 }
  });
  mapa.addLayer({
    id: capa.id + '-borde', type: 'line', source: capa.id,
    paint: { 'line-color': '#ffffff', 'line-opacity': 0.8, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 15, 2] }
  });
  // La pileta elegida, con borde blanco grueso
  mapa.addLayer({
    id: capa.id + '-centro', type: 'line', source: capa.id, filter: ['==', ['get', 'id'], mapa.piletaElegida || ''],
    paint: { 'line-color': '#ffffff', 'line-width': 5 }
  });
  if (mapa.piletasListas) return; // los toques se anotan una sola vez
  mapa.piletasListas = true;
  mapa.on('click', capa.id, (e) => {
    const p = e.features[0].properties;
    mapa.piletaElegida = p.id;
    if (mapa.getLayer(capa.id + '-centro')) mapa.setFilter(capa.id + '-centro', ['==', ['get', 'id'], p.id]);
    abrirFichaPileta(p);
  });
  mapa.on('mousemove', capa.id, (e) => {
    mapa.getCanvas().style.cursor = 'pointer';
    if (mapa.getLayer(capa.id + '-encima')) mapa.setFilter(capa.id + '-encima', ['==', ['get', 'id'], e.features[0].properties.id]);
  });
  mapa.on('mouseleave', capa.id, () => {
    mapa.getCanvas().style.cursor = '';
    if (mapa.getLayer(capa.id + '-encima')) mapa.setFilter(capa.id + '-encima', ['==', ['get', 'id'], '']);
  });
}

function agregarLinea(mapa, capa) {
  mapa.addSource(capa.id, { type: 'geojson', data: capa.datos });
  // Sombra oscura debajo: separa la línea del fondo y de los límites de provincias y países
  mapa.addLayer({
    id: capa.id + '-fondo', type: 'line', source: capa.id,
    paint: {
      'line-color': capa.sombra || '#1c0b26', 'line-opacity': capa.sombraOpacidad ?? 0.55, 'line-width': capa.ancho ? ['+', capa.ancho, 2.5] : 6,
      // sombraPunteada: el borde también va cortado, con los mismos largos que la línea (deja ver lo que hay debajo)
      ...(capa.sombraPunteada && typeof capa.ancho === 'number' ? { 'line-dasharray': [3 * capa.ancho / (capa.ancho + 2.5), 2 * capa.ancho / (capa.ancho + 2.5)] } : {})
    }
  });
  // trazo: 'continuo' para ríos; si no, punteada (límites)
  const pintura = { 'line-color': capa.color || '#ffffff', 'line-width': capa.ancho || 3.5 };
  if (capa.trazo !== 'continuo') pintura['line-dasharray'] = [3, 2];
  mapa.addLayer({ id: capa.id, type: 'line', source: capa.id, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: pintura });
}

// Agua en el cerro (Andalgalá): manchas con borde (vegas, nieve, lagunas) o gotas (vertientes).
// Cada lugar se toca y abre su ficha con «Se ve / Qué dicen los papeles / Falta confirmar».
function dibujarGota(mapa) {
  if (mapa.hasImage('gota')) return;
  const t = 44, c = document.createElement('canvas');
  c.width = c.height = t;
  const g = c.getContext('2d');
  g.beginPath();
  g.moveTo(22, 3);
  g.bezierCurveTo(14, 15, 7, 23, 7, 29);
  g.arc(22, 29, 15, Math.PI, 0, true);
  g.bezierCurveTo(37, 23, 30, 15, 22, 3);
  g.closePath();
  g.fillStyle = '#0b4f8a'; g.fill();
  g.lineWidth = 3.5; g.strokeStyle = '#ffffff'; g.stroke();
  mapa.addImage('gota', g.getImageData(0, 0, t, t), { pixelRatio: 2 });
}

function agregarAguaCerro(mapa, capa) {
  mapa.addSource(capa.id, { type: 'geojson', data: capa.datos });
  const puntos = capa.datos.features.some((f) => f.geometry.type === 'Point');
  if (puntos) {
    dibujarGota(mapa);
    mapa.addLayer({ id: capa.id, type: 'symbol', source: capa.id,
      layout: { 'icon-image': 'gota', 'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.8, 14, 1.3], 'icon-anchor': 'bottom', 'icon-allow-overlap': true } });
  } else {
    mapa.addLayer({ id: capa.id, type: 'fill', source: capa.id, paint: { 'fill-color': capa.color, 'fill-opacity': 0.6 } });
    mapa.addLayer({ id: capa.id + '-borde', type: 'line', source: capa.id, paint: { 'line-color': capa.borde || '#ffffff', 'line-width': 2 } });
    // De lejos las manchas son muy chicas: un punto en el centro de cada una, hasta acercarse
    const centros = capa.datos.features.map((f) => {
      const a = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : f.geometry.coordinates[0];
      const c = a.reduce(([x, y], [u, v]) => [x + u / a.length, y + v / a.length], [0, 0]);
      return { type: 'Feature', properties: f.properties, geometry: { type: 'Point', coordinates: c } };
    });
    mapa.addSource(capa.id + '-centro', { type: 'geojson', data: { type: 'FeatureCollection', features: centros } });
    mapa.addLayer({ id: capa.id + '-centro', type: 'circle', source: capa.id + '-centro', maxzoom: 12.5,
      paint: { 'circle-radius': 6, 'circle-color': capa.color, 'circle-stroke-color': capa.borde || '#ffffff', 'circle-stroke-width': 2 } });
  }
  for (const id of [capa.id, capa.id + '-centro']) {
    mapa.on('click', id, (e) => abrirFichaAgua(e.features[0].properties));
    mapa.on('mouseenter', id, () => (mapa.getCanvas().style.cursor = 'pointer'));
    mapa.on('mouseleave', id, () => (mapa.getCanvas().style.cursor = ''));
  }
}

function abrirFichaAgua(p) {
  const partes = [];
  if (p.que) partes.push(seccion('Qué es', p.que, 'atlas'));
  if (p.seVe) partes.push(seccion('● Se ve', p.seVe));
  if (p.papeles) partes.push(seccion('■ Qué dicen los papeles', p.papeles));
  if (p.falta) partes.push(seccion('○ Falta confirmar', p.falta, 'cuidado'));
  if (p.distancia) partes.push(seccion('Distancia a la obra más cercana', p.distancia));
  if (p.fuente) partes.push(seccion('De dónde salen los datos', p.fuente, 'fuente'));
  abrirFicha(p.cartel || p.titulo, partes);
}

function agregarPuntos(mapa, capa) {
  mapa.addSource(capa.id, { type: 'geojson', data: capa.datos });
  mapa.addLayer({
    id: capa.id, type: 'circle', source: capa.id,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 7, 13, 12],
      'circle-color': ['match', ['get', 'tipo'], 'agua', '#0b4f8a', 'vega', '#2e8b57', 'obra', '#d9822b', '#666'],
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 3
    }
  });
}

// ---------------------------------------------------------------------
// Panel de capas
// ---------------------------------------------------------------------

function armarPanel() {
  const lista = $('lista-capas');
  // En el artefacto el fondo es siempre la imagen satelital
  if (LOCAL) document.querySelector('.fondo-elegir').hidden = true;
  for (const grupo of GRUPOS) {
    // Las capas guardadas y las que todavía no tienen datos no se muestran (pedido del equipo, 27/11/2026)
    const capas = CAPAS.filter((c) => c.grupo === grupo.id && !c.guardada && !c.proximamente);
    if (!capas.length) continue;
    const bloque = el('section', 'grupo');
    bloque.append(el('h3', null, grupo.nombre));

    for (const capa of capas) {
      const fila = el('div', 'capa' + (capa.proximamente ? ' proxima' : ''));
      fila.dataset.id = capa.id;

      const interruptor = el('input', 'interruptor');
      interruptor.type = 'checkbox';
      interruptor.id = 'capa-' + capa.id;
      interruptor.disabled = !!capa.proximamente;
      interruptor.checked = estado.prendidas.has(capa.id);
      interruptor.addEventListener('change', () => {
        if (interruptor.checked) estado.prendidas.add(capa.id);
        else estado.prendidas.delete(capa.id);
        marcarPregunta(null); // también saca las paradas
        actualizarTodo();
      });

      const texto = el('label');
      texto.htmlFor = interruptor.id;
      texto.append(el('span', 'nombre', capa.nombre), el('span', 'frase', capa.frase));
      if (capa.proximamente) texto.append(el('span', 'etiqueta-proxima', 'Próximamente'));
      if (capa.borrador) texto.append(el('span', 'etiqueta-borrador', 'Borrador'));

      const info = el('button', 'boton-info', '?');
      info.setAttribute('aria-label', '¿Qué muestra ' + capa.nombre + '?');
      info.addEventListener('click', () => abrirFichaCapa(capa));

      fila.append(interruptor, texto, info);
      bloque.append(fila);
    }
    lista.append(bloque);
  }

  document.querySelectorAll('[data-fondo]').forEach((b) =>
    b.addEventListener('click', () => {
      estado.fondo = b.dataset.fondo;
      document.querySelectorAll('[data-fondo]').forEach((x) => x.classList.toggle('activo', x === b));
      actualizarMapas();
    })
  );

  const panel = $('panel');
  const abrir = (si) => {
    panel.classList.toggle('abierto', si);
    $('abrir-capas').setAttribute('aria-expanded', si);
  };
  $('abrir-capas').addEventListener('click', () => abrir(!panel.classList.contains('abierto')));
  $('cerrar-capas').addEventListener('click', () => abrir(false));
}

function marcarPrendidas() {
  document.querySelectorAll('.capa').forEach((fila) => {
    const prendida = estado.prendidas.has(fila.dataset.id);
    fila.classList.toggle('prendida', prendida);
    fila.querySelector('.interruptor').checked = prendida;
  });
}

// ---------------------------------------------------------------------
// Tarjeta: qué estoy viendo (leyendas)
// ---------------------------------------------------------------------

function textoAño(capa) {
  if (!capa.años) return '';
  const describir = (año) => {
    const a = añoCercano(capa.años, año);
    if (capa.fechas) return MES_ESTACION[estado.estacion] + ' ' + a;
    if (capa.estaciones) return (estado.estacion === 'lluvias' ? 'lluvias ' : 'seca ') + a;
    return String(a);
  };
  return estado.comparando ? describir(estado.añoA) + ' y ' + describir(estado.añoB) : describir(estado.año);
}

function armarTarjeta() {
  const tarjeta = $('tarjeta');
  tarjeta.replaceChildren();
  // La capa de más arriba en el mapa va primero
  const activas = capasActivas().sort((a, b) => b.nivel - a.nivel);
  if (!activas.length) return;

  // Botón para mostrar u ocultar las leyendas (en el celular empiezan cerradas)
  const boton = el('button', 'boton-leyenda', estado.leyendaAbierta ? 'Ocultar leyenda' : 'Ver leyenda (' + activas.length + ')');
  boton.setAttribute('aria-expanded', estado.leyendaAbierta);
  boton.addEventListener('click', () => {
    estado.leyendaAbierta = !estado.leyendaAbierta;
    armarTarjeta();
  });
  tarjeta.append(boton);
  if (!estado.leyendaAbierta) return;

  for (const capa of activas) {
    const caja = el('div', 'leyenda');
    const titulo = el('h4', null, capa.nombre);
    const año = textoAño(capa);
    if (año) titulo.append(el('small', null, año));
    caja.append(titulo);

    const ley = capa.leyenda || {};
    if (ley.colores) {
      const ul = el('ul');
      for (const [color, texto] of ley.colores) {
        const li = el('li');
        const muestra = el('span', 'muestra' + (capa.tipo === 'puntos' ? ' punto' : capa.tipo === 'linea' ? ' trazo' : ''));
        muestra.style.background = color;
        if (capa.tipo === 'linea') muestra.style.borderTopColor = color; // la línea punteada, con su color
        li.append(muestra, texto);
        ul.append(li);
      }
      caja.append(ul);
    }
    if (ley.degradado || ley.imagen) {
      if (ley.imagen) {
        const img = el('img', 'degradado-img');
        img.src = ley.imagen;
        img.alt = '';
        caja.append(img);
      } else {
        const barra = el('div', 'degradado');
        barra.style.background = `linear-gradient(90deg, ${ley.degradado.join(', ')})`;
        caja.append(barra);
      }
      const extremos = el('div', 'extremos-leyenda');
      extremos.append(el('span', null, ley.desde), el('span', null, ley.hasta));
      caja.append(extremos);
    }
    if (ley.texto) caja.append(el('p', 'texto', ley.texto));
    if (capa.años && !estado.comparando && !capa.años.includes(estado.año)) {
      caja.append(el('p', 'aviso', 'No hay imagen de ' + estado.año + '. Se muestra el año más cercano.'));
    }
    tarjeta.append(caja);
  }
}

// ---------------------------------------------------------------------
// Línea de tiempo
// ---------------------------------------------------------------------

let reloj = null;

function armarTiempo() {
  const deslizador = $('ano');
  deslizador.addEventListener('input', () => {
    pararPlay();
    estado.año = Number(deslizador.value);
    actualizarTodo();
  });

  document.querySelectorAll('[data-estacion]').forEach((b) =>
    b.addEventListener('click', () => {
      estado.estacion = b.dataset.estacion;
      document.querySelectorAll('[data-estacion]').forEach((x) => x.classList.toggle('activo', x === b));
      actualizarTodo();
    })
  );

  $('play').addEventListener('click', () => (reloj ? pararPlay() : arrancarPlay()));
  $('chip-tiempo').addEventListener('click', () => verTiempo(true));
  $('tiempo-ocultar').addEventListener('click', () => verTiempo(false));

  $('boton-comparar').addEventListener('click', () => {
    pararPlay();
    estado.comparando = !estado.comparando;
    actualizarTodo();
  });
  $('ano-a').addEventListener('change', (e) => { estado.añoA = Number(e.target.value); actualizarTodo(); });
  $('ano-b').addEventListener('change', (e) => { estado.añoB = Number(e.target.value); actualizarTodo(); });
}

function arrancarPlay() {
  const años = añosDisponibles();
  if (años.length < 2) return;
  $('play').classList.add('andando');
  reloj = setInterval(() => {
    const i = años.indexOf(añoCercano(años, estado.año));
    estado.año = años[(i + 1) % años.length];
    actualizarTodo();
  }, 1500);
}

function pararPlay() {
  clearInterval(reloj);
  reloj = null;
  $('play').classList.remove('andando');
}

function actualizarTiempo() {
  const años = añosDisponibles();
  const hayTiempo = años.length > 0;
  $('tiempo').classList.toggle('quieto', !hayTiempo);
  $('sin-tiempo').hidden = hayTiempo;
  // Botones para abrir la línea de tiempo en el celular
  $('chip-tiempo').hidden = !hayTiempo;
  $('respuesta-tiempo').hidden = !hayTiempo;
  if (hayTiempo) {
    $('chip-tiempo-texto').textContent = estado.comparando
      ? `${añoCercano(años, estado.añoA)} y ${añoCercano(años, estado.añoB)}`
      : `${añoCercano(años, estado.año)}${hayEstaciones() ? ' · ' + estado.estacion : ''}`;
  }
  if (!hayTiempo) {
    verTiempo(false);
    pararPlay();
    estado.comparando = false;
    return;
  }

  // Ajustar los años a los que existen
  estado.año = añoCercano(años, estado.año);
  estado.añoA = añoCercano(años, estado.añoA);
  estado.añoB = añoCercano(años, estado.añoB);

  const deslizador = $('ano');
  deslizador.min = años[0];
  deslizador.max = años[años.length - 1];
  deslizador.value = estado.año;
  $('ano-min').textContent = años[0];
  $('ano-max').textContent = años[años.length - 1];

  const texto = $('ano-texto');
  texto.textContent = estado.año;
  if (hayEstaciones()) texto.append(el('small', null, 'época de ' + NOMBRE_ESTACION[estado.estacion]));

  $('estacion').hidden = !hayEstaciones();

  // Modo "Antes y ahora"
  $('boton-comparar').setAttribute('aria-pressed', estado.comparando);
  $('comparar-elegir').hidden = !estado.comparando;
  document.querySelector('.tiempo-fila').hidden = estado.comparando;
  for (const [id, valor] of [['ano-a', estado.añoA], ['ano-b', estado.añoB]]) {
    const select = $(id);
    select.replaceChildren(...años.map((a) => {
      const o = el('option', null, a);
      o.value = a;
      return o;
    }));
    select.value = valor;
  }
}

// ---------------------------------------------------------------------
// Antes y ahora: dos mapas, uno encima del otro, cortados por una línea
// ---------------------------------------------------------------------

let mapaA, mapaB;

function enlazar(a, b) {
  let moviendo = false;
  // El mapa de la derecha (b) solo mueve al principal cuando la persona lo arrastra: si no, al acomodarse
  // (resize, ocultarse) frenaba los viajes del mapa principal a la cuenca o a Jujuy (arreglado 10/12/2026).
  const seguir = (desde, hacia) => (e) => {
    if (moviendo || !(estado.comparando || estado.fotosEnMapa)) return; // fotosEnMapa: antes y hoy de Andalgalá (seguimiento.js)
    if (desde === b && !e.originalEvent) return;
    moviendo = true;
    hacia.jumpTo({ center: desde.getCenter(), zoom: desde.getZoom(), bearing: desde.getBearing(), pitch: desde.getPitch() });
    moviendo = false;
  };
  a.on('move', seguir(a, b));
  b.on('move', seguir(b, a));
}

function ubicarLinea() {
  const ancho = $('mapas').clientWidth;
  const x = Math.round(ancho * estado.posicion);
  $('comparar-linea').style.left = x + 'px';
  $('mapa-b').style.clipPath = `inset(0 0 0 ${x}px)`;
}

function armarComparar() {
  const manija = $('comparar-manija');
  manija.addEventListener('pointerdown', (e) => {
    manija.setPointerCapture(e.pointerId);
    const mover = (ev) => {
      const caja = $('mapas').getBoundingClientRect();
      estado.posicion = Math.min(0.95, Math.max(0.05, (ev.clientX - caja.left) / caja.width));
      ubicarLinea();
    };
    const soltar = () => {
      manija.removeEventListener('pointermove', mover);
      manija.removeEventListener('pointerup', soltar);
    };
    manija.addEventListener('pointermove', mover);
    manija.addEventListener('pointerup', soltar);
  });
  window.addEventListener('resize', ubicarLinea);
}

function actualizarMapas() {
  const comparar = estado.comparando;
  $('mapa-b').hidden = !comparar && !estado.fotosEnMapa;
  $('comparar-linea').hidden = !comparar && !estado.fotosEnMapa;

  if (comparar) {
    if (!mapaB) {
      mapaB = crearMapa('mapa-b');
      mapaB.jumpTo({ center: mapaA.getCenter(), zoom: mapaA.getZoom() });
      enlazar(mapaA, mapaB);
    }
    mapaB.resize();
    mapaB.jumpTo({ center: mapaA.getCenter(), zoom: mapaA.getZoom(), bearing: mapaA.getBearing(), pitch: mapaA.getPitch() });
    ubicarLinea();
    $('etiqueta-a').textContent = 'Antes: ' + estado.añoA;
    $('etiqueta-b').textContent = 'Ahora: ' + estado.añoB;
    sincronizar(mapaA, estado.añoA);
    sincronizar(mapaB, estado.añoB);
  } else {
    sincronizar(mapaA, estado.año);
  }
}

// ---------------------------------------------------------------------
// Fichas: "¿Qué muestra?" y puntos de la comunidad
// ---------------------------------------------------------------------

function abrirFicha(titulo, partes) {
  $('ficha-titulo').textContent = titulo;
  $('ficha-cuerpo').replaceChildren(...partes);
  if (!$('ficha').open) $('ficha').showModal();
  $('ficha-cuerpo').scrollTop = 0; // cada ficha nueva empieza arriba
  $('ficha').scrollTop = 0;
}

// Una sección con datos en filas (nombre: valor)
function seccionDatos(titulo, pares) {
  const caja = el('div');
  const lista = el('dl', 'datos');
  for (const [nombre, valor] of pares) if (valor) lista.append(el('dt', null, nombre), el('dd', null, String(valor)));
  caja.append(el('h3', null, titulo), lista);
  return caja;
}

function seccion(titulo, texto, clase) {
  const caja = el('div');
  caja.append(el('h3', null, titulo), el('p', clase, texto));
  return caja;
}

// Firmas espectrales del Atlas de Óptica Ambiental (Tema 4): cuánta luz devuelve cada cosa en cada banda.
// Agua, vegetación y suelo: píxeles medidos en el taller con Sentinel-2. Sal seca: aproximada (albedo ~0,85).
const FIRMAS = [
  { nombre: 'Agua', color: '#1f4fa8', valores: [0.017, 0.030, 0.009, 0.005, 0.004, 0.003] },
  { nombre: 'Vegetación', color: '#2e8b57', valores: [0.013, 0.030, 0.019, 0.240, 0.135, 0.062] },
  { nombre: 'Suelo seco', color: '#b4602a', valores: [0.050, 0.070, 0.102, 0.148, 0.211, 0.196] },
  { nombre: 'Sal seca (aprox.)', color: '#8a8a8a', valores: [0.80, 0.82, 0.83, 0.82, 0.78, 0.72], punteada: true }
];
const BANDAS_FIRMA = ['Azul', 'Verde', 'Rojo', 'NIR', 'SWIR 1', 'SWIR 2'];

function graficoFirmas(usadas) {
  const caja = el('figure', 'grafico');
  caja.append(el('div', 'grafico-leyenda', 'Cuánta luz devuelve cada cosa (de 0 a 1). Las bandas marcadas son las que usa esta imagen.'));
  const W = 340, H = 190, m = { izq: 34, der: 10, arr: 10, aba: 28 };
  const paso = (W - m.izq - m.der) / (BANDAS_FIRMA.length - 1);
  const x = (i) => m.izq + i * paso;
  const y = (v) => H - m.aba - Math.sqrt(v) * (H - m.arr - m.aba); // raíz: así el agua, casi en cero, también se ve
  const dibujo = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Firmas espectrales del agua, la vegetación, el suelo y la sal' });
  BANDAS_FIRMA.forEach((b, i) => {
    if (usadas.includes(b)) dibujo.append(svg('rect', { x: x(i) - 13, y: m.arr, width: 26, height: H - m.arr - m.aba, fill: '#e0a82e', opacity: 0.18, rx: 4 }));
    dibujo.append(svg('text', { x: x(i), y: H - 9, class: 'eje', 'text-anchor': 'middle' }, b));
  });
  for (const v of [0, 0.05, 0.2, 0.5, 1]) {
    dibujo.append(svg('line', { x1: m.izq, x2: W - m.der, y1: y(v), y2: y(v), class: 'grilla' }));
    dibujo.append(svg('text', { x: m.izq - 5, y: y(v) + 4, class: 'eje', 'text-anchor': 'end' }, String(v).replace('.', ',')));
  }
  for (const f of FIRMAS) {
    const puntos = f.valores.map((v, i) => `${x(i)},${y(v)}`).join(' ');
    const linea = svg('polyline', { points: puntos, fill: 'none', stroke: f.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    if (f.punteada) linea.setAttribute('stroke-dasharray', '5 4');
    dibujo.append(linea);
    f.valores.forEach((v, i) => dibujo.append(svg('circle', { cx: x(i), cy: y(v), r: 2.8, fill: f.color })));
  }
  caja.append(dibujo);
  const leyenda = el('ul', 'leyenda-mini');
  for (const f of FIRMAS) {
    const li = el('li');
    const muestra = el('span', 'muestra');
    muestra.style.background = f.color;
    li.append(muestra, el('span', null, f.nombre));
    leyenda.append(li);
  }
  caja.append(leyenda);
  caja.append(el('p', 'fuente', 'Agua, vegetación y suelo: valores medidos con Sentinel-2 en el Taller de Óptica Ambiental (FCA UNJu, 2026). Sal: valor aproximado. Para recordar: el agua cae, la vegetación salta, el suelo sube.'));
  return caja;
}

function abrirFichaCapa(capa, esteLugar) {
  const i = capa.info || {};
  const partes = [];
  if (capa.proximamente) partes.push(seccion('Estado', 'Esta capa todavía no tiene datos. Está en preparación.', 'cuidado'));
  if (esteLugar) partes.push(seccion('Este lugar', esteLugar));
  if (i.cartel) partes.push(el('p', 'cartel-ficha', i.cartel));
  // Fichas con las marcas de siempre: ● Se ve · ■ Qué dicen los papeles · ○ Falta confirmar
  if (i.seVe) partes.push(seccion('● Se ve', i.seVe));
  if (i.papeles) partes.push(seccion('■ Qué dicen los papeles', i.papeles));
  if (i.falta) partes.push(seccion('○ Falta confirmar', i.falta, 'cuidado'));
  if (i.que) partes.push(seccion('Qué muestra', i.que));
  if (i.como) partes.push(seccion('Cómo lo ve el satélite', i.como, 'atlas'));
  if (capa.firmas) partes.push(graficoFirmas(capa.firmas));
  if (i.leer) partes.push(seccion('Cómo leerla', i.leer));
  if (capa.años) {
    let años = 'De ' + capa.años[0] + ' a ' + capa.años[capa.años.length - 1] + '.';
    if (capa.fechas) años += ' Se puede elegir época de lluvias (marzo) o seca (agosto).';
    partes.push(seccion('Años', años));
  }
  if (i.cuidado) partes.push(seccion('Para tener en cuenta', i.cuidado, 'cuidado'));
  if (i.comoLoSabemos) partes.push(seccionLista('Cómo lo sabemos', i.comoLoSabemos));
  if (i.fuente) partes.push(seccion('De dónde salen los datos', i.fuente, 'fuente'));
  abrirFicha(capa.nombre, partes);
}

function abrirFichaGlaciar(p) {
  const escombros = String(p.tipo).startsWith('Glaciar de escombros');
  const donde = p.depto ? ` Departamento: ${p.depto}.` + (p.en_cuenca === true || p.en_cuenca === 'true' ? ' Está dentro de la cuenca de Salinas Grandes y Guayatayoc.' : p.subcuenca ? ` Cuenca: ${p.subcuenca}.` : '')
    : p.subcuenca ? ` Subcuenca del inventario: ${p.subcuenca} (${p.provincia}).` : '';
  const alturas = p.alt_min && p.alt_max ? `, entre los ${Number(p.alt_min).toLocaleString('es-AR')} y los ${Number(p.alt_max).toLocaleString('es-AR')} metros de altura` : '';
  abrirFicha(p.tipo, [
    seccion('Qué es', escombros
      ? 'Hielo cubierto por roca y sedimentos que se mueve muy despacio cuesta abajo. Guarda agua y la va soltando de a poco, sobre todo en la época seca.'
      : 'Hielo o nieve que dura de un año a otro. Guarda agua y la va soltando de a poco, sobre todo en la época seca.', 'atlas'),
    seccion('Este glaciar', `Ocupa unas ${coma(p.km2 * 100, 1)} hectáreas${alturas}. Mapeado con una imagen de ${p.fecha}.${donde}`),
    seccion('Protección', OBS.textoProteccionGlaciares || 'Los glaciares y el ambiente periglacial están protegidos por la Ley de Glaciares (26.639).', 'cuidado'),
    seccion('De dónde salen los datos', p.inventario === 'ING 1'
      ? 'Inventario Nacional de Glaciares, primer inventario (IANIGLA-CONICET).'
      : 'Inventario Nacional de Glaciares, actualización 2024 (IANIGLA-CONICET).', 'fuente')
  ]);
}

function abrirFichaPunto(p) {
  const partes = p.ejemplo ? [el('span', 'ejemplo', 'Dato de ejemplo, inventado')] : [];
  partes.push(seccion('Fecha', p.fecha));
  partes.push(seccion('Qué se midió', p.dato, 'dato'));
  partes.push(seccion('Qué quiere decir', p.explica, 'atlas'));
  partes.push(seccion('Quién lo registró', p.monitor, 'fuente'));
  abrirFicha(p.titulo, partes);
}

// ---------------------------------------------------------------------
// Piletas de litio: superficie medida por Yaku (datos/piletas.js) y datos
// públicos de las empresas (datos/piletas_datos.js). Todo es aproximado.
// ---------------------------------------------------------------------

const LITIO_EN_CARBONATO = 0.1879; // 1 tonelada de carbonato de litio tiene 188 kg de litio
const miles = (n) => Math.round(n).toLocaleString('es-AR');
const millones = (n) => (n >= 1e9 ? coma(n / 1e9, 1) + ' mil millones' : miles(n / 1e6) + ' millones');

// Metros cúbicos de salmuera que hay que bombear para producir esas toneladas de carbonato
function salmueraBombeada(toneladas, litioMgL, recuperacion) {
  const kgLitio = toneladas * 1000 * LITIO_EN_CARBONATO;
  return kgLitio / ((litioMgL / 1000) * recuperacion); // mg/L = g/m³; /1000 = kg/m³
}

function graficoPiletas() {
  const caja = el('figure', 'grafico');
  caja.append(el('div', 'grafico-leyenda', 'Hectáreas de piletas cada año'));
  const { años, olaroz, cauchari } = PILETAS_SERIE;
  const W = 340, H = 160, m = { izq: 40, der: 8, arr: 10, aba: 24 };
  const total = años.map((_, i) => olaroz[i] + cauchari[i]);
  const techo = Math.ceil(Math.max(...total) / 500) * 500 || 500;
  const paso = (W - m.izq - m.der) / años.length;
  const y = (v) => H - m.aba - (v / techo) * (H - m.arr - m.aba);
  const dibujo = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Hectáreas de piletas cada año' });
  for (let v = 0; v <= techo; v += techo / 4) {
    dibujo.append(svg('line', { x1: m.izq, x2: W - m.der, y1: y(v), y2: y(v), class: 'grilla' }));
    dibujo.append(svg('text', { x: m.izq - 6, y: y(v) + 4, class: 'eje', 'text-anchor': 'end' }, miles(v)));
  }
  años.forEach((a, i) => {
    const x = m.izq + i * paso + 1, ancho = Math.max(1, paso - 2);
    dibujo.append(svg('rect', { x, y: y(olaroz[i]), width: ancho, height: H - m.aba - y(olaroz[i]), fill: '#b4602a', rx: 1.5 }));
    dibujo.append(svg('rect', { x, y: y(total[i]), width: ancho, height: y(olaroz[i]) - y(total[i]), fill: '#e0a82e', rx: 1.5 }));
    if (i === 0 || i === años.length - 1 || (a % 5 === 0 && años.length - 1 - i > 1)) {
      dibujo.append(svg('text', { x: x + ancho / 2, y: H - 6, class: 'eje', 'text-anchor': 'middle' }, a));
    }
  });
  caja.append(dibujo);
  const leyenda = el('ul', 'leyenda-mini');
  for (const [color, nombre] of [['#b4602a', 'Olaroz'], ['#e0a82e', 'Cauchari–Olaroz']]) {
    const li = el('li');
    const muestra = el('span', 'muestra');
    muestra.style.background = color;
    li.append(muestra, el('span', null, nombre));
    leyenda.append(li);
  }
  caja.append(leyenda);
  return caja;
}

// Litio, vegas y lluvia año por año (Olaroz y Cauchari): cuatro franjas con los mismos años, una abajo de otra.
// No se mezclan escalas en un mismo dibujo: cada franja tiene la suya. Muestra los datos, no causas.
function serieLitio() {
  const L = LITIO_VEGAS, S = PILETAS_SERIE, C = PROYECTOS_LITIO.cauchari;
  return L.años.map((a, i) => {
    const k = S.años.indexOf(a);
    const parcial = C.produccionParcial && C.produccionParcial.año === a;
    return {
      año: a,
      lluvia: L.lluvia[i],
      cerca: L.cerca[i],
      lejos: L.lejos[i],
      piletas: k >= 0 ? S.olaroz[k] + S.cauchari[k] : (a < S.años[0] ? 0 : null),
      produccion: C.produccion[a] != null ? C.produccion[a] : (parcial ? C.produccionParcial.toneladas : (a < 2023 ? 0 : null)),
      parcial
    };
  });
}

function graficoLitioVegas() {
  const filas = serieLitio();
  const caja = el('figure', 'grafico');
  const W = 340, izq = 40, der = 8, alto = 64, sep = 22;
  const franjas = [
    { titulo: 'Lluvia del año (mm)', clave: 'lluvia', tipo: 'barra', color: 'var(--agua)' },
    { titulo: 'Verdor de las vegas en lluvias (NDVI)', clave: ['cerca', 'lejos'], tipo: 'linea' },
    { titulo: 'Hectáreas de piletas', clave: 'piletas', tipo: 'barra', color: 'var(--oro)' },
    { titulo: 'Producción de Cauchari–Olaroz (toneladas)', clave: 'produccion', tipo: 'barra', color: 'var(--tierra)' }
  ];
  const H = franjas.length * (alto + sep) + 20;
  const paso = (W - izq - der) / filas.length;
  const dibujo = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Lluvia, verdor de las vegas, piletas y producción de litio, año por año' });
  franjas.forEach((f, n) => {
    const arriba = n * (alto + sep) + 14;
    const claves = [].concat(f.clave);
    const valores = filas.flatMap((r) => claves.map((c) => r[c])).filter((v) => v != null);
    const minimo = f.tipo === 'linea' ? Math.floor(Math.min(...valores) * 20) / 20 : 0;
    const maximo = f.tipo === 'linea' ? Math.ceil(Math.max(...valores) * 20) / 20 : (Math.max(...valores) || 1);
    const y = (v) => arriba + alto - ((v - minimo) / (maximo - minimo || 1)) * alto;
    dibujo.append(svg('text', { x: izq, y: arriba - 4, class: 'eje titulo-franja' }, f.titulo));
    for (const v of [minimo, maximo]) {
      dibujo.append(svg('line', { x1: izq, x2: W - der, y1: y(v), y2: y(v), class: 'grilla' }));
      dibujo.append(svg('text', { x: izq - 5, y: y(v) + 4, class: 'eje', 'text-anchor': 'end' },
        f.tipo === 'linea' ? coma(v, 2) : (v >= 1000 ? miles(v / 1000) + ' mil' : miles(v))));
    }
    if (f.tipo === 'barra') {
      filas.forEach((r, i) => {
        if (r[f.clave] == null || r[f.clave] === 0) return;
        const barra = svg('rect', { x: izq + i * paso + 1, y: y(r[f.clave]), width: Math.max(1, paso - 2), height: arriba + alto - y(r[f.clave]), fill: f.color, rx: 1.5 });
        if (r.parcial && f.clave === 'produccion') barra.setAttribute('fill-opacity', '0.45');
        barra.append(svg('title', {}, `${r.año}: ${miles(r[f.clave])}${r.parcial && f.clave === 'produccion' ? ' (hasta ' + PROYECTOS_LITIO.cauchari.produccionParcial.hasta + ')' : ''}`));
        dibujo.append(barra);
      });
    } else {
      for (const [c, color, rayas] of [['lejos', 'var(--pasto)', null], ['cerca', 'var(--tierra)', null]]) {
        let d = '';
        filas.forEach((r, i) => {
          if (r[c] == null) return;
          d += `${d && filas[i - 1] && filas[i - 1][c] != null ? 'L' : 'M'}${(izq + i * paso + paso / 2).toFixed(1)},${y(r[c]).toFixed(1)}`;
        });
        const linea = svg('path', { d, class: 'serie', stroke: color });
        if (rayas) linea.setAttribute('stroke-dasharray', rayas);
        dibujo.append(linea);
      }
    }
  });
  // Años abajo, y una línea fina donde aparecen las primeras piletas
  const primera = filas.findIndex((r) => r.piletas >= 50);
  if (primera >= 0) {
    const x = izq + primera * paso;
    dibujo.append(svg('line', { x1: x, x2: x, y1: 10, y2: H - 18, class: 'marca-piletas' }));
  }
  filas.forEach((r, i) => {
    if (i === 0 || i === filas.length - 1 || (r.año % 5 === 0 && filas.length - 1 - i > 1)) {
      dibujo.append(svg('text', { x: izq + i * paso + paso / 2, y: H - 4, class: 'eje', 'text-anchor': 'middle' }, r.año));
    }
  });
  caja.append(dibujo);
  const leyenda = el('ul', 'leyenda-mini');
  const L = LITIO_VEGAS;
  for (const [color, nombre] of [['var(--tierra)', `Vegas cercanas (hasta ${L.cerca_km} km de las piletas)`], ['var(--pasto)', `Vegas lejanas (${L.lejos_km[0]} a ${L.lejos_km[1]} km)`]]) {
    const li = el('li');
    const muestra = el('span', 'muestra');
    muestra.style.background = color;
    li.append(muestra, el('span', null, nombre));
    leyenda.append(li);
  }
  caja.append(leyenda);
  const boton = el('button', 'boton-secundario', 'Bajar estos datos (tabla)');
  boton.type = 'button';
  boton.addEventListener('click', bajarTablaLitio);
  caja.append(boton);
  return caja;
}

// Diferencia de verdor entre vegas cercanas y lejanas, antes y después de las piletas, dicha con palabras
function lecturaLitioVegas() {
  const L = LITIO_VEGAS;
  const dif = (desde, hasta) => {
    const v = L.años.map((a, i) => (a >= desde && a <= hasta && L.cerca[i] != null && L.lejos[i] != null ? L.cerca[i] - L.lejos[i] : null)).filter((x) => x != null);
    return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null;
  };
  const antes = dif(2000, 2011), despues = dif(2019, L.años[L.años.length - 1]);
  if (antes == null || despues == null) return 'Faltan datos para comparar.';
  const cambio = despues - antes;
  const lectura = Math.abs(cambio) < 0.02
    ? 'La diferencia casi no cambió: en estos datos no aparece una señal de que las vegas cercanas se estén secando más que las lejanas.'
    : cambio < 0
      ? 'Las cercanas se separaron hacia abajo: es una señal para ir a mirar en el terreno, no una prueba de la causa.'
      : 'Las cercanas se acercaron a las lejanas: en estos datos no aparece una señal de que se estén secando más.';
  return `Las vegas cercanas y las lejanas suben y bajan juntas casi todos los años. Antes de las piletas (2000–2011) las cercanas tenían en promedio ${coma(Math.abs(antes), 2)} ${antes < 0 ? 'menos' : 'más'} de verdor que las lejanas; desde 2019, ${coma(Math.abs(despues), 2)} ${despues < 0 ? 'menos' : 'más'}. ${lectura}`;
}

// Los mismos datos en una tabla (CSV) que se abre con Excel o con la planilla de Google
function bajarTablaLitio() {
  const C = PROYECTOS_LITIO.cauchari;
  const enc = ['año', 'lluvia_mm', 'verdor_vegas_cercanas_ndvi', 'verdor_vegas_lejanas_ndvi', 'piletas_ha', 'produccion_cauchari_olaroz_t', 'nota'];
  const lineas = [enc.join(';')];
  for (const r of serieLitio()) {
    const n = (v, d) => (v == null ? '' : String(d != null ? v.toFixed(d) : v).replace('.', ','));
    lineas.push([r.año, n(r.lluvia), n(r.cerca, 3), n(r.lejos, 3), n(r.piletas), n(r.produccion),
      r.parcial ? `producción hasta ${C.produccionParcial.hasta}` : (C.produccionVerificada && C.produccion[r.año] != null && !C.produccionVerificada[r.año] ? 'producción sin verificar' : '')].join(';'));
  }
  lineas.push('');
  lineas.push('Fuentes: lluvia CHIRPS (UCSB), año de julio a junio; verdor NDVI de enero a abril con Landsat 5, 7, 8 y 9 (30 m), en vegas que ya existían en 2000–2011; piletas medidas por Yaku con Landsat; producción informada por la empresa. Procesado por Yaku (Fundación Puna). Los datos no prueban causas.');
  const blob = new Blob(['﻿' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'yaku_litio_vegas_lluvia.csv';
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// Una cancha de fútbol reglamentaria (105 × 68 m) tiene 0,714 hectáreas
const CANCHA_HA = 0.714;

// Perímetro en metros de un polígono en grados (aproximación plana, de sobra para una pileta)
function perimetroM(anillo) {
  let total = 0;
  for (let i = 1; i < anillo.length; i++) {
    const [x0, y0] = anillo[i - 1], [x1, y1] = anillo[i];
    const kx = 111320 * Math.cos(((y0 + y1) / 2) * Math.PI / 180);
    total += Math.hypot((x1 - x0) * kx, (y1 - y0) * 110574);
  }
  return total;
}

// Ficha de UNA pileta (se abre al tocarla). Tamaño medido (con su margen); agua evaporada calculada; salmuera y litio estimados.
function abrirFichaPileta(p) {
  const proy = PROYECTOS_LITIO[p.complejo];
  const f = PILETAS_CADA_UNA.features.find((x) => x.properties.id === p.id);
  // El borde se mide con la banda SWIR de Sentinel-2 (cuadros de 20 m): el borde real puede estar medio cuadro (10 m) para adentro o para afuera
  const margenHa = f ? (perimetroM(f.geometry.coordinates[0]) * 10) / 10000 : p.ha * 0.08;
  const haMin = Math.max(p.ha - margenHa, p.ha * 0.5), haMax = p.ha + margenHa;
  const [hMin, hMax] = PROFUNDIDAD_PILETAS.metros;
  const [cMin, cMax] = proy.litioSalmuera || PROYECTOS_LITIO.cauchari.litioSalmuera;
  const [fMin, fMax] = proy.litioFinal;
  const toneladas = (m3, mgL) => (m3 * mgL) / 1e6;              // mg/L = gramos por m³; un millón de gramos = 1 tonelada
  const rango = (a, b) => (Math.round(a) === Math.round(b) ? miles(a) : `${miles(a)} y ${miles(b)}`);
  const ha1 = (n) => coma(n, n < 10 ? 1 : 0).replace(',0', '');
  const litros = (m3) => millones(m3 * 1000);
  const canchas = Math.round(p.ha / CANCHA_HA);
  const evaporaMax = haMax * 1e4 * proy.evaporacion;            // m³ por año con agua dulce: la salmuera evapora menos
  const evaporaMin = haMin * 1e4 * proy.evaporacion * EVAPORACION_SALMUERA[0];
  const etapas = proy.etapas
    ? `En ${proy.nombre} hay ${proy.etapas.total} piletas y solo ${proy.etapas.finales} son las últimas, donde el litio ya está concentrado. Así que para la mayoría vale el primer número.`
    : 'La mayoría de las piletas de una cadena son de las primeras, con salmuera poco concentrada: para ellas vale el primer número.';
  const personas = (m3) => miles((m3 * 1000) / (LITROS_POR_PERSONA * 365));
  abrirFicha(`Pileta ${p.numero} · ${proy.nombre}`, [
    botonesRecorridoPiletas(p.id),
    ...historiaPileta(p.id),
    seccion('Tamaño (medido)', `${ha1(p.ha)} hectáreas`, 'dato'),
    el('p', null, `Entre ${ha1(haMin)} y ${ha1(haMax)} hectáreas: el satélite mide en cuadros de 20 metros y el borde tiene ese margen. Son más o menos ${canchas} cancha${canchas === 1 ? '' : 's'} de fútbol. Medido con Sentinel-2 en ${PILETAS_CADA_UNA.año}, sin contar los muros de tierra que separan las piletas.`),
    seccion('Agua que se evapora (calculada)', `Entre ${litros(evaporaMin)} y ${litros(evaporaMax)} de litros por año se van al aire desde esta pileta. Sale de multiplicar su tamaño por lo que evapora la Puna: ${coma(proy.evaporacion, 2)} metros de agua por año, el dato que usa la empresa para diseñar sus piletas. La salmuera evapora más lento que el agua dulce (${miles(EVAPORACION_SALMUERA[0] * 100)} a 100 %, según qué tan concentrada esté): por eso va como rango.`, 'atlas'),
    seccion('Para darse una idea', `Con esa cantidad de agua, entre ${personas(evaporaMin)} y ${personas(evaporaMax)} personas tendrían ${LITROS_POR_PERSONA} litros por día durante todo un año. La ONU dice que una persona necesita entre 50 y 100 litros por día para tomar, cocinar y lavarse. No es agua para tomar: es salmuera, agua muy salada que sale de abajo del salar. Pero es agua de la cuenca que se va al aire.`),
    seccion('Salmuera guardada (estimada)', `Si la salmuera tiene entre ${coma(hMin, 1)} y ${coma(hMax, 0)} metro de profundidad, la pileta guarda entre ${litros(haMin * 1e4 * hMin)} y ${litros(haMax * 1e4 * hMax)} de litros. La profundidad es un supuesto: las empresas no la publican.`),
    seccion('Litio (estimado)', `Si tiene salmuera recién bombeada (${cMin === cMax ? miles(cMin) : `${miles(cMin)} a ${miles(cMax)}`} mg de litio por litro): entre ${rango(toneladas(haMin * 1e4 * hMin, cMin), toneladas(haMax * 1e4 * hMax, cMax))} toneladas de litio. Si es una de las últimas, con la salmuera ya concentrada (${miles(fMin)} a ${miles(fMax)} mg por litro): entre ${rango(toneladas(haMin * 1e4 * hMin, fMin), toneladas(haMax * 1e4 * hMax, fMax))} toneladas. ${etapas} Una tonelada de litio da unas ${coma(1 / LITIO_EN_CARBONATO, 1)} toneladas de carbonato de litio.`),
    seccion('Cuidado', 'El satélite mide el tamaño, no lo que hay adentro. No sabemos en qué paso de la cadena está cada pileta ni cuánta salmuera tiene hoy: por eso el litio va como rango. Las comunidades pueden pedir el dato real con la Ley 27.275 de acceso a la información pública.', 'cuidado'),
    seccion('De dónde salen los datos', `Tamaño: Yaku, con Sentinel-2 (Copernicus). Año en que aparece: Yaku, con Landsat (USGS/NASA). Evaporación, piletas y litio en la salmuera: informes técnicos de las empresas. Litros por persona: Organización Mundial de la Salud y ONU (derecho humano al agua). ${EVAPORACION_SALMUERA_FUENTE} ${PROFUNDIDAD_PILETAS.fuente}`, 'fuente'),
    botonesRecorridoPiletas(p.id)
  ]);
}

// Litros por día para una persona (la ONU y la OMS hablan de 50 a 100): se usa el número alto
const LITROS_POR_PERSONA = 100;

// Historia de una pileta: desde qué año se ve con salmuera y una tira con los años
function historiaPileta(id) {
  if (typeof PILETAS_HISTORIA === 'undefined' || !PILETAS_HISTORIA.piletas[id]) return [];
  const { años, llena } = PILETAS_HISTORIA;
  const h = PILETAS_HISTORIA.piletas[id];
  const orden = ordenPiletas();
  const lugar = orden.findIndex((f) => f.properties.id === id) + 1;
  const vacios = años.filter((a, i) => h.desde && a > h.desde && h.partes[i] < llena);
  let texto = h.desde
    ? `Se ve con salmuera desde ${h.desde}. Antes, en ese lugar el satélite no veía agua. Es la número ${lugar} de ${orden.length}, contando de la más vieja a la más nueva.`
    : 'No se llega a ver con salmuera en la mayoría de los años: puede estar vacía o en cosecha de sal.';
  if (vacios.length) texto += ` En ${vacios.join(', ')} se vio con menos salmuera: puede haber estado vacía o en cosecha de sal.`;
  const tira = el('div', 'historia-pileta');
  años.forEach((a, i) => {
    const cuadro = el('span', null);
    cuadro.style.opacity = String(Math.max(0.12, h.partes[i]));
    cuadro.title = `${a}: ${Math.round(h.partes[i] * 100)} % con salmuera`;
    tira.append(cuadro);
  });
  const fechas = el('div', 'historia-fechas');
  fechas.append(el('span', null, String(años[0])), el('span', null, String(años[años.length - 1])));
  const nota = el('p', 'historia-nota', 'Cada cuadrito es un año. Más oscuro: más parte de la pileta con salmuera.');
  return [seccion('Su historia', texto, 'dato'), tira, fechas, nota];
}

// Las piletas ordenadas de la más vieja a la más nueva (para recorrerlas una por una)
function ordenPiletas() {
  const H = typeof PILETAS_HISTORIA !== 'undefined' ? PILETAS_HISTORIA.piletas : {};
  const desde = (f) => H[f.properties.id]?.desde || 9999;
  return [...PILETAS_CADA_UNA.features].sort((a, b) =>
    desde(a) - desde(b) || a.properties.complejo.localeCompare(b.properties.complejo) || a.properties.numero - b.properties.numero);
}

function botonesRecorridoPiletas(id) {
  const orden = ordenPiletas();
  const i = orden.findIndex((f) => f.properties.id === id);
  const caja = el('div', 'recorrido-piletas');
  const boton = (texto, destino) => {
    const b = el('button', 'boton-secundario', texto);
    b.type = 'button';
    b.disabled = destino < 0 || destino >= orden.length;
    b.addEventListener('click', () => irAPileta(destino));
    return b;
  };
  caja.append(boton('Anterior', i - 1), boton(`Siguiente pileta (${i + 2 > orden.length ? orden.length : i + 2} de ${orden.length})`, i + 1));
  return caja;
}

// Lleva el mapa a una pileta (por su lugar en el orden), la marca y abre su ficha
function irAPileta(n) {
  const orden = ordenPiletas();
  const f = orden[n];
  if (!f) return;
  // Si las piletas no están prendidas, se abre la opción «Piletas de litio»
  if (!estado.prendidas.has('piletas_una')) {
    const nuevo = PREGUNTAS.find((q) => q.opciones.some((o) => (o.capas || []).includes('piletas_una')));
    elegirPregunta(nuevo.id, nuevo.opciones.findIndex((o) => (o.capas || []).includes('piletas_una')));
  }
  const ultimo = PILETAS_SERIE.años[PILETAS_SERIE.años.length - 1];
  if (!estado.comparando && estado.año !== ultimo) { estado.año = ultimo; actualizarMapas(); }
  const mapa = estado.comparando ? mapaB : mapaA;
  const anillo = f.geometry.coordinates[0];
  const xs = anillo.map((c) => c[0]), ys = anillo.map((c) => c[1]);
  mapa.piletaElegida = f.properties.id;
  if (mapa.getLayer('piletas_una-centro')) mapa.setFilter('piletas_una-centro', ['==', ['get', 'id'], f.properties.id]);
  $('ficha').close();
  mapa.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 120, maxZoom: 14.5, duration: 1500 });
  mapa.once('moveend', () => setTimeout(() => abrirFichaPileta(f.properties), 400));
}

function abrirFichaPiletas() {
  const S = PILETAS_SERIE, n = S.años.length - 1;
  const hoy = S.años[n];
  const primero = S.años.findIndex((_, i) => S.olaroz[i] + S.cauchari[i] >= 50);
  const haHoy = S.olaroz[n] + S.cauchari[n];
  const C = PROYECTOS_LITIO.cauchari, O = PROYECTOS_LITIO.olaroz;
  const partes = [];

  partes.push(seccion('Cuánto crecieron',
    `En ${S.años[primero]} el satélite ya ve las primeras piletas: unas ${miles(S.olaroz[primero] + S.cauchari[primero])} hectáreas. ` +
    `En ${hoy} ocupan unas ${miles(haHoy)} hectáreas (${coma(haHoy / 100, 1)} km²): ${miles(S.olaroz[n])} de Olaroz y ${miles(S.cauchari[n])} de Cauchari–Olaroz. ` +
    `Es como ${miles(haHoy / CANCHA_HA)} canchas de fútbol.`, 'dato'));
  const recorrer = el('button', 'boton-secundario', 'Recorrer las piletas, de la más vieja a la más nueva');
  recorrer.type = 'button';
  recorrer.addEventListener('click', () => irAPileta(0));
  partes.push(recorrer);
  partes.push(graficoPiletas());
  if (typeof LITIO_VEGAS !== 'undefined') {
    partes.push(seccion('Año por año: lluvia, vegas, piletas y producción',
      'Cuatro datos con los mismos años, uno abajo del otro. La línea punteada marca cuando aparecen las primeras piletas. ' +
      'Las vegas cercanas y las lejanas viven el mismo clima: si las dos suben y bajan juntas, manda algo que comparten. ' +
      'Si las cercanas se separan de las lejanas después de las piletas, es una señal para mirar en el terreno, no una prueba.'));
    partes.push(graficoLitioVegas());
    partes.push(seccion('Qué muestran estos datos', lecturaLitioVegas(), 'dato'));
    partes.push(seccion('Para leerlo bien',
      `Vegas: lugares que en algún año de 2000 a 2011 tuvieron verdor de lluvias de ${coma(LITIO_VEGAS.umbral, 2)} o más. ` +
      `Cercanas: hasta ${LITIO_VEGAS.cerca_km} km de las piletas (${miles(LITIO_VEGAS.hectareas.cerca)} hectáreas); hasta 5 km casi no hay vegas, porque las piletas están sobre el salar. ` +
      `Lejanas: de ${LITIO_VEGAS.lejos_km[0]} a ${LITIO_VEGAS.lejos_km[1]} km (${miles(LITIO_VEGAS.hectareas.lejos)} hectáreas). ` +
      'Desde 2013 el verdor sube en los dos grupos en parte porque cambió el satélite (Landsat 8 mide el verdor un poco más alto): por eso se comparan los dos grupos entre sí, no cada uno con su pasado. ' +
      'El verdor de cada año casi no sigue a la lluvia de ese mismo año: las vegas dependen también del agua de abajo y de la lluvia de años anteriores. ' +
      'Con cuadros de 30 metros y un promedio de muchas vegas se puede escapar lo que le pasa a una vega en particular, y el agua de abajo puede tardar años en notarse. Lo confirman los monitores en el terreno y los pozos.', 'cuidado'));
  }

  // Cauchari–Olaroz: el proyecto con datos públicos completos
  const añoC = Math.max(...Object.keys(C.produccion).map(Number));
  const tC = C.produccion[añoC];
  const iC = S.años.indexOf(añoC);
  const bajo = salmueraBombeada(tC, C.litioSalmuera[1], C.recuperacion[1]);
  const alto = salmueraBombeada(tC, C.litioSalmuera[0], C.recuperacion[0]);
  const dulceAño = C.aguaDulce.map((ls) => ls * 86400 * 365); // litros por año
  partes.push(seccion(`Cauchari–Olaroz en ${añoC}`,
    `La empresa informa ${miles(tC)} toneladas de carbonato de litio. Para eso hay que bombear del salar entre ` +
    `${millones(bajo * 1000)} y ${millones(alto * 1000)} de litros de salmuera por año: ` +
    `unos ${millones((bajo + alto) / 2 * 1000 / 365)} de litros por día, como ${miles((bajo + alto) / 2 / 2500)} piletas olímpicas por año. ` +
    `Además usa ${C.aguaDulce[0]} a ${C.aguaDulce[1]} litros por segundo de agua dulce: entre ${millones(dulceAño[0])} y ${millones(dulceAño[1])} de litros por año.` +
    (C.produccionParcial ? ` En ${C.produccionParcial.año}, hasta ${C.produccionParcial.hasta}, ya produjo ${miles(C.produccionParcial.toneladas)} toneladas; su meta para el año es de ${miles(C.produccionParcial.meta[0])} a ${miles(C.produccionParcial.meta[1])}.` : '')));
  if (iC >= 0) {
    partes.push(seccion('Lo que se evapora', `Con ${miles(S.cauchari[iC])} hectáreas de piletas y ${coma(C.evaporacion, 1)} metros de evaporación por año (dato de la empresa), ` +
      `las piletas de Cauchari–Olaroz evaporan entre ${millones(S.cauchari[iC] * 1e4 * C.evaporacion * EVAPORACION_SALMUERA[0] * 1000)} y ${millones(S.cauchari[iC] * 1e4 * C.evaporacion * 1000)} de litros por año. ` +
      `El número más bajo tiene en cuenta que la salmuera evapora más lento que el agua dulce (${miles(EVAPORACION_SALMUERA[0] * 100)} %). Las dos cuentas, por producción y por superficie, dan del mismo orden.`));
  }

  if (C.ampliacion) {
    const A = C.ampliacion;
    partes.push(seccion('Lo que viene en Cauchari–Olaroz',
      `El Estado aprobó una ampliación: ${miles(A.toneladas)} toneladas más por año, para llegar a ${miles(A.total)}, más del doble de hoy. ` +
      `Incluye ${A.obras}. La empresa prevé empezar a producir en ${A.operacion}. ` +
      'Más producción quiere decir más salmuera bombeada. Las piletas nuevas se van a poder ver con el satélite: Yaku las va a medir año por año. ' +
      'La resolución no dice cuánta agua dulce ni cuánta salmuera va a usar: ese dato está en el estudio de impacto ambiental de la ampliación.'));
  }

  // Olaroz: desde 2024 la producción sale sumada con otras minas; las cifras anteriores no se pudieron verificar en un documento oficial
  const rinde = iC >= 0 ? tC / S.cauchari[iC] : null;
  let textoO = `La empresa no publica cuánto produce Olaroz por separado: desde 2024 lo informa sumado con otras minas suyas, y las cifras anteriores no las pudimos confirmar en un documento oficial. ` +
    `Lo que sí publica: la salmuera que bombea tiene unos ${miles(O.litioSalmuera[0])} mg de litio por litro, y su capacidad es de ${miles(O.capacidad)} toneladas por año.`;
  if (rinde) {
    textoO += ` Hoy tiene ${miles(S.olaroz[n])} hectáreas de piletas. Si rindieran como las de Cauchari–Olaroz en ${añoC} ` +
      `(${miles(rinde)} toneladas por hectárea), producirían unas ${miles(Math.round(S.olaroz[n] * rinde / 1000) * 1000)} toneladas por año. Es una estimación de Yaku, no un dato de la empresa.`;
  }
  partes.push(seccion('Olaroz', textoO));

  partes.push(seccion('Para tener en cuenta',
    'La salmuera no es agua para tomar: es agua muy salada de abajo del salar. La preocupación es si al bombearla baja el agua subterránea de la que viven las vegas y los bofedales. ' +
    'Estos números no lo prueban ni lo descartan: eso se estudia comparando las vegas cercanas y lejanas, con la lluvia de cada año, y con los pozos. ' +
    'Las superficies las mide Yaku con el satélite; la producción, la salmuera y el agua dulce son lo que informan las empresas.', 'cuidado'));
  partes.push(seccion('De dónde salen los datos', [...C.fuentes, ...(C.ampliacion ? [C.ampliacion.fuente] : []), ...O.fuentes, 'Superficie de piletas: Landsat 30 m, época seca, procesado por Yaku en Google Earth Engine.'].join(' '), 'fuente'));
  abrirFicha('Piletas de litio de Olaroz y Cauchari–Olaroz', partes);
}

// ---------------------------------------------------------------------
// Frases y gráficos de verdor y lluvia (para el resumen de la cuenca y el recorrido)
// ---------------------------------------------------------------------

const coma = (n, dec = 2) => n.toFixed(dec).replace('.', ',');

// --- Las frases ---

const promedio = (vals) => {
  const ok = vals.filter((v) => v != null);
  return ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null;
};

// --- El gráfico del verdor: dos líneas, una por época ---

const SVG = 'http://www.w3.org/2000/svg';
function svg(etiqueta, atributos, texto) {
  const e = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  if (texto != null) e.textContent = texto;
  return e;
}

// Gráfico de dos líneas (lluvias y seca). Sirve para el verdor y, con otras opciones, para los km² de agua
function graficoVerdor(serie, opciones = {}) {
  const o = {
    paso: 0.1, decimales: 2, techoMin: 0.3, sufijo: '',
    lluvias: 'Lluvias (marzo)', seca: 'Seca (agosto)',
    aria: 'Verdor de este lugar de 2001 a 2026, en época de lluvias y seca',
    ...opciones
  };
  const caja = el('figure', 'grafico');
  const leyenda = el('div', 'grafico-leyenda');
  for (const est of ['lluvias', 'seca']) {
    const item = el('span');
    item.append(el('i', 'linea ' + est), o[est]);
    leyenda.append(item);
  }
  caja.append(leyenda);

  const W = 340, H = 170, m = { izq: 34, der: 56, arr: 10, aba: 24 };
  const años = serie.lluvias.map(([a]) => a);
  const todos = [...serie.lluvias, ...serie.seca].map(([, v]) => v).filter((v) => v != null);
  const techo = Math.max(o.techoMin, Math.ceil((Math.max(...todos, 0) + o.paso / 2) / o.paso) * o.paso);
  const fmt = (v) => coma(v, o.decimales) + o.sufijo;
  const x = (a) => m.izq + ((a - años[0]) / (años[años.length - 1] - años[0])) * (W - m.izq - m.der);
  const y = (v) => H - m.aba - (v / techo) * (H - m.arr - m.aba);

  const dibujo = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.aria });
  for (let v = 0; v <= techo + o.paso / 100; v += o.paso) {
    dibujo.append(svg('line', { x1: m.izq, x2: W - m.der, y1: y(v), y2: y(v), class: 'grilla' }));
    dibujo.append(svg('text', { x: m.izq - 6, y: y(v) + 4, class: 'eje', 'text-anchor': 'end' }, coma(v, o.paso < 1 ? 1 : 0)));
  }
  const marcas = años.filter((a) => a === años[0] || a === años[años.length - 1] || (a % 10 === 0 && a - años[0] > 3 && años[años.length - 1] - a > 3));
  for (const a of marcas) {
    dibujo.append(svg('text', { x: x(a), y: H - 6, class: 'eje', 'text-anchor': 'middle' }, a));
  }
  const rotulos = [];
  for (const [estacion, nombre] of [['seca', 'Seca'], ['lluvias', 'Lluvias']]) {
    let d = '';
    let sigue = false;
    for (const [a, v] of serie[estacion]) {
      if (v == null) { sigue = false; continue; }
      d += `${sigue ? 'L' : 'M'}${x(a).toFixed(1)},${y(v).toFixed(1)}`;
      sigue = true;
    }
    dibujo.append(svg('path', { d, class: 'serie ' + estacion }));
    const ultimo = [...serie[estacion]].reverse().find(([, v]) => v != null);
    if (ultimo) {
      dibujo.append(svg('circle', { cx: x(ultimo[0]), cy: y(ultimo[1]), r: 4, class: 'punto-final ' + estacion }));
      rotulos.push({ nombre, x: x(ultimo[0]) + 8, y: y(ultimo[1]) + 4 });
    }
  }
  // Si los dos nombres quedan encimados, se separan
  if (rotulos.length === 2 && Math.abs(rotulos[0].y - rotulos[1].y) < 13) {
    const [arriba, abajo] = rotulos[0].y <= rotulos[1].y ? rotulos : [rotulos[1], rotulos[0]];
    const medio = (arriba.y + abajo.y) / 2;
    arriba.y = medio - 7;
    abajo.y = medio + 7;
  }
  rotulos.forEach((r) => dibujo.append(svg('text', { x: r.x, y: r.y, class: 'rotulo' }, r.nombre)));

  // Pasar el dedo o el mouse: año y valores
  const guia = svg('line', { y1: m.arr, y2: H - m.aba, class: 'guia', visibility: 'hidden' });
  dibujo.append(guia);
  const tapa = svg('rect', { x: m.izq, y: 0, width: W - m.izq - m.der, height: H, fill: 'transparent' });
  dibujo.append(tapa);
  const globo = el('div', 'globo');
  globo.hidden = true;
  const mostrar = (ev) => {
    const r = dibujo.getBoundingClientRect();
    const xs = ((ev.clientX - r.left) / r.width) * W;
    const a = añoCercano(años, años[0] + ((xs - m.izq) / (W - m.izq - m.der)) * (años[años.length - 1] - años[0]));
    const valor = (est) => { const p = serie[est].find(([b]) => b === a); return p && p[1] != null ? fmt(p[1]) : 'sin dato'; };
    guia.setAttribute('x1', x(a));
    guia.setAttribute('x2', x(a));
    guia.setAttribute('visibility', 'visible');
    globo.hidden = false;
    globo.replaceChildren(el('b', null, a), el('span', null, 'Lluvias: ' + valor('lluvias')), el('span', null, 'Seca: ' + valor('seca')));
    globo.style.width = o.sufijo ? '150px' : '';
    globo.style.left = Math.min(r.width - 120, Math.max(0, (x(a) / W) * r.width - 60)) + 'px';
  };
  tapa.addEventListener('pointermove', mostrar);
  tapa.addEventListener('pointerdown', mostrar);
  tapa.addEventListener('pointerleave', () => { globo.hidden = true; guia.setAttribute('visibility', 'hidden'); });

  const lamina = el('div', 'grafico-lamina');
  lamina.append(dibujo, globo);
  caja.append(lamina);

  // Los números, para quien prefiera leerlos
  const tabla = el('details', 'grafico-tabla');
  tabla.append(el('summary', null, 'Ver los números'));
  const t = el('table');
  t.innerHTML = '<thead><tr><th>Año</th><th>Lluvias</th><th>Seca</th></tr></thead>';
  const cuerpo = el('tbody');
  for (const a of años) {
    const fila = el('tr');
    const v = (est) => { const p = serie[est].find(([b]) => b === a); return p && p[1] != null ? fmt(p[1]) : '—'; };
    fila.append(el('td', null, a), el('td', null, v('lluvias')), el('td', null, v('seca')));
    cuerpo.append(fila);
  }
  t.append(cuerpo);
  tabla.append(t);
  caja.append(tabla);
  return caja;
}

// --- La lluvia ---

// Lluvia promedio en los dos períodos que compara la capa "Cambio del agua"
function lluviaPeriodos(lluvia) {
  const antes = promedio(lluvia.filter(([a]) => a >= 1984 && a <= 1999).map(([, v]) => v));
  const despues = promedio(lluvia.filter(([a]) => a >= 2000 && a <= 2021).map(([, v]) => v));
  return { antes: Math.round(antes), despues: Math.round(despues), cambio: Math.round(((despues - antes) / antes) * 100) };
}

// Compara la pérdida de agua con la lluvia de los mismos años
// conAviso: false cuando después va fraseFuentesLluvia(), para no repetir el aviso de ERA5
function fraseAguaYLluvia(cambioAgua, lluvia, conAviso = true) {
  const p = lluviaPeriodos(lluvia);
  let frase = `En esos mismos años, la lluvia promedio pasó de ${p.antes} a ${p.despues} mm por año`;
  frase += Math.abs(p.cambio) < 5 ? ' (casi igual).' : ` (un ${Math.abs(p.cambio)} % ${p.cambio < 0 ? 'menos' : 'más'}).`;
  if (cambioAgua <= -25 && p.cambio > -10) {
    frase += ' El agua bajó mucho más que la lluvia: el clima solo no alcanza para explicarlo. Puede haber otras causas, como el uso del agua o cambios en los ríos y napas que alimentan este lugar.';
    if (conAviso && HALLAZGOS.lluvia_era5) frase += ' Ojo: otra fuente de lluvia (ERA5) sí muestra una baja, así que hace falta medir la lluvia en la cuenca para estar seguros.';
  }
  else if (cambioAgua <= -25) frase += ' Llovió menos, y eso explica parte de la pérdida de agua.';
  return frase;
}

// Las dos fuentes de lluvia (CHIRPS y ERA5) comparadas en los mismos períodos que la capa de agua
function fraseFuentesLluvia() {
  if (!HALLAZGOS.lluvia_era5) return '';
  const era5 = lluviaPeriodos(serieDe(HALLAZGOS.lluvia_era5.años, HALLAZGOS.lluvia_era5.mm));
  const decir = (c) => (Math.abs(c) < 5 ? 'casi no cambió' : `${c < 0 ? 'bajó' : 'subió'} un ${Math.abs(c)} %`);
  return `Ojo: según otra fuente de lluvia (ERA5), la lluvia ${decir(era5.cambio)}. En la Puna hay muy pocas estaciones: para saberlo con certeza hacen falta pluviómetros en la cuenca.`;
}

// Cambio en % entre 2001–2005 y los últimos 5 años de una serie [[año, valor], ...]
function cambioPct(serie) {
  const ultimo = serie[serie.length - 1][0];
  const antes = promedio(serie.filter(([a]) => a <= 2005).map(([, v]) => v));
  const ahora = promedio(serie.filter(([a]) => a >= ultimo - 4).map(([, v]) => v));
  return antes && ahora != null ? Math.round(((ahora - antes) / antes) * 100) : null;
}

// Lo que puede significar que el verdor y la lluvia cambien juntos o no
function fraseInterpretacion(verdor, lluvia) {
  if (verdor == null || lluvia == null) return '';
  if (verdor <= -10 && lluvia > -5) return 'El verdor bajó aunque la lluvia no bajó. Eso merece atención: puede haber otra causa, como menos agua en las napas o cambios en el uso del lugar. Hay que revisarlo en el terreno.';
  if (verdor <= -10) return 'El verdor bajó y también llovió menos: la sequía puede explicar buena parte del cambio, aunque no descarta otras causas.';
  if (verdor >= 10 && lluvia >= 5) return 'El verdor subió junto con la lluvia: el clima lo explica.';
  if (verdor >= 10) return 'El verdor subió aunque no llovió más. Puede ser por riego, por un año puntual o por cambios en la vegetación.';
  if (lluvia <= -10) return 'Aunque llovió menos, el verdor se mantuvo.';
  return 'El verdor y la lluvia se mantuvieron parecidos.';
}

function graficoLluvia(lluvia, titulo = 'Lluvia de cada año (mm)') {
  const caja = el('figure', 'grafico');
  caja.append(el('div', 'grafico-leyenda', titulo));
  const W = 340, H = 140, m = { izq: 34, der: 56, arr: 10, aba: 24 };
  const años = lluvia.map(([a]) => a);
  const techo = Math.ceil(Math.max(...lluvia.map(([, v]) => v)) / 100) * 100;
  const media = promedio(lluvia.map(([, v]) => v));
  const paso = (W - m.izq - m.der) / años.length;
  const x = (a) => m.izq + (a - años[0]) * paso;
  const y = (v) => H - m.aba - (v / techo) * (H - m.arr - m.aba);
  const dibujo = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': titulo });
  for (let v = 0; v <= techo; v += techo / 4) {
    dibujo.append(svg('line', { x1: m.izq, x2: W - m.der, y1: y(v), y2: y(v), class: 'grilla' }));
    dibujo.append(svg('text', { x: m.izq - 6, y: y(v) + 4, class: 'eje', 'text-anchor': 'end' }, Math.round(v)));
  }
  const marcas = años.filter((a) => a === años[0] || a === años[años.length - 1] || (a % 10 === 0 && a - años[0] > 3 && años[años.length - 1] - a > 3));
  for (const a of marcas) {
    dibujo.append(svg('text', { x: x(a) + paso / 2, y: H - 6, class: 'eje', 'text-anchor': 'middle' }, a));
  }
  for (const [a, v] of lluvia) {
    const alto = Math.max(1, H - m.aba - y(v));
    dibujo.append(svg('rect', { x: x(a) + 1, y: y(v), width: Math.max(1, paso - 2), height: alto, rx: 1.5, class: 'barra' + (v < media * 0.8 ? ' seca' : '') }));
  }
  dibujo.append(svg('line', { x1: m.izq, x2: W - m.der, y1: y(media), y2: y(media), class: 'media' }));
  dibujo.append(svg('text', { x: W - m.der + 6, y: y(media) + 4, class: 'rotulo' }, 'Promedio'));

  const globo = el('div', 'globo');
  globo.hidden = true;
  const tapa = svg('rect', { x: m.izq, y: 0, width: W - m.izq - m.der, height: H, fill: 'transparent' });
  dibujo.append(tapa);
  const mostrar = (ev) => {
    const r = dibujo.getBoundingClientRect();
    const xs = ((ev.clientX - r.left) / r.width) * W;
    const k = Math.max(0, Math.min(años.length - 1, Math.floor((xs - m.izq) / paso)));
    globo.hidden = false;
    globo.replaceChildren(el('b', null, años[k]), el('span', null, lluvia[k][1] + ' mm'), el('span', null, `jul ${años[k] - 1} – jun ${años[k]}`));
    globo.style.left = Math.min(r.width - 120, Math.max(0, ((x(años[k]) + paso / 2) / W) * r.width - 60)) + 'px';
  };
  tapa.addEventListener('pointermove', mostrar);
  tapa.addEventListener('pointerdown', mostrar);
  tapa.addEventListener('pointerleave', () => (globo.hidden = true));
  const lamina = el('div', 'grafico-lamina');
  lamina.append(dibujo, globo);
  caja.append(lamina);
  caja.append(el('p', 'nota-grafico', 'Las barras más claras son los años con menos lluvia (un 20 % o más por debajo del promedio).'));
  return caja;
}

// --- Compartir: copia la lectura como texto, para mandar por WhatsApp ---

function botonCompartir(titulo, bloques) {
  const boton = el('button', 'boton-compartir', 'Copiar para compartir');
  boton.type = 'button';
  boton.addEventListener('click', () => {
    const texto = ['Yaku · Ojos del Territorio', titulo, '',
      ...bloques.flatMap(([t, frases]) => [t.toUpperCase(), ...frases.map((f) => '- ' + f), '']),
      'Lectura automática y aproximada de imágenes satelitales. Hay que confirmarla en el terreno y con la comunidad.'].join('\n');
    const listo = () => { boton.textContent = 'Copiado. Ya lo podés pegar en WhatsApp'; };
    const respaldo = () => {
      const area = el('textarea', 'copia-manual');
      area.value = texto;
      area.readOnly = true;
      boton.replaceWith(el('p', 'fuente', 'Seleccioná el texto y copialo:'), area);
      area.select();
    };
    try {
      navigator.clipboard.writeText(texto).then(listo, respaldo);
    } catch (e) {
      respaldo();
    }
  });
  return boton;
}

// --- Juntar todo en la ficha ---


function seccionLista(titulo, frases) {
  const caja = el('div');
  const lista = el('ul', 'frases');
  frases.forEach((f) => lista.append(el('li', null, f)));
  caja.append(el('h3', null, titulo), lista);
  return caja;
}

// ---------------------------------------------------------------------
// Resumen de la cuenca: lo que muestran los datos en toda la zona
// ---------------------------------------------------------------------

const serieDe = (años, valores) => años.map((a, i) => [a, valores[i]]);
const cambioVerdorCuenca = () => cambioPct(serieDe(HALLAZGOS.verdor.años, HALLAZGOS.verdor.lluvias));
const lluviaCuenca = () => serieDe(HALLAZGOS.lluvia.años, HALLAZGOS.lluvia.mm);
const lluviaCuenca2001 = () => lluviaCuenca().filter(([a]) => a >= 2001);
const cambioLluviaCuenca = () => cambioPct(lluviaCuenca2001());

function fraseVerdorCuenca() {
  const c = cambioVerdorCuenca();
  const zona = `En las vegas y pastizales más verdes de la cuenca (unos ${HALLAZGOS.verdor.km2} km²)`;
  if (c <= -10) return `${zona}, el verdor de los últimos 5 años en época de lluvias es un ${-c} % menor que en 2001–2005.`;
  if (c >= 10) return `${zona}, el verdor de los últimos 5 años en época de lluvias es un ${c} % mayor que en 2001–2005.`;
  return `${zona}, el verdor de los últimos 5 años en época de lluvias es parecido al de 2001–2005.`;
}

function fraseLluviaCuenca() {
  const c = cambioLluviaCuenca();
  if (c <= -10) return `En los últimos 5 años llovió un ${-c} % menos que en 2001–2005.`;
  if (c >= 10) return `En los últimos 5 años llovió un ${c} % más que en 2001–2005.`;
  return 'En los últimos 5 años llovió parecido a 2001–2005.';
}

// El año con menos lluvia en la cuenca
function añoMasSeco() {
  return lluviaCuenca2001().reduce((m, x) => (x[1] < m[1] ? x : m))[0];
}

function frasesAguaZona(z, nombre) {
  const km = (v) => (v < 1 ? 'menos de 1 km²' : `unos ${coma(v, 0)} km²`);
  const frases = [`Los satélites vieron agua alguna vez en ${km(z.km2_alguna_vez)} de ${nombre}. Con agua la mayor parte del tiempo: ${km(z.km2_frecuente)}.`];
  if (z.pct_perdida >= z.pct_ganancia) frases.push(`En el ${z.pct_perdida} % de esa superficie el agua aparece menos seguido que en 1984–1999, y en el ${z.pct_ganancia} % aparece más.`);
  else frases.push(`En el ${z.pct_ganancia} % de esa superficie el agua aparece más seguido que en 1984–1999, y en el ${z.pct_perdida} % aparece menos.`);
  return frases;
}

function frasesAguaEE() {
  const frases = [];
  for (const [clave, nombre] of [['guayatayoc', 'la Laguna de Guayatayoc'], ['salinas', 'Salinas Grandes']]) {
    const z = HALLAZGOS_EE.agua[clave];
    const años = HALLAZGOS_EE.años;
    const ultimo = z.lluvias[z.lluvias.length - 1];
    const antes = promedio(z.lluvias.slice(0, -1));
    const max = Math.max(...z.lluvias);
    const min = Math.min(...z.lluvias);
    let frase = `En las lluvias de ${años[años.length - 1]}, ${nombre} tuvo unos ${coma(ultimo, 1)} km² de agua; el promedio de las lluvias de 2019 a ${años[años.length - 2]} fue ${coma(antes, 1)} km².`;
    frase += ` El año con más agua fue ${años[z.lluvias.indexOf(max)]} (${coma(max, 1)} km²) y el de menos, ${años[z.lluvias.indexOf(min)]} (${coma(min, 1)} km²).`;
    frases.push(frase);
  }
  frases.push('En la época seca casi toda el agua desaparece: es normal en la Puna, pero hay que seguirla año a año.');
  return frases;
}

function frasesVegasEE() {
  // Porcentajes y no km²: el tamaño del píxel de estas imágenes agranda las vegas, que son franjas angostas,
  // pero no cambia qué parte de ellas está verde, seca o sin pasto
  const v = HALLAZGOS_EE.vegas.lluvias;
  const años = HALLAZGOS_EE.años;
  const pct = (k) => {
    const total = v.verde[k] + v.seca[k] + v.sin_pasto[k];
    return { verde: Math.round((100 * v.verde[k]) / total), seca: Math.round((100 * v.seca[k]) / total), nada: Math.round((100 * v.sin_pasto[k]) / total) };
  };
  const n = años.length - 1;
  const hoy = pct(n);
  const verdes = años.map((_, k) => pct(k).verde);
  const mejor = verdes.indexOf(Math.max(...verdes));
  const peor = verdes.indexOf(Math.min(...verdes));
  return [
    `En las lluvias de ${años[n]}, el ${hoy.verde} % de las vegas de la cuenca estaba verde, el ${hoy.seca} % seca y el ${hoy.nada} % sin pasto.`,
    `Desde 2019, el año con más vegas verdes fue ${años[mejor]} (${verdes[mejor]} %) y el de menos, ${años[peor]} (${verdes[peor]} %).`
  ];
}

function abrirResumen() {
  const h = HALLAZGOS;
  const bloques = [
    ['Laguna de Guayatayoc', [...frasesAguaZona(h.agua.guayatayoc, 'la laguna y su entorno'),
      fraseAguaYLluvia(-h.agua.guayatayoc.pct_perdida, lluviaCuenca(), false), fraseFuentesLluvia()].filter(Boolean)],
    ['Salinas Grandes', [...frasesAguaZona(h.agua.salinas, 'la salina y su entorno'), 'En la salina, la costra de sal húmeda puede confundirse con agua poco profunda.']],
    ['Las vegas y el pasto', [fraseVerdorCuenca()]],
    ['La lluvia', [`En la cuenca llueve en promedio unos ${Math.round(promedio(h.lluvia.mm))} mm por año.`, fraseLluviaCuenca(), `Desde 2001, el año más seco fue ${añoMasSeco()}.`]]
  ];
  const lectura = fraseInterpretacion(cambioVerdorCuenca(), cambioLluviaCuenca());
  if (lectura) bloques.push(['Qué puede significar', [lectura]]);
  bloques.splice(2, 0, ['El agua de la laguna año por año (2019–2026)', frasesAguaEE()], ['Las vegas con detalle de 10 metros', frasesVegasEE()]);
  const gl = GLACIARES_JUJUY.resumen;
  bloques.push(['Glaciares', [`En la cuenca hay ${gl.ing2.en_cuenca} glaciares de escombros registrados en el inventario nacional actualizado (imágenes de 2020 y 2021), que suman unos ${coma(gl.ing2.km2_cuenca, 1)} km². En toda Jujuy son ${gl.ing2.cantidad}. En el inventario anterior (imágenes de 2008 a 2013) la cuenca tenía ${gl.ing1.en_cuenca}. Son reservas de agua protegidas por la Ley de Glaciares (26.639).`]]);
  if (typeof HALLAZGOS_EXTRA !== 'undefined' && HALLAZGOS_EXTRA.cambios_seca) {
    const c = HALLAZGOS_EXTRA.cambios_seca;
    bloques.push(['Cambios para revisar', [`En la época seca de 2024–2026 apareció agua en unos ${coma(c.km2_nueva, 1)} km² donde en 2019–2021 no había, y dejó de haber agua en unos ${coma(c.km2_perdida, 1)} km². Las manchas naranjas de la capa "Cambios para revisar" son lugares para ir a ver.`]]);
  }
  if (typeof HALLAZGOS_EXTRA !== 'undefined' && HALLAZGOS_EXTRA.nieve) {
    // La nieve que dura es poca y cambia mucho de un año a otro: se nombran los inviernos con más nieve
    const n = HALLAZGOS_EXTRA.nieve;
    const nevados = n.años.map((a, k) => [a, n.km2_30pct[k]]).filter(([, v]) => v >= 20).sort((p, q) => q[1] - p[1]);
    bloques.push(['La nieve', [
      'En la mayoría de los inviernos la nieve dura pocos días: casi no hay lugares con nieve más del 30 % del tiempo.',
      nevados.length
        ? `Los inviernos con más nieve fueron ${nevados.slice(0, 5).map(([a]) => a).join(', ')}. En esos años la nieve que se derritió en primavera alimentó ríos, vegas y napas.`
        : 'Desde 2001 no hubo inviernos con mucha nieve.'
    ]]);
  }


  const partes = [];
  for (const [titulo, frases] of bloques) {
    partes.push(seccionLista(titulo, frases));
    if (titulo.startsWith('El agua de la laguna')) {
      const g = HALLAZGOS_EE.agua.guayatayoc;
      partes.push(graficoVerdor({ lluvias: serieDe(HALLAZGOS_EE.años, g.lluvias), seca: serieDe(HALLAZGOS_EE.años, g.seca) },
        { paso: 10, decimales: 1, techoMin: 10, sufijo: ' km²', lluvias: 'Lluvias (ene–mar)', seca: 'Seca (jun–sep)', aria: 'Superficie de agua de la Laguna de Guayatayoc de 2019 a 2026, en km²' }));
    }
    if (titulo === 'Las vegas y el pasto') {
      partes.push(graficoVerdor({ lluvias: serieDe(h.verdor.años, h.verdor.lluvias), seca: serieDe(h.verdor.años, h.verdor.seca) }));
    }
    if (titulo === 'La lluvia') partes.push(graficoLluvia(lluviaCuenca(), 'Lluvia de cada año en la cuenca desde 1984 (mm)'));
  }
  partes.push(seccion('Para tener en cuenta',
    'Es un resumen automático. El agua sale de Landsat (1984–2021) y Sentinel-2 (2019–2026), el verdor de MODIS (2001–2026) y la lluvia de CHIRPS. La causa de un cambio no se puede saber solo con el satélite: hace falta el conocimiento de las comunidades y mediciones en el terreno.',
    'cuidado'));
  partes.push(botonCompartir('Resumen de la cuenca de Salinas Grandes y Guayatayoc', bloques));
  abrirFicha('Lo que muestran los datos de la cuenca', partes);
}

// ---------------------------------------------------------------------
// Acerca de Yaku
// ---------------------------------------------------------------------

function abrirAcerca() {
  abrirFicha('Acerca de Yaku', [
    seccion('Qué es',
      'Yaku es una herramienta de monitoreo ambiental hecha por Fundación Puna. Sirve para seguir los rastros del agua, ver cómo cambian las vegas y detectar pasivos ambientales con imágenes de satélite. Es libre y gratuita, y se puede adaptar a otros territorios.'),
    seccion('De dónde salen los datos',
      'Sentinel-2 (Agencia Espacial Europea, procesado en Google Earth Engine), Landsat y Global Surface Water (Comisión Europea), MODIS (NASA), glaciares del IANIGLA y lluvia de CHIRPS (Universidad de California Santa Bárbara).', 'fuente')
  ]);
}

// ---------------------------------------------------------------------
// Recorrido guiado (los pasos están en recorrido.js)
// ---------------------------------------------------------------------

const valorDe = (v) => (typeof v === 'function' ? v() : v);

function irAPaso(i) {
  const paso = RECORRIDO[i];
  estado.paso = i;
  pararPlay();
  estado.prendidas = new Set(paso.capas);
  if (paso.año) estado.año = valorDe(paso.año);
  if (paso.estacion) {
    estado.estacion = paso.estacion;
    document.querySelectorAll('[data-estacion]').forEach((b) => b.classList.toggle('activo', b.dataset.estacion === paso.estacion));
  }
  estado.comparando = !!paso.comparar;
  if (paso.comparar) [estado.añoA, estado.añoB] = paso.comparar;
  actualizarTodo();

  $('paso-numero').textContent = `Paso ${i + 1} de ${RECORRIDO.length}`;
  $('paso-titulo').textContent = paso.titulo;
  $('paso-texto').textContent = valorDe(paso.texto);
  $('paso-anterior').disabled = i === 0;
  $('paso-siguiente').textContent = i === RECORRIDO.length - 1 ? 'Terminar' : 'Siguiente';

  // El lugar queda en la parte del mapa que no tapa la tarjeta
  const tarjeta = $('recorrido');
  const enCelular = tarjeta.offsetWidth > $('mapas').clientWidth - 200;
  const margen = enCelular
    ? { top: 20, bottom: tarjeta.offsetHeight + 24, left: 20, right: 20 }
    : { top: 20, bottom: 20, left: tarjeta.offsetWidth + 24, right: 20 };
  const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lugar = valorDe(paso.lugar);
  const centro = Array.isArray(lugar) ? lugar : lugar !== 'cuenca' && centroDe(lugar);
  if (centro) mapaA.flyTo({ center: centro, zoom: paso.zoom || 10, padding: margen, duration: suave ? 1800 : 0, essential: true });
  else mapaA.fitBounds(ZONA, { padding: margen, duration: suave ? 1800 : 0 });
}

function abrirRecorrido(si) {
  $('recorrido').hidden = !si;
  if (!si) mapaA.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 0 });
  $('tarjeta').hidden = si;
  $('panel').classList.remove('abierto');
  if (si) { marcarPregunta(null); $('portada').hidden = true; irAPaso(0); }
}

// Plegar o desplegar una tarjeta (respuesta o recorrido)
function plegar(tarjeta, boton, clase, plegada = !tarjeta.classList.contains(clase)) {
  tarjeta.classList.toggle(clase, plegada);
  boton.setAttribute('aria-expanded', !plegada);
  boton.setAttribute('aria-label', plegada ? 'Mostrar el texto' : 'Ocultar el texto');
}

// Celular: la línea de tiempo se abre y se cierra flotando sobre el mapa
function verTiempo(si) {
  document.body.classList.toggle('ver-tiempo', si);
}

// ---------------------------------------------------------------------
// GUÍA «cómo se usa esta página» (Andalgalá, 20/12/2026). Los pasos están en recorrido.js de la cuenca (GUIA).
// Marca una parte de la pantalla con un recuadro y la explica en un globo. No bloquea: se puede probar
// lo que se está explicando (por ejemplo, arrastrar la línea).
// ---------------------------------------------------------------------
const guia = { i: -1, pasos: [] };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function buscarElementoGuia(sel) {
  for (const s of [].concat(sel || [])) {
    const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length && !x.closest('[hidden]'));
    if (e) return e;
  }
  return null;
}

async function irAGuia(i, sentido = 1) {
  const paso = GUIA[i];
  if (!paso) return cerrarGuia();
  guia.i = i;
  // Abre el paso o la ficha que se explica (si ya está abierto, no lo vuelve a abrir)
  const lugar = paso.paso ? `paso:${paso.paso}:${paso.opcion || 0}` : paso.abrir ? `ficha:${paso.abrir.join(':')}` : null;
  if (lugar && lugar !== guia.lugar) {
    if (paso.paso) elegirPregunta(paso.paso, paso.opcion || 0);
    else if (typeof YakuSeguimiento !== 'undefined' && YakuSeguimiento) YakuSeguimiento.abrir(...paso.abrir);
    guia.lugar = lugar;
    await esperar(900); // que se acomoden la hoja y el mapa
  }
  if (guia.i !== i) return; // se tocó otro botón mientras tanto
  const elemento = paso.elemento ? buscarElementoGuia(paso.elemento) : null;
  if (paso.elemento && !elemento) return irAGuia(i + sentido, sentido); // no está en esta pantalla: se saltea
  // Si está dentro de la hoja, la hoja se abre y se corre hasta mostrarlo
  const hoja = elemento && elemento.closest('.hoja-seguimiento');
  if (hoja) { hoja.classList.remove('plegada'); elemento.scrollIntoView({ block: 'nearest' }); await esperar(80); }
  dibujarGuia(paso, elemento);
}

function dibujarGuia(paso, elemento) {
  const { capa, foco, globo } = guia;
  capa.hidden = false;
  globo.querySelector('.guia-cuenta').textContent = `${guia.i + 1} de ${GUIA.length}`;
  globo.querySelector('h2').textContent = paso.titulo;
  globo.querySelector('.guia-texto').textContent = paso.texto;
  const atras = globo.querySelector('.guia-atras');
  atras.hidden = guia.i === 0;
  globo.querySelector('.guia-siguiente').textContent = paso.boton || 'Siguiente ›';
  const W = window.innerWidth, H = window.innerHeight;
  globo.style.width = Math.min(380, W - 24) + 'px';
  capa.classList.toggle('sin-foco', !elemento);
  if (!elemento) {
    foco.hidden = true;
    Object.assign(globo.style, { left: (W - globo.offsetWidth) / 2 + 'px', top: Math.max(12, (H - globo.offsetHeight) / 2) + 'px' });
  } else {
    const r = elemento.getBoundingClientRect();
    const m = 6;
    foco.hidden = false;
    Object.assign(foco.style, { left: r.left - m + 'px', top: r.top - m + 'px', width: r.width + 2 * m + 'px', height: r.height + 2 * m + 'px' });
    const gw = globo.offsetWidth, gh = globo.offsetHeight;
    let left = Math.min(Math.max(12, r.left + r.width / 2 - gw / 2), W - gw - 12);
    let top = r.bottom + m + 14; // abajo del recuadro; si no entra, arriba; si tampoco, abajo de todo
    if (top + gh > H - 12) top = r.top - m - 14 - gh;
    if (top < 12) top = H - gh - 12;
    Object.assign(globo.style, { left: left + 'px', top: top + 'px' });
  }
  globo.querySelector('h2').focus({ preventScroll: true });
}

function cerrarGuia() {
  guia.i = -1;
  guia.lugar = null;
  if (guia.capa) guia.capa.hidden = true;
  try { localStorage.setItem('yaku-guia-' + (OBS.id || 'cuenca'), 'vista'); } catch (e) { /* sin almacenamiento */ }
}

function abrirGuia() {
  if (!guia.capa) {
    const capa = el('div', 'guia');
    capa.hidden = true;
    const foco = el('div', 'guia-foco');
    const globo = el('section', 'guia-globo');
    globo.setAttribute('role', 'dialog');
    globo.setAttribute('aria-label', 'Cómo se usa esta página');
    const cuenta = el('p', 'guia-cuenta');
    const titulo = el('h2');
    titulo.tabIndex = -1;
    const texto = el('p', 'guia-texto');
    const fila = el('div', 'guia-botones');
    const atras = el('button', 'guia-atras', '‹ Atrás');
    const sig = el('button', 'guia-siguiente', 'Siguiente ›');
    const salir = el('button', 'guia-salir', 'Salir');
    for (const b of [atras, sig, salir]) b.type = 'button';
    atras.addEventListener('click', () => irAGuia(Math.max(0, guia.i - 1), -1));
    sig.addEventListener('click', () => (guia.i >= GUIA.length - 1 ? cerrarGuia() : irAGuia(guia.i + 1, 1)));
    salir.addEventListener('click', cerrarGuia);
    fila.append(atras, sig);
    globo.append(cuenta, salir, titulo, texto, fila);
    capa.append(foco, globo);
    document.body.append(capa);
    Object.assign(guia, { capa, foco, globo });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && guia.i >= 0) cerrarGuia(); });
    window.addEventListener('resize', () => { if (guia.i >= 0) dibujarGuia(GUIA[guia.i], GUIA[guia.i].elemento ? buscarElementoGuia(GUIA[guia.i].elemento) : null); });
  }
  $('panel').classList.remove('abierto');
  irAGuia(0);
}

// La primera vez que alguien entra, la guía se ofrece sola (una vez por navegador)
function ofrecerGuia() {
  if (typeof GUIA === 'undefined') return;
  let vista = false;
  try { vista = localStorage.getItem('yaku-guia-' + (OBS.id || 'cuenca')) === 'vista'; } catch (e) { /* sin almacenamiento */ }
  if (!vista && !new URLSearchParams(location.search).has('singuia')) setTimeout(abrirGuia, 900);
}

function armarRecorrido() {
  // Con GUIA (Andalgalá), «Recorrido» explica cómo se usa la página; si no, el recorrido por el mapa de siempre
  $('boton-recorrido').addEventListener('click', () => (typeof GUIA !== 'undefined' ? abrirGuia() : abrirRecorrido(true)));
  $('paso-cerrar').addEventListener('click', () => abrirRecorrido(false));
  $('paso-plegar').addEventListener('click', () => plegar($('recorrido'), $('paso-plegar'), 'plegado'));
  $('paso-anterior').addEventListener('click', () => irAPaso(Math.max(0, estado.paso - 1)));
  $('paso-siguiente').addEventListener('click', () => {
    if (estado.paso === RECORRIDO.length - 1) abrirRecorrido(false);
    else irAPaso(estado.paso + 1);
  });
  // El resumen de datos existe solo donde hay hallazgos calculados (por ahora, Salinas Grandes)
  if (typeof HALLAZGOS === 'undefined') $('boton-resumen').hidden = true;
  else $('boton-resumen').addEventListener('click', abrirResumen);
  $('boton-acerca').addEventListener('click', abrirAcerca);
}

// ---------------------------------------------------------------------
// Las 4 preguntas (están en preguntas.js)
// Cada pregunta prende sus capas, mueve el mapa y cuenta qué se ve.
// ---------------------------------------------------------------------

function iconoPregunta(nombre) {
  const dibujo = document.createElementNS(SVG, 'svg');
  dibujo.setAttribute('viewBox', '0 0 24 24');
  dibujo.setAttribute('aria-hidden', 'true');
  dibujo.innerHTML = ICONOS_PREGUNTA[nombre] || '';
  return dibujo;
}

// Pinta qué pregunta y qué opción están elegidas (null = ninguna)
function marcarPregunta(id) {
  estado.pregunta = id;
  document.querySelectorAll('[data-pregunta]').forEach((b) => {
    const si = b.dataset.pregunta === id;
    b.classList.toggle('activo', si);
    b.setAttribute('aria-pressed', si);
    // Pasos: el actual queda marcado y a la vista en la barra que se desliza
    if (b.classList.contains('paso')) {
      if (si) { b.setAttribute('aria-current', 'step'); b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
      else b.removeAttribute('aria-current');
    }
  });
  if (!id) { $('respuesta').hidden = true; quitarParadas(); }
}

// ---------------------------------------------------------------------
// Paradas: números para tocar sobre una línea (por ejemplo, el camino del agua).
// Cada opción de pregunta puede traer paradas: [{ lugar: [lng, lat], texto }].
// Al tocar una, su frase aparece en la tarjeta de respuesta, debajo del texto.
// ---------------------------------------------------------------------
let paradas = [];
let segunZoom = null; // muestra u oculta los carteles con «desdeZoom» (en la vista lejana se amontonan)

function quitarParadas() {
  for (const m of paradas) m.remove();
  paradas = [];
  if (segunZoom && typeof mapaA !== 'undefined' && mapaA) { mapaA.off('zoom', segunZoom); segunZoom = null; }
  const p = document.getElementById('respuesta-parada');
  if (p) p.hidden = true;
  const f = document.getElementById('respuesta-foto');
  if (f) f.hidden = true;
  if (typeof mapaA !== 'undefined' && mapaA && mapaA.getLayer && mapaA.getLayer('fondo-opcion')) {
    mapaA.removeLayer('fondo-opcion');
    mapaA.removeSource('fondo-opcion');
  }
}

// Carteles fijos (no se tocan) y, si traen «flecha», una flecha girada hacia donde sigue la línea.
// lado: 'derecha' o 'izquierda' del punto.
function ponerCarteles(lista) {
  for (const c of lista || []) {
    if (c.flecha !== undefined) {
      const f = el('span', 'flecha-mapa');
      f.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 20 12 15 3 20z" fill="#1f7ae0" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
      paradas.push(new maplibregl.Marker({ element: f, rotation: c.flecha, rotationAlignment: 'map' }).setLngLat(c.lugar).addTo(mapaA));
    }
    const derecha = c.lado !== 'izquierda';
    const e = el('span', 'cartel-agua', c.texto);
    if (c.desdeZoom) e.dataset.desdeZoom = c.desdeZoom;
    paradas.push(new maplibregl.Marker({ element: e, anchor: derecha ? 'left' : 'right', offset: [derecha ? 18 : -18, 0] }).setLngLat(c.lugar).addTo(mapaA));
  }
  if ((lista || []).some((c) => c.desdeZoom)) {
    segunZoom = () => {
      const z = mapaA.getZoom();
      document.querySelectorAll('.cartel-agua[data-desde-zoom]').forEach((e) => { e.style.visibility = z >= +e.dataset.desdeZoom ? '' : 'hidden'; });
    };
    mapaA.on('zoom', segunZoom);
    segunZoom();
  }
}

// Imagen del satélite propia de una opción (por ejemplo, la zona B del camino del agua), debajo de las líneas
function ponerFondoOpcion(fondo) {
  if (!fondo) return;
  let foto = document.getElementById('respuesta-foto');
  if (!foto) {
    foto = el('p', 'respuesta-foto');
    foto.id = 'respuesta-foto';
    (document.getElementById('respuesta-parada') || $('respuesta-texto')).after(foto);
  }
  foto.textContent = 'Foto del satélite: ' + fondo.fecha + ' (Sentinel-2)';
  foto.hidden = false;
  const poner = () => {
    if (mapaA.getLayer('fondo-opcion')) return;
    mapaA.addSource('fondo-opcion', { type: 'image', url: fondo.url, coordinates: fondo.esquinas });
    mapaA.addLayer({ id: 'fondo-opcion', type: 'raster', source: 'fondo-opcion' }, 'nombres');
  };
  if (mapaA.arrancado) poner(); else mapaA.once('load', poner);
}

function ponerParadas(lista) {
  if (!lista || !lista.length || typeof mapaA === 'undefined' || !mapaA) return;
  let texto = document.getElementById('respuesta-parada');
  if (!texto) {
    texto = el('p', 'respuesta-parada');
    texto.id = 'respuesta-parada';
    $('respuesta-texto').after(texto);
  }
  const propias = []; // solo los números (en «paradas» también están los carteles y flechas)
  const mostrar = (i) => {
    texto.replaceChildren(el('b', null, `Parada ${i + 1} de ${lista.length}. `), lista[i].texto);
    propias.forEach((m, j) => {
      const b = m.getElement();
      b.classList.toggle('elegida', j === i);
      b.setAttribute('aria-pressed', j === i);
    });
    // El mapa se acerca a la parada y la deja a la vista, debajo de la tarjeta
    const tarjeta = $('respuesta').getBoundingClientRect(), caja = mapaA.getContainer().getBoundingClientRect();
    const arriba = Math.max(40, Math.min(tarjeta.bottom - caja.top + 20, caja.height * 0.6));
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    mapaA.easeTo({ center: lista[i].lugar, zoom: lista[i].zoom || 10.5, padding: { top: arriba, bottom: 80, left: 40, right: 40 }, duration: suave ? 1200 : 0 });
  };
  texto.replaceChildren('Tocá los números sobre la línea azul.');
  texto.hidden = false;
  lista.forEach((parada, i) => {
    // 1 y 3 a la derecha de la línea, 2 y 4 a la izquierda: así no se pisan (o el lado que diga la parada)
    const derecha = parada.lado ? parada.lado === 'derecha' : i % 2 === 0;
    const b = el('button', 'parada ' + (derecha ? 'a-la-derecha' : 'a-la-izquierda'));
    b.append(el('span', 'parada-punto'), el('span', 'parada-pata'), el('span', 'parada-numero', String(i + 1)));
    b.type = 'button';
    b.setAttribute('aria-label', `Parada ${i + 1}: ${parada.texto}`);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', (e) => { e.stopPropagation(); mostrar(i); });
    const m = new maplibregl.Marker({ element: b, anchor: derecha ? 'left' : 'right', offset: [derecha ? -6 : 6, 0] }).setLngLat(parada.lugar).addTo(mapaA);
    propias.push(m);
    paradas.push(m);
  });
}

// Encuadra una línea entera, dejando libre el lugar de la tarjeta de respuesta (arriba)
function encuadrar(limites) {
  const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  mapaA.resize(); // por si el tamaño del mapa cambió (portada, tarjetas) y el mapa todavía no se enteró
  const tarjeta = $('respuesta').getBoundingClientRect(), caja = mapaA.getContainer().getBoundingClientRect();
  const arriba = Math.max(40, Math.min(tarjeta.bottom - caja.top + 24, caja.height * 0.55));
  mapaA.fitBounds(limites, { padding: { top: arriba, bottom: 80, left: 60, right: 60 }, duration: suave ? 1600 : 0 });
}

function volarA(lugar, zoom) {
  const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (lugar === 'tres_pozos' && typeof TERRITORIOS !== 'undefined') return mapaA.fitBounds(limitesDe(TERRITORIOS), { padding: 40, duration: suave ? 1600 : 0 });
  const centro = Array.isArray(lugar) ? lugar : lugar && lugar !== 'cuenca' && centroDe(lugar);
  if (centro) mapaA.flyTo({ center: centro, zoom: zoom || 10, duration: suave ? 1600 : 0, essential: true });
  else mapaA.fitBounds(lugar === 'jujuy' || lugar === 'region' ? REGION : ZONA, { padding: 20, duration: suave ? 1600 : 0 });
}

function elegirPregunta(id, numeroOpcion = 0) {
  const pregunta = PREGUNTAS.find((p) => p.id === id);
  const opcion = pregunta.opciones[numeroOpcion];
  const seguimiento = typeof YakuSeguimiento !== 'undefined' ? YakuSeguimiento : null; // fichas (seguimiento.js)
  if (seguimiento) seguimiento.cerrar();
  pararPlay();
  if (!$('recorrido').hidden) abrirRecorrido(false);
  $('portada').hidden = true;
  if ($('ficha').open) $('ficha').close();
  $('panel').classList.remove('abierto');
  if (!mapaA) return elegirSinMapa(id, numeroOpcion); // navegador sin WebGL (solo en modo pasos)

  // Prender solo las capas de esta opción (y las que van en todos los pasos, como el perímetro de Agua Rica)
  estado.prendidas = new Set([...opcion.capas, ...(typeof CAPAS_SIEMPRE !== 'undefined' ? CAPAS_SIEMPRE : [])]);
  if (opcion.año) estado.año = opcion.año;
  if (opcion.estacion) {
    estado.estacion = opcion.estacion;
    document.querySelectorAll('[data-estacion]').forEach((b) => b.classList.toggle('activo', b.dataset.estacion === opcion.estacion));
  }
  estado.comparando = !!opcion.comparar;
  if (opcion.comparar) [estado.añoA, estado.añoB] = opcion.comparar;
  actualizarTodo();
  marcarPregunta(id);

  // Contar la respuesta
  $('respuesta-titulo').textContent = pregunta.titulo;
  $('respuesta-texto').textContent = opcion.texto;
  $('respuesta-pie')?.remove();
  if (opcion.pie) $('respuesta-texto').after(Object.assign(el('p', 'respuesta-pie', opcion.pie), { id: 'respuesta-pie' }));
  $('respuesta-siguiente')?.remove();
  const siguiente = pasoSiguiente(id);
  if (siguiente) {
    const b = el('button', 'boton-siguiente', `Siguiente: ${siguiente.corto} ›`);
    b.id = 'respuesta-siguiente';
    b.addEventListener('click', () => elegirPregunta(siguiente.id));
    $('respuesta').append(b);
  }
  const opciones = $('respuesta-opciones');
  opciones.replaceChildren();
  opciones.hidden = pregunta.opciones.length < 2;
  pregunta.opciones.forEach((o, i) => {
    const b = el('button', i === numeroOpcion ? 'activo' : null, o.nombre);
    b.setAttribute('aria-pressed', i === numeroOpcion);
    b.addEventListener('click', () => elegirPregunta(id, i));
    opciones.append(b);
  });
  $('respuesta-numeros').hidden = !['piletas', 'catastro', 'territorio'].includes(opcion.ficha);
  fichaNumeros = opcion.ficha;
  $('respuesta').hidden = false;
  plegar($('respuesta'), $('respuesta-plegar'), 'plegada', false);
  // En el celular la fila de opciones se desliza: que se vea la elegida
  opciones.querySelector('.activo')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  // En "Antes y ahora" la tarjeta baja un poco para no tapar los años
  $('respuesta').classList.toggle('con-anos', !!opcion.comparar);

  // Opciones con fichas propias («vista»): la ficha ocupa el lugar de la tarjeta de respuesta y mueve el mapa
  quitarParadas(); // también al pasar a una hoja (por ejemplo, del agua a Alumbrera)
  if (opcion.vista && seguimiento) { verCartelesFijos(); seguimiento.abrir(opcion.vista, 1); return; }
  if (typeof mapaA !== 'undefined' && mapaA) {
    ponerFondoOpcion(opcion.fondo);
    ponerCarteles(opcion.carteles);
    ponerParadas(opcion.paradas);
  }
  verCartelesFijos();
  if (opcion.encuadre && typeof mapaA !== 'undefined' && mapaA) encuadrar(opcion.encuadre);
  else volarA(opcion.lugar, opcion.zoom);
}

// Cinco pasos en orden (Andalgalá, MODO_PASOS en preguntas.js): el que sigue a uno, o null
const hayPasos = () => typeof MODO_PASOS !== 'undefined' && MODO_PASOS;
function pasoSiguiente(id) {
  if (!hayPasos()) return null;
  const i = PREGUNTAS.findIndex((p) => p.id === id);
  return i >= 0 && i < PREGUNTAS.length - 1 ? PREGUNTAS[i + 1] : null;
}

// ---------------------------------------------------------------------
// Sin mapa (navegador sin WebGL), en modo pasos: los cinco pasos se leen igual.
// Panorama, fichas, tarjetas y Alumbrera son fotos con deslizador y textos (seguimiento.js).
// «El agua»: el texto de cada pestaña y sus paradas, o los lugares de «Agua en el cerro», como lista.
// ---------------------------------------------------------------------
function elegirSinMapa(id, numeroOpcion = 0) {
  const pregunta = PREGUNTAS.find((p) => p.id === id);
  const opcion = pregunta.opciones[numeroOpcion];
  const seg = YakuSeguimiento;
  marcarPregunta(id);
  if (opcion.vista) return seg.abrir(opcion.vista, 1);
  const partes = [el('p', 'paso-actual', seg.pasoTexto(id)), el('h2', 'titulo-hoja', pregunta.titulo)];
  if (pregunta.opciones.length > 1) {
    const fila = el('div', 'opciones-lectura');
    fila.setAttribute('role', 'group');
    fila.setAttribute('aria-label', 'Formas de mirar');
    pregunta.opciones.forEach((o, i) => {
      const b = el('button', 'boton-hoja', o.nombre);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(i === numeroOpcion));
      b.addEventListener('click', () => elegirSinMapa(id, i));
      fila.append(b);
    });
    partes.push(fila);
  }
  partes.push(el('p', 'frase-hoja', opcion.texto.replace(' Tocá cada uno para ver su ficha.', '')));
  if (opcion.paradas) {
    const lista = el('ol', 'lista-lectura');
    opcion.paradas.forEach((p) => lista.append(el('li', null, p.texto)));
    partes.push(el('h3', 'titulo-lista', 'Las paradas'), lista);
  }
  // Lugares de cada capa de «Agua en el cerro», del más cercano a la obra al más lejano (los 5 primeros)
  const km = (d) => parseFloat(String(d).replace(/^A |^Toca.*/g, '0').replace(/(\d+),(\d+) km.*/, '$1.$2').replace(/(\d+) metros.*/, (m, n) => n / 1000)) || 0;
  for (const capaId of opcion.capas) {
    const capa = capaPorId(capaId);
    if (!capa || !capa.datos) continue;
    const feats = capa.datos.features;
    if (capa.tipo !== 'aguacerro') {
      if (capa.tipo === 'poligonos') partes.push(el('h3', 'titulo-lista', `${capa.nombre}, en las cuencas de Andalgalá y Santa María: ${feats.length}`));
      continue;
    }
    if (!feats.length) continue;
    partes.push(el('h3', 'titulo-lista', `${capa.nombre}: ${feats.length}`));
    const lista = el('ul', 'lista-lectura');
    const orden = [...feats].sort((a, b) => km(a.properties.distancia) - km(b.properties.distancia));
    for (const f of orden.slice(0, 5)) {
      const li = el('li');
      li.append(el('b', null, f.properties.cartel + '. '), f.properties.seVe && capa.id !== 'vertientes_cerro' ? f.properties.seVe + ' ' : '',
        f.properties.papeles && capa.id === 'vertientes_cerro' ? f.properties.papeles + ' ' : '', f.properties.distancia || '');
      lista.append(li);
    }
    if (orden.length > 5) lista.append(el('li', null, `Y ${orden.length - 5} más, más lejos de las obras.`));
    partes.push(lista);
  }
  if (opcion.pie) partes.push(el('p', 'respuesta-pie', opcion.pie));
  partes.push(seg.botonSiguiente(id));
  seg.abrirLectura(id, partes);
}

function sinMapaConPasos(error) {
  console.error('Yaku: no se pudo crear el mapa', error);
  document.body.classList.add('sin-mapa');
  const aviso = el('p', 'aviso-sin-mapa-chico', 'Este navegador no puede mostrar el mapa. Igual podés recorrer los cinco pasos: las fotos y los textos están acá.');
  $('mapas').prepend(aviso);
  armarPreguntas();
  $('portada').hidden = true;
  const conEnlace = YakuSeguimiento && YakuSeguimiento.desdeEnlace();
  if (!conEnlace) {
    const n = Number(new URLSearchParams(location.search).get('paso')) || 1;
    elegirPregunta((PREGUNTAS[n - 1] || PREGUNTAS[0]).id);
  }
  ofrecerGuia();
}

function armarPreguntas() {
  const barra = $('preguntas');
  const portada = $('portada-botones');
  if (hayPasos()) { barra.classList.add('pasos'); barra.setAttribute('aria-label', 'Pasos'); }
  for (const [i, p] of PREGUNTAS.entries()) {
    // Botón chico de arriba (siempre visible). En modo pasos: número y nombre del paso
    const chico = el('button', hayPasos() ? 'pregunta paso' : 'pregunta');
    chico.dataset.pregunta = p.id;
    chico.setAttribute('aria-pressed', 'false');
    chico.setAttribute('aria-label', hayPasos() ? `Paso ${i + 1}: ${p.titulo}` : p.titulo);
    if (hayPasos()) chico.append(el('span', 'paso-numero', String(i + 1)), el('span', null, p.corto));
    else chico.append(iconoPregunta(p.icono), el('span', null, p.corto));
    chico.addEventListener('click', () => elegirPregunta(p.id));
    barra.append(chico);

    // Botón grande de la pantalla de inicio
    const grande = el('button', 'pregunta-grande');
    grande.dataset.pregunta = p.id;
    const textos = el('span', 'textos');
    textos.append(el('b', null, p.titulo), el('span', null, p.frase));
    grande.append(iconoPregunta(p.icono), textos);
    grande.addEventListener('click', () => elegirPregunta(p.id));
    portada.append(grande);
  }
  $('portada-cerrar').addEventListener('click', () => { $('portada').hidden = true; });
  $('portada-recorrido').addEventListener('click', () => { $('portada').hidden = true; if (typeof GUIA !== 'undefined') abrirGuia(); else abrirRecorrido(true); });
  $('respuesta-cerrar').addEventListener('click', () => { $('respuesta').hidden = true; });
  // Plegar: deja solo el título para ver más mapa (tocar el título o la flecha)
  const plegarRespuesta = () => plegar($('respuesta'), $('respuesta-plegar'), 'plegada');
  $('respuesta-plegar').addEventListener('click', plegarRespuesta);
  $('respuesta-titulo').addEventListener('click', plegarRespuesta);
  $('respuesta-tiempo').addEventListener('click', () => verTiempo(true));
  $('respuesta-numeros').addEventListener('click', () => ({ catastro: abrirFichaCatastroNumeros, territorio: () => abrirFichaTerritorio(TERRITORIOS.features[0].properties) }[fichaNumeros] || abrirFichaPiletas)());
}

// ---------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------

function actualizarTodo() {
  actualizarTiempo();
  marcarPrendidas();
  armarTarjeta();
  actualizarMapas();
  verCartelesCapas();
}

// ---------------------------------------------------------------------
// Capas de imagen que se tocan (por ejemplo, «Ambiente periglacial probable», 20/12/2026):
//   cartel:     { lugar: [lon, lat], texto, ancla, noCon } — cartel en el mapa mientras la capa está prendida
//   clicImagen: { 'r,g,b': 'texto' } — al tocar un punto pintado se abre la ficha con lo que dice ese color
// La imagen está en Web Mercator (capa.imagen.limites = oeste, sur, este, norte), así se ubica el punto.
// ---------------------------------------------------------------------
const cartelesCapas = {};
function verCartelesCapas() {
  if (!mapaA) return;
  for (const capa of CAPAS) {
    if (!capa.cartel) continue;
    // noCon: capas que ya llevan sus propios carteles; si están prendidas, este se esconde para no pisarlos
    const ver = estado.prendidas.has(capa.id) && !(capa.cartel.noCon || []).some((id) => estado.prendidas.has(id));
    if (ver && !cartelesCapas[capa.id]) {
      const e = el('span', 'cartel-capa', capa.cartel.texto);
      const ancla = capa.cartel.ancla || 'bottom';
      cartelesCapas[capa.id] = new maplibregl.Marker({ element: e, anchor: ancla, offset: [0, ancla === 'top' ? 8 : -8] }).setLngLat(capa.cartel.lugar).addTo(mapaA);
    } else if (!ver && cartelesCapas[capa.id]) {
      cartelesCapas[capa.id].remove();
      delete cartelesCapas[capa.id];
    }
  }
}
const pixelesCapas = {};
function colorEn(capa, lngLat) {
  const p = pixelesCapas[capa.id];
  if (!p || !p.listo) return null;
  const [o, s, e, n] = capa.imagen.limites;
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const x = Math.floor(((lngLat.lng - o) / (e - o)) * p.ancho);
  const y = Math.floor(((merc(n) - merc(lngLat.lat)) / (merc(n) - merc(s))) * p.alto);
  if (x < 0 || y < 0 || x >= p.ancho || y >= p.alto) return null;
  const d = p.ctx.getImageData(x, y, 1, 1).data;
  return d[3] > 0 ? `${d[0]},${d[1]},${d[2]}` : null;
}
function armarClicImagenes() {
  for (const capa of CAPAS) {
    if (!capa.clicImagen) continue;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      pixelesCapas[capa.id] = { ctx, ancho: c.width, alto: c.height, listo: true };
    };
    img.src = urlDe(capa, estado.año);
  }
  mapaA.on('click', (e) => {
    // Si se tocó otra cosa (un glaciar, una vega, un número), manda esa
    const otras = mapaA.queryRenderedFeatures(e.point).filter((f) => f.layer.type !== 'raster' && f.layer.type !== 'background' && !f.layer.id.startsWith('perimetro') && !f.layer.id.endsWith('-contorno'));
    if (otras.length) return;
    for (const capa of CAPAS) {
      if (!capa.clicImagen || !estado.prendidas.has(capa.id)) continue;
      const color = colorEn(capa, e.lngLat);
      if (color && capa.clicImagen[color]) return abrirFichaCapa(capa, capa.clicImagen[color]);
    }
  });
}

// Si el navegador no puede dibujar mapas (sin WebGL, o MapLibre no cargó), se avisa en la portada
function avisarSinMapa(error) {
  console.error('Yaku: no se pudo crear el mapa', error);
  const caja = document.querySelector('.portada-caja');
  const aviso = el('div', 'aviso-sin-mapa');
  aviso.setAttribute('role', 'alert');
  aviso.append(el('h2', null, 'Este navegador no puede mostrar el mapa'),
    el('p', null, 'Yaku necesita una función del navegador para dibujar mapas (se llama WebGL) y acá no está disponible o está apagada.'),
    el('p', null, 'Probá con otro navegador (Chrome, Firefox o Safari actualizados), o activá la «aceleración por hardware» en la configuración del navegador. En el celular, actualizá el navegador.'));
  caja.replaceChildren(...[$('buscador')].filter(Boolean), aviso); // el buscador queda, para cambiar de cuenca
  if (typeof YakuSeguimiento !== 'undefined' && YakuSeguimiento) YakuSeguimiento.sinMapa(aviso); // las fichas se leen igual
  $('portada').hidden = false;
}

function iniciar() {
  if (typeof YakuBuscador !== 'undefined') YakuBuscador.armar(); // buscador de cuencas (buscador.js): funciona aunque el mapa falle
  try {
    mapaA = crearMapa('mapa');
  } catch (error) {
    // Modo pasos (Andalgalá): los pasos se leen igual, sin mapa. Si no, el aviso en la portada.
    if (hayPasos() && typeof YakuSeguimiento !== 'undefined' && YakuSeguimiento) sinMapaConPasos(error);
    else avisarSinMapa(error);
    return;
  }
  mapaA.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  mapaA.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'top-left');

  armarPanel();
  armarTiempo();
  armarComparar();
  armarRecorrido();
  armarPreguntas();

  $('cerrar-ficha').addEventListener('click', () => $('ficha').close());
  $('ficha').addEventListener('click', (e) => { if (e.target === $('ficha')) $('ficha').close(); });

  actualizarTodo();
  ponerCartelesFijos();
  armarClicImagenes();
  // Enlace directo a una ficha (?cambio=1, ?tarjeta=1)
  const conEnlace = typeof YakuSeguimiento !== 'undefined' && YakuSeguimiento && YakuSeguimiento.desdeEnlace();
  // Modo pasos: la página abre en el paso 1 (o en el de ?paso=N)
  if (!conEnlace && hayPasos()) {
    const n = Number(new URLSearchParams(location.search).get('paso')) || 1;
    elegirPregunta((PREGUNTAS[n - 1] || PREGUNTAS[0]).id);
  }
  ofrecerGuia();
}

// Carteles que quedan siempre en el mapa (por ejemplo, el del perímetro de Agua Rica)
let verCartelesFijos = () => {};
function ponerCartelesFijos() {
  if (typeof CARTELES_FIJOS === 'undefined') return;
  const fijos = CARTELES_FIJOS.map((c) => {
    const e = el('span', c.clase || 'cartel-agua', c.texto);
    const ancla = c.ancla || 'bottom';
    new maplibregl.Marker({ element: e, anchor: ancla, offset: [0, ancla === 'top' ? 6 : -6] }).setLngLat(c.lugar).addTo(mapaA);
    return [e, c.hastaZoom || 12.5];
  });
  // De cerca (fichas de los cambios) o con paradas sobre una línea, el cartel tapaba otros: se esconde
  verCartelesFijos = () => fijos.forEach(([e, z]) => { e.style.display = mapaA.getZoom() < z && !paradas.length && !estado.fotosEnMapa ? '' : 'none'; });
  mapaA.on('zoomend', verCartelesFijos);
  verCartelesFijos();
}

iniciar();
