// =====================================================================
// SEGUIMIENTO: fichas de cambios («¿Qué cambió en el cerro?») y tarjetas
// («¿Coincide con lo que dijeron?»). Los textos están en datos/fichas.js de cada cuenca.
// Las fichas se leen aunque el mapa no cargue: no dependen de MapLibre.
// Una pregunta las abre con «vista: 'cambio'» o «vista: 'tarjeta'» en preguntas.js.
// =====================================================================

const YakuSeguimiento = (() => {
  if (typeof CAMBIOS === 'undefined') return null; // esta cuenca no tiene fichas
  const crear = (etiqueta, clase, texto) => {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  };
  const sinMarcas = (t) => t.replace(/\[\[([^\]]+)\]\]/g, '$1');
  const hayMapa = () => typeof mapaA !== 'undefined' && mapaA;
  let hoja, vistaMapa = null, actual = null;

  // Texto con palabras que se tocan: «[[huella]]» abre «Huella: camino angosto...» debajo
  function conPalabras(etiqueta, texto, clase) {
    const p = crear(etiqueta, clase);
    const partes = texto.split(/(\[\[[^\]]+\]\])/);
    for (const parte of partes) {
      const m = parte.match(/^\[\[(.+)\]\]$/);
      if (!m || !PALABRAS[m[1]]) { p.append(m ? m[1] : parte); continue; }
      const palabra = m[1];
      const b = crear('button', 'palabra', palabra);
      b.type = 'button';
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', () => {
        const ya = p.nextElementSibling && p.nextElementSibling.dataset.palabra === palabra ? p.nextElementSibling : null;
        if (ya) { ya.remove(); b.setAttribute('aria-expanded', 'false'); return; }
        const def = crear('p', 'definicion');
        def.dataset.palabra = palabra;
        def.append(crear('b', null, palabra.charAt(0).toUpperCase() + palabra.slice(1) + ': '), PALABRAS[palabra]);
        p.after(def);
        b.setAttribute('aria-expanded', 'true');
      });
      p.append(b);
    }
    return p;
  }

  // Bloque con su marca: ● Se ve · ■ Qué dicen los papeles · ○ Falta confirmar
  const MARCAS = { ve: ['●', 'Se ve'], doc: ['■', 'Qué dicen los papeles'], falta: ['○', 'Falta confirmar'] };
  function bloque(tipo, titulo, texto, fuentes) {
    const b = crear('section', 'bloque bloque-' + tipo);
    const h = crear('h3');
    h.append(crear('span', 'marca-dato', MARCAS[tipo][0]), ' ' + (titulo || MARCAS[tipo][1]));
    h.querySelector('.marca-dato').setAttribute('aria-hidden', 'true');
    b.append(h, conPalabras('p', texto));
    if (fuentes) for (const f of fuentes.filter(Boolean)) b.append(conPalabras('p', 'Fuente: ' + f, 'fuente-dato'));
    return b;
  }

  function boton(texto, clase, accion) {
    const b = crear('button', 'boton-hoja ' + (clase || ''), texto);
    b.type = 'button';
    b.addEventListener('click', accion);
    return b;
  }

  // Compartir con el menú del celular; si no hay, se copia el texto
  function compartir(titulo, frase, falta, enlace, aviso) {
    const texto = `${titulo}\n${frase}\nFalta confirmar: ${falta}\n${enlace}`;
    if (navigator.share) return navigator.share({ title: titulo, text: `${titulo}\n${frase}\nFalta confirmar: ${falta}`, url: enlace }).catch(() => {});
    navigator.clipboard?.writeText(texto).then(() => { aviso.textContent = 'Copiado. Pegalo en WhatsApp.'; }, () => { aviso.textContent = texto; });
  }

  // Comparador: se arrastra la línea; quien no pueda arrastrar tiene «Antes» y «Después».
  // Opcional (panorama y Alumbrera): c.ancho/c.alto (forma de la imagen), c.dibujo (SVG encima, en píxeles
  // de la imagen), c.cartel (texto arriba del perímetro), c.detalle (tercera vista, «Hoy en detalle»).
  const SVGNS = 'http://www.w3.org/2000/svg';
  function dibujoSVG(vista, contenido) {
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', vista);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('dibujo-foto');
    svg.innerHTML = contenido;
    return svg;
  }
  function comparador(c) {
    const caja = crear('figure', 'comparador');
    const marco = crear('div', 'comparador-marco');
    if (c.ancho) marco.style.aspectRatio = `${c.ancho} / ${c.alto}`;
    const imgA = crear('img'); imgA.src = c.antes.imagen; imgA.alt = `Antes: ${c.antes.fecha}`; imgA.loading = 'lazy';
    const imgD = crear('img', 'despues'); imgD.src = c.despues.imagen; imgD.alt = `Después: ${c.despues.fecha}`; imgD.loading = 'lazy';
    const linea = crear('span', 'comparador-linea');
    const etA = crear('span', 'etiqueta-foto izq', 'Antes · ' + (c.antes.año || c.antes.fecha));
    const etD = crear('span', 'etiqueta-foto der', (c.despues.nombre || 'Después') + ' · ' + (c.despues.año || c.despues.fecha));
    const rango = crear('input', 'comparador-rango');
    Object.assign(rango, { type: 'range', min: 0, max: 100, value: 50 });
    rango.setAttribute('aria-label', 'Mover para comparar el antes y el después');
    let verDetalle = null;
    const poner = (v) => {
      if (verDetalle) verDetalle(false);
      rango.value = v;
      imgD.style.clipPath = `inset(0 0 0 ${v}%)`;
      linea.style.left = v + '%';
      rango.setAttribute('aria-valuetext', v >= 100 ? 'Solo el antes' : v <= 0 ? 'Solo el después' : `Antes a la izquierda, después a la derecha`);
    };
    rango.addEventListener('input', () => poner(+rango.value));
    poner(50);
    marco.append(imgA, imgD);
    if (c.dibujo) marco.append(dibujoSVG(`0 0 ${c.ancho} ${c.alto}`, c.dibujo));
    for (const e of c.etiquetas || []) marco.append(e);
    marco.append(linea, etA, etD, rango);
    const botones = crear('div', 'comparador-botones');
    botones.setAttribute('role', 'group');
    botones.setAttribute('aria-label', 'Ver una sola imagen');
    botones.append(boton('Antes', '', () => poner(100)), boton(c.despues.nombre || 'Después', '', () => poner(0)));
    // Tercera vista: una foto más detallada de una parte (la caja punteada), encima de las otras dos
    if (c.detalle) {
      const d = c.detalle;
      const capa = crear('div', 'detalle-foto');
      capa.hidden = true;
      const img = crear('img'); img.src = d.imagen; img.alt = d.alt; img.loading = 'lazy';
      capa.append(img);
      if (d.dibujo) capa.append(dibujoSVG(d.vista, d.dibujo));
      capa.append(crear('span', 'etiqueta-foto izq', d.etiqueta));
      marco.append(capa);
      const b = boton(d.boton, '', () => verDetalle(true));
      verDetalle = (si) => {
        capa.hidden = !si;
        b.setAttribute('aria-pressed', String(si));
        for (const e of [linea, rango, etA, etD]) e.style.visibility = si ? 'hidden' : '';
      };
      botones.append(b);
    }
    caja.append(marco, botones);
    return caja;
  }

  // ---- Paso 1 (Panorama) y paso 5 (Alumbrera): datos/panorama.js ----
  const pasoTexto = (id) => {
    const i = typeof PREGUNTAS !== 'undefined' ? PREGUNTAS.findIndex((p) => p.id === id) : -1;
    return i >= 0 ? `Paso ${i + 1} de ${PREGUNTAS.length} · ${PREGUNTAS[i].corto}` : '';
  };
  // Botón grande al final de cada paso: «Siguiente: [paso]»
  function botonSiguiente(id) {
    const sig = typeof pasoSiguiente === 'function' ? pasoSiguiente(id) : null;
    return sig ? boton(`Siguiente: ${sig.corto} ›`, 'boton-siguiente', () => elegirPregunta(sig.id)) : null;
  }
  function datoGrande(cifra, texto, fuente) {
    const d = crear('div', 'dato-grande');
    d.append(crear('b', null, cifra), crear('span', null, texto), crear('small', null, 'Fuente: ' + fuente));
    return d;
  }
  function comoLoSabemos(lista) {
    const como = crear('details', 'como-lo-sabemos');
    como.append(crear('summary', null, 'Cómo lo sabemos'));
    const ul = crear('ul');
    lista.forEach((t) => ul.append(crear('li', null, t)));
    como.append(ul);
    return como;
  }
  const poligono = (pts, clase) => `<polygon points="${pts}" class="${clase}"/>`;

  function hojaPanorama() {
    const P = PANORAMA;
    // Cartel del perímetro: arriba de su punto más al norte
    const pts = P.perimetro.split(' ').map((s) => s.split(',').map(Number));
    const norte = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
    const cartel = crear('span', 'cartel-foto rojo', 'Grupo Minero Agua Rica · 16.867 ha');
    cartel.style.left = Math.min(Math.max(100 * norte[0] / P.ancho, 30), 70) + '%';
    cartel.style.top = (100 * norte[1] / P.alto) + '%';
    const cajaDet = P.detalle.caja.split(' ').map((s) => s.split(',').map(Number));
    const [x0, y0] = [Math.min(...cajaDet.map((p) => p[0])), Math.min(...cajaDet.map((p) => p[1]))];
    const [x1, y1] = [Math.max(...cajaDet.map((p) => p[0])), Math.max(...cajaDet.map((p) => p[1]))];
    const datos = crear('div', 'datos-grandes');
    datos.append(
      datoGrande('16.867 hectáreas', 'de concesiones mineras', 'plano de mensura; resolución 1000/2024, hoja 2'),
      datoGrande('De 250 a 1.200 m³ por día', 'Pedido de agua del río Minas', 'informe de 2026, hoja 336'),
      datoGrande('Un túnel', 'para llevar mineral a Bajo de Alumbrera', 'resolución 1000/2024, hoja 2'));
    const papeles = bloque('doc', null, 'Lo que dicen la resolución 1000/2024 y el informe de 2026:');
    papeles.append(datos);
    return [
      crear('p', 'paso-actual', pasoTexto('panorama')),
      crear('h2', 'titulo-hoja', '¿Qué es Agua Rica y cuánto ocupa?'),
      crear('p', 'frase-hoja', 'Agua Rica ocupa casi 17.000 hectáreas en las nacientes del agua de Andalgalá. Así estaba el cerro antes y así está hoy.'),
      hayFotosMapa() ? controlesFotos({ boton: 'Hoy en detalle' }) : comparador({
        ...P, despues: { ...P.despues, nombre: 'Hoy' },
        dibujo: poligono(P.perimetro, 'perimetro-sombra') + poligono(P.perimetro, 'perimetro') + poligono(P.detalle.caja, 'caja-detalle'),
        etiquetas: [cartel],
        detalle: {
          imagen: P.detalle.imagen, boton: 'Hoy en detalle',
          alt: `Hoy en detalle: zona de las obras, ${P.detalle.fecha}`,
          etiqueta: `Hoy en detalle · zona de las obras · ${P.detalle.fecha}`,
          vista: `${x0} ${y0} ${x1 - x0} ${y1 - y0}`,
          dibujo: poligono(P.perimetro, 'perimetro-sombra') + poligono(P.perimetro, 'perimetro')
        }
      }),
      bloque('ve', null, 'Caminos y zonas de tierra removida en el centro del perímetro, y un camino recto que lo cruza en el norte, que aparecieron entre 1987 y 2026. En 1987 ya se veía una zona de trabajos chica en el centro.'),
      crear('p', 'aclaracion-hoja', 'Agua Rica todavía no es una mina a cielo abierto: es un proyecto en exploración.'),
      papeles,
      bloque('falta', null, 'Qué es cada camino y cada zona removida, y desde cuándo está. Con 30 metros por punto no se ven los detalles chicos: para eso están «Hoy en detalle» y el paso 2.'),
      comoLoSabemos([
        `Antes: ${P.antes.satelite}, ${P.antes.fecha}. Hoy: ${P.despues.satelite}, ${P.despues.fecha}. Las dos a 30 metros por punto (Landsat, USGS/NASA). Es la imagen más antigua sin nubes sobre el perímetro.`,
        'Las dos imágenes tienen el mismo ajuste de brillo y contraste, calculado con las dos juntas dentro del perímetro.',
        'Las dos imágenes son de satélites distintos y de meses distintos, por eso cambia el tono general. Lo que cuenta son las formas nuevas: caminos, explanadas y zonas removidas.',
        `Hoy en detalle: Sentinel-2, ${P.detalle.fecha}, 10 metros por punto (Copernicus). Es la caja punteada blanca.`,
        'Perímetro: plano de mensura del Grupo Minero Agua Rica (expediente 271 M/08), digitalizado por Fundación Puna. La superficie coincide con la resolución 1000/2024, hoja 2.'
      ]),
      botonSiguiente('panorama'),
      pie()
    ];
  }

  function hojaAlumbrera() {
    const A = ALUMBRERA;
    let dibujo = '';
    const etiquetas = [];
    for (const c of A.cajas) {
      dibujo += poligono(c.puntos, 'caja-sombra') + poligono(c.puntos, 'caja-lugar');
      const pts = c.puntos.split(' ').map((s) => s.split(',').map(Number));
      const e = crear('span', 'cartel-foto', c.texto);
      e.style.left = (100 * (Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[0]))) / 2 / A.ancho) + '%';
      e.style.top = (100 * Math.min(...pts.map((p) => p[1])) / A.alto) + '%';
      etiquetas.push(e);
    }
    return [
      crear('p', 'paso-actual', pasoTexto('alumbrera')),
      crear('h2', 'titulo-hoja', '¿Qué dejó la minería en Alumbrera?'),
      crear('p', 'frase-hoja', 'Bajo de la Alumbrera fue una mina a cielo abierto, a unos 30 kilómetros al oeste de Agua Rica. Así estaba antes y así está hoy.'),
      hayFotosMapa() ? controlesFotos() : comparador({ ...A, despues: { ...A.despues, nombre: 'Hoy' }, dibujo, etiquetas }),
      bloque('ve', null, 'El tajo y el dique de colas que dejó la mina entre 1987 y 2026.'),
      bloque('doc', null, 'Agua Rica planea usar la planta de Alumbrera, con un túnel para llevar el mineral (resolución 1000/2024).', ['Resolución 1000 de 2024, hoja 2']),
      bloque('falta', null, 'El borde exacto del tajo: el recuadro está marcado mirando la imagen y es aproximado.'),
      comoLoSabemos([
        `Antes: ${A.antes.satelite}, ${A.antes.fecha}. Hoy: ${A.despues.satelite}, ${A.despues.fecha}. Las dos a 30 metros por punto (Landsat, USGS/NASA), con el mismo ajuste de brillo y contraste.`,
        'Dique de colas: el recuadro rodea el punto del registro de diques de colas de Glencore (27°19\'55"S, 66°33\'50"O).',
        'Tajo: ubicación aproximada, marcada por Fundación Puna mirando la imagen de 2026.',
        'Las dos imágenes son de satélites distintos y de meses distintos, por eso cambia el tono general. Lo que cuenta son las formas nuevas.'
      ]),
      pie()
    ];
  }

  function navegacion(texto, n, total, ir) {
    const nav = crear('nav', 'hoja-nav');
    nav.setAttribute('aria-label', 'Navegar');
    const volver = boton('‹ Preguntas', 'volver', () => { cerrar(); document.getElementById('portada').hidden = false; });
    const anterior = boton('‹', 'flecha', () => ir(n - 1));
    const siguiente = boton('›', 'flecha', () => ir(n + 1));
    anterior.setAttribute('aria-label', 'Anterior');
    siguiente.setAttribute('aria-label', 'Siguiente');
    anterior.disabled = !buscar(texto, n - 1);
    siguiente.disabled = !buscar(texto, n + 1);
    nav.append(...(typeof MODO_PASOS !== 'undefined' && MODO_PASOS ? [] : [volver]), anterior, crear('span', 'contador', `${n} de ${total}`), siguiente);
    return nav;
  }

  // Dirección de la página sin perder la vista previa (?borrador=1)
  const conBorrador = (q) => {
    const b = new URLSearchParams(location.search).has('borrador');
    return q ? q + (b ? '&borrador=1' : '') : location.pathname + (b ? '?borrador=1' : '');
  };

  const buscar = (tipo, n) => (tipo === 'cambio' ? CAMBIOS : TARJETAS).find((x) => x.n === n);

  function enlace(tipo, n) {
    const u = new URL(location.href);
    u.search = `?${tipo}=${n}`;
    return u.toString();
  }

  function preparar() {
    if (hoja) return;
    hoja = crear('section', 'hoja-seguimiento');
    hoja.id = 'seguimiento';
    hoja.setAttribute('aria-live', 'polite');
    hoja.hidden = true;
    (document.getElementById('mapas') || document.body).append(hoja);
  }

  function pie() {
    const p = crear('p', 'credito-hoja', CREDITO);
    return p;
  }

  function fichaCambio(n) {
    const c = buscar('cambio', n);
    const aviso = crear('p', 'aviso-hoja');
    aviso.setAttribute('aria-live', 'polite');
    const acciones = crear('div', 'acciones-hoja');
    acciones.append(
      hayMapa() && !(hayFotosMapa() && FOTOS_MAPA.cambios[c.n]) ? boton('Ver en el mapa', 'principal', () => verEnMapa(c.n)) : '', // sin mapa no va; con las fotos en el mapa, tampoco
      c.tarjeta ? boton('¿Qué dijo la empresa?', '', () => abrir('tarjeta', c.tarjeta)) : '',
      boton('Compartir', '', () => compartir(sinMarcas(c.titulo), sinMarcas(c.seVe), sinMarcas(c.falta), enlace('cambio', c.n), aviso))
    );
    const como = crear('details', 'como-lo-sabemos');
    como.append(crear('summary', null, 'Cómo lo sabemos'));
    const lista = crear('ul');
    c.comoLoSabemos.forEach((t) => lista.append(crear('li', null, t)));
    como.append(lista);
    return [
      navegacion('cambio', c.n, CAMBIOS_TOTAL, (k) => abrir('cambio', k)),
      conPalabras('h2', c.titulo, 'titulo-hoja'),
      hayFotosMapa() && FOTOS_MAPA.cambios[c.n] ? controlesFotos() : comparador(c),
      bloque('ve', null, c.seVe),
      bloque('doc', null, c.documento.texto, c.documento.fuentes),
      bloque('falta', null, c.falta),
      acciones, aviso, como, botonSiguiente('cerro'), pie()
    ];
  }

  const ETIQUETAS = { no: ['✕', 'No coincide'], parte: ['◐', 'Coincide en parte'], si: ['✓', 'Coincide'], falta: ['?', 'Falta el papel'] };
  function tarjeta(n) {
    const t = buscar('tarjeta', n);
    const aviso = crear('p', 'aviso-hoja');
    aviso.setAttribute('aria-live', 'polite');
    const cabeza = crear('div', 'cabeza-tarjeta');
    cabeza.append(crear('h2', 'titulo-hoja', t.titulo));
    if (t.etiqueta) {
      const [forma, palabra] = ETIQUETAS[t.etiqueta];
      const e = crear('span', 'etiqueta-coincide ' + t.etiqueta);
      e.append(crear('span', 'forma', forma), palabra);
      e.querySelector('.forma').setAttribute('aria-hidden', 'true');
      cabeza.append(e);
    }
    const preguntar = crear('section', 'podes-preguntar');
    preguntar.append(crear('h3', null, 'Podés preguntar:'), crear('p', null, t.pregunta));
    const acciones = crear('div', 'acciones-hoja');
    acciones.append(
      t.cambio ? boton('Ver el cambio', 'principal', () => abrir('cambio', t.cambio)) : '',
      t.sinSatelite ? crear('p', 'no-se-ve', 'Esto no se ve desde el satélite') : '',
      boton('Compartir', '', () => compartir(t.titulo, sinMarcas(t.seVe || t.dijeron.texto), sinMarcas(t.falta), enlace('tarjeta', t.n), aviso))
    );
    const partes = [
      navegacion('tarjeta', t.n, TARJETAS_TOTAL, (k) => abrir('tarjeta', k)),
      cabeza,
      bloque('doc', 'Lo que dijeron', t.dijeron.texto, [t.dijeron.fuente])
    ];
    if (t.seVe) partes.push(bloque('ve', 'Lo que se ve', t.seVe));
    partes.push(bloque('falta', 'Lo que falta saber', t.falta));
    if (t.aclaracion) partes.push(crear('p', 'aclaracion-hoja', t.aclaracion));
    partes.push(preguntar, acciones, aviso, botonSiguiente('papeles'), pie());
    return partes;
  }

  // ---- Antes y hoy en el mapa grande (pedido de Victoria, 20/12/2026) ----
  // Con mapa, las fotos van sobre el mapa entero: la de antes en el mapa de la izquierda y la de hoy en el de
  // la derecha, con la línea blanca que se arrastra (la misma de Salinas Grandes). En la hoja quedan los textos
  // y los botones «Antes», «Comparar» y «Hoy». Sin mapa (sin WebGL) sigue el comparador chico de siempre.
  const hayFotosMapa = () => hayMapa() && typeof FOTOS_MAPA !== 'undefined' && typeof crearMapa === 'function';
  let fotos = null;

  // Un punto de la imagen (en píxeles) pasado a longitud y latitud, con las cuatro esquinas de la foto
  function pxALugar(x, y, ancho, alto, esq) {
    const u = x / ancho, v = y / alto;
    const arriba = [esq[0][0] + (esq[1][0] - esq[0][0]) * u, esq[0][1] + (esq[1][1] - esq[0][1]) * u];
    const abajo = [esq[3][0] + (esq[2][0] - esq[3][0]) * u, esq[3][1] + (esq[2][1] - esq[3][1]) * u];
    return [arriba[0] + (abajo[0] - arriba[0]) * v, arriba[1] + (abajo[1] - arriba[1]) * v];
  }
  const anillo = (esq) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...esq, esq[0]]] } });
  const cuando = (mapa, fn) => (mapa === mapaA ? (mapaA.arrancado ? fn() : mapaA.once('load', () => setTimeout(fn, 0))) : (mapa.isStyleLoaded() ? fn() : mapa.once('load', fn)));

  function mapaDerecho() {
    estado.fotosEnMapa = true;
    if (!mapaB) {
      mapaB = crearMapa('mapa-b');
      enlazar(mapaA, mapaB);
    }
    document.getElementById('mapa-b').hidden = false;
    document.getElementById('comparar-linea').hidden = false;
    mapaB.resize();
    mapaB.jumpTo({ center: mapaA.getCenter(), zoom: mapaA.getZoom(), bearing: 0, pitch: 0 });
    return mapaB;
  }

  // Dónde va la línea: en el medio de la parte del mapa que no tapa la hoja
  function lineaAlMedio() {
    const caja = document.getElementById('mapas').getBoundingClientRect();
    const r = hoja.getBoundingClientRect();
    const tapa = window.innerWidth >= 700 && !hoja.hidden ? Math.max(0, r.right - caja.left) : 0;
    moverLinea((tapa + caja.width) / 2 / caja.width);
  }
  function moverLinea(p) {
    estado.posicion = p;
    ubicarLinea();
    if (fotos) fotos.botones?.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pos === (p >= 1 ? 'antes' : p <= 0 ? 'hoy' : 'medio'))));
  }

  function agregarFoto(mapa, id, url, esquinas) {
    cuando(mapa, () => {
      if (!fotos || mapa.getSource(id)) return;
      mapa.addSource(id, { type: 'image', url, coordinates: esquinas });
      const debajo = mapa.getLayer('nombres') ? 'nombres' : mapa.getStyle().layers.find((l) => !l.id.startsWith('fondo-'))?.id;
      mapa.addLayer({ id, type: 'raster', source: id, paint: { 'raster-fade-duration': 0 } }, debajo);
      fotos.capas.push([mapa, id]);
    });
  }
  function agregarLinea(mapa, id, geo, paint) {
    cuando(mapa, () => {
      if (!fotos || mapa.getSource(id)) return;
      mapa.addSource(id, { type: 'geojson', data: geo });
      mapa.addLayer({ id: id + '-sombra', type: 'line', source: id, paint: { 'line-color': '#13283d', 'line-width': (paint['line-width'] || 3) + 3, 'line-opacity': 0.55 } });
      mapa.addLayer({ id, type: 'line', source: id, paint });
      fotos.capas.push([mapa, id + '-sombra'], [mapa, id]);
    });
  }
  // Las capas del mapa de la izquierda que también van en el de la derecha (perímetro, trazos de los cambios)
  function copiarCapas(prefijos) {
    const copiar = () => cuando(mapaB, () => {
      if (!fotos) return;
      const st = mapaA.getStyle();
      for (const l of st.layers) {
        if (!prefijos.some((p) => l.id === p || l.id.startsWith(p + '-'))) continue;
        if (!mapaB.getSource(l.source)) mapaB.addSource(l.source, st.sources[l.source]);
        if (!mapaB.getLayer(l.id)) { mapaB.addLayer(l); fotos.capas.push([mapaB, l.id]); }
      }
      mostrarTrazo();
    });
    cuando(mapaA, copiar);
    mapaA.once('idle', copiar); // el perímetro y los trazos a veces se agregan un momento después
  }
  // Un cartel en los dos mapas: cada mitad muestra el suyo, así se lee de los dos lados de la línea
  // Los carteles van en una capa encima de los dos mapas: la línea no los corta
  function cartelDoble(lugar, texto, clase, ancla = 'bottom') {
    if (!fotos.capaCarteles) {
      fotos.capaCarteles = crear('div', 'carteles-fotos');
      document.getElementById('mapas').append(fotos.capaCarteles);
      fotos.ubicar = () => fotos && fotos.lista.forEach(([e, l]) => {
        const p = mapaA.project(l);
        e.style.left = p.x + 'px';
        e.style.top = p.y + 'px';
      });
      fotos.lista = [];
      mapaA.on('move', fotos.ubicar);
      mapaA.on('resize', fotos.ubicar);
    }
    const e = crear('span', clase + ' ancla-' + ancla, texto);
    fotos.capaCarteles.append(e);
    fotos.lista.push([e, lugar]);
    fotos.ubicar();
  }

  function quitarFotos() {
    if (!fotos) return;
    for (const [mapa, id] of fotos.capas.reverse()) {
      if (mapa.getLayer(id)) mapa.removeLayer(id);
      if (mapa.getSource(id) && !mapa.getStyle().layers.some((l) => l.source === id)) mapa.removeSource(id);
    }
    fotos.carteles.forEach((m) => m.remove());
    if (fotos.capaCarteles) { fotos.capaCarteles.remove(); mapaA.off('move', fotos.ubicar); mapaA.off('resize', fotos.ubicar); }
    document.body.classList.remove('fotos-en-mapa');
    for (const id of ['fondo-cambios', 'fondo-detalle']) if (mapaA.getLayer(id)) mapaA.setLayoutProperty(id, 'visibility', 'visible');
    fotos = null;
    estado.fotosEnMapa = false;
    if (typeof verCartelesFijos === 'function') verCartelesFijos();
    if (!estado.comparando) {
      document.getElementById('mapa-b').hidden = true;
      document.getElementById('comparar-linea').hidden = true;
    }
  }

  // Pone las dos fotos en el mapa. cfg: { antes:{url,esquinas,texto}, hoy:{url,esquinas,texto}, cajas:[{esquinas,texto}], detalle }
  function ponerFotos(cfg) {
    if (!hayFotosMapa()) return;
    quitarFotos();
    fotos = { capas: [], carteles: [], cfg };
    mapaDerecho();
    document.getElementById('etiqueta-a').textContent = cfg.antes.texto;
    document.getElementById('etiqueta-b').textContent = cfg.hoy.texto;
    for (const id of ['fondo-cambios', 'fondo-detalle']) if (mapaA.getLayer(id)) mapaA.setLayoutProperty(id, 'visibility', 'none');
    agregarFoto(mapaA, 'foto-antes', cfg.antes.url, cfg.antes.esquinas);
    agregarFoto(mapaB, 'foto-hoy', cfg.hoy.url, cfg.hoy.esquinas);
    copiarCapas([...(typeof CAPAS_SIEMPRE !== 'undefined' ? CAPAS_SIEMPRE : []), 'cambios', 'cambios-fondo']);
    for (const [i, c] of (cfg.cajas || []).entries()) {
      for (const mapa of [mapaA, mapaB]) agregarLinea(mapa, 'foto-caja-' + i, anillo(c.esquinas), { 'line-color': c.color || '#ffd21f', 'line-width': 3, ...(c.punteada ? { 'line-dasharray': [2, 1.5] } : {}) });
      if (c.texto) {
        const norte = c.esquinas.reduce((a, b) => (b[1] > a[1] ? b : a));
        cartelDoble([(c.esquinas[0][0] + c.esquinas[1][0]) / 2, norte[1]], c.texto, 'cartel-foto-mapa');
      }
    }
    // Los carteles fijos (el del perímetro) pasan a la capa de encima; los del mapa se esconden
    if (cfg.cartelesFijos && typeof CARTELES_FIJOS !== 'undefined') {
      for (const c of CARTELES_FIJOS) cartelDoble(c.lugar, c.texto, c.clase || 'cartel-agua', c.ancla || 'bottom');
    }
    if (typeof verCartelesFijos === 'function') verCartelesFijos();
    document.body.classList.add('fotos-en-mapa');
    requestAnimationFrame(lineaAlMedio);
  }

  // «Hoy en detalle»: la foto de 10 m encima de la de hoy, y el mapa se acerca a esa zona
  function verDetalleMapa(si, boton) {
    if (!fotos || !fotos.cfg.detalle) return;
    const d = fotos.cfg.detalle;
    boton.setAttribute('aria-pressed', String(si));
    boton.textContent = si ? 'Ver todo el perímetro' : d.boton;
    document.getElementById('etiqueta-b').textContent = si ? d.texto : fotos.cfg.hoy.texto;
    if (si) agregarFoto(mapaB, 'foto-detalle', d.url, d.esquinas);
    else {
      fotos.capas = fotos.capas.filter(([m, id]) => !(m === mapaB && id === 'foto-detalle'));
      if (mapaB.getLayer('foto-detalle')) { mapaB.removeLayer('foto-detalle'); mapaB.removeSource('foto-detalle'); }
    }
    encuadrar(si ? d.esquinas : fotos.cfg.encuadre);
    if (window.innerWidth < 700) hoja.classList.add('plegada');
  }

  // El encuadre deja libre la parte que tapa la hoja (abajo en el celular, a la izquierda en la compu)
  function encuadrar(esq, suave = true) {
    const xs = esq.map((p) => p[0]), ys = esq.map((p) => p[1]);
    const lim = [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
    const celular = window.innerWidth < 700;
    const altoMapa = mapaA.getContainer().clientHeight;
    const tapa = hoja.hidden ? 0 : hoja.classList.contains('plegada') ? 70 : Math.min(hoja.offsetHeight, altoMapa - 160);
    const padding = celular ? { top: 56, bottom: tapa + 16, left: 16, right: 16 } : { top: 70, bottom: 40, left: hoja.offsetWidth + 50, right: 50 };
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { mapaA.fitBounds(lim, { padding, duration: suave && !reducir ? 900 : 0 }); } catch (e) { /* la hoja tapa casi todo */ }
  }

  // En la hoja, en lugar del comparador chico: cómo se usa la línea y los botones
  function controlesFotos(detalle) {
    const caja = crear('div', 'controles-fotos');
    const ayuda = crear('p', 'ayuda-linea');
    ayuda.append(crear('span', 'icono-linea', '◂▸'), 'Arrastrá la línea blanca del mapa. A la izquierda, antes. A la derecha, hoy.');
    ayuda.querySelector('.icono-linea').setAttribute('aria-hidden', 'true');
    const fila = crear('div', 'comparador-botones');
    fila.setAttribute('role', 'group');
    fila.setAttribute('aria-label', 'Qué foto ver en el mapa');
    const bs = [['Antes', 'antes', 1], ['Comparar', 'medio', null], ['Hoy', 'hoy', 0]].map(([t, pos, p]) => {
      const b = boton(t, '', () => (p == null ? lineaAlMedio() : moverLinea(p)));
      b.dataset.pos = pos;
      b.setAttribute('aria-pressed', String(pos === 'medio'));
      return b;
    });
    fila.append(...bs);
    caja.append(ayuda, fila);
    if (detalle) {
      const b = boton(detalle.boton, 'boton-detalle', () => verDetalleMapa(b.getAttribute('aria-pressed') !== 'true', b));
      b.setAttribute('aria-pressed', 'false');
      caja.append(b);
    }
    if (window.innerWidth < 700) caja.append(boton('Ver el mapa entero', 'principal', () => hoja.classList.add('plegada')));
    requestAnimationFrame(() => { if (fotos) fotos.botones = bs; });
    return caja;
  }
  const cajasDePx = (lista, ancho, alto, esq) => lista.map((c) => ({
    texto: c.texto, esquinas: c.puntos.split(' ').map((s) => s.split(',').map(Number)).map(([x, y]) => pxALugar(x, y, ancho, alto, esq))
  }));
  const FOTOS_PASO = {
    panorama: () => ({
      antes: { url: PANORAMA.antes.imagen, esquinas: FOTOS_MAPA.panorama, texto: 'Antes · ' + PANORAMA.antes.año },
      hoy: { url: PANORAMA.despues.imagen, esquinas: FOTOS_MAPA.panorama, texto: 'Hoy · ' + PANORAMA.despues.año },
      cajas: [{ esquinas: FOTOS_MAPA.detalle, color: '#ffffff', punteada: true }],
      detalle: { url: PANORAMA.detalle.imagen, esquinas: FOTOS_MAPA.detalle, boton: 'Hoy en detalle', texto: 'Hoy en detalle · ' + PANORAMA.detalle.fecha },
      cartelesFijos: true,
      encuadre: FOTOS_MAPA.panorama
    }),
    alumbrera: () => ({
      antes: { url: ALUMBRERA.antes.imagen, esquinas: FOTOS_MAPA.alumbrera, texto: 'Antes · ' + ALUMBRERA.antes.año },
      hoy: { url: ALUMBRERA.despues.imagen, esquinas: FOTOS_MAPA.alumbrera, texto: 'Hoy · ' + ALUMBRERA.despues.año },
      cajas: cajasDePx(ALUMBRERA.cajas, ALUMBRERA.ancho, ALUMBRERA.alto, FOTOS_MAPA.alumbrera),
      encuadre: FOTOS_MAPA.alumbrera
    }),
    cambio: (c) => ({
      antes: { url: c.antes.imagen, esquinas: FOTOS_MAPA.cambios[c.n], texto: 'Antes · ' + c.antes.fecha },
      hoy: { url: c.despues.imagen, esquinas: FOTOS_MAPA.cambios[c.n], texto: 'Después · ' + c.despues.fecha },
      encuadre: FOTOS_MAPA.cambios[c.n]
    })
  };

  // ---- Vista del mapa para fichas y tarjetas ----
  // Solo los cambios (sin límites de cuencas ni ríos), sobre la imagen «después» de cada cambio, con la fecha
  // a la vista, su número y su cartel. (El fondo general es de 2024 y ahí varios cambios todavía no están.)
  // «Ocultar el trazo» deja ver solo la foto, para que cada quien compruebe que el cambio está.
  function prepararMapa(tipo, n) {
    if (typeof marcarPregunta === 'function') marcarPregunta(tipo === 'cambio' ? 'cerro' : 'papeles');
    if (!hayMapa()) return;
    const quiero = ['cambios', ...(typeof CAPAS_SIEMPRE !== 'undefined' ? CAPAS_SIEMPRE : [])];
    if (typeof estado !== 'undefined' && (estado.prendidas.size !== quiero.length || quiero.some((c) => !estado.prendidas.has(c)))) {
      estado.prendidas = new Set(quiero);
      actualizarTodo();
    }
    const elegido = tipo === 'cambio' ? n : buscar('tarjeta', n).cambio || null;
    if (!vistaMapa) {
      vistaMapa = { carteles: [], oculto: false };
      const caja = crear('div', 'controles-cambios');
      vistaMapa.fecha = crear('p', 'fecha-fondo');
      vistaMapa.boton = boton('Ocultar el trazo', 'boton-trazo', () => { vistaMapa.oculto = !vistaMapa.oculto; mostrarTrazo(); });
      caja.append(vistaMapa.fecha, vistaMapa.boton);
      mapaA.getContainer().append(caja);
      vistaMapa.caja = caja;
    }
    // Tarjetas de agua: no hay nada que mirar en el satélite, así que no se muestran la fecha ni el botón
    vistaMapa.caja.style.display = elegido ? '' : 'none';
    ponerFondo(FONDO_DE_CAMBIO[elegido || 1]);
    ponerDetalle(elegido || 1);
    // Carteles: el número de cada cambio; el elegido, además, con su texto
    vistaMapa.carteles.forEach((m) => m.remove());
    vistaMapa.carteles = [];
    for (const f of CAMBIOS_GEO.features) {
      const k = f.properties.n;
      const ficha = CAMBIOS.find((c) => c.n === k);
      const pts = puntosDe(f.geometry);
      const norte = pts.reduce((a, b) => (b[1] > a[1] ? b : a)); // el cartel va arriba del trazo, sin taparlo
      const b = crear('button', 'cartel-cambio' + (k === elegido ? ' elegido' : ''));
      b.type = 'button';
      b.setAttribute('aria-label', `Cambio ${k}: abrir su ficha`);
      b.append(crear('span', 'numero', String(k)));
      if (k === elegido) b.append((ficha && ficha.cartel) || 'Cambio (trazo aproximado)');
      b.addEventListener('click', (e) => { e.stopPropagation(); abrir('cambio', k); });
      vistaMapa.carteles.push(new maplibregl.Marker({ element: b, anchor: 'bottom', offset: [0, -10] }).setLngLat(norte).addTo(mapaA));
    }
    ponerPozos(elegido);
    if (!vistaMapa.ajuste) { vistaMapa.ajuste = ajustarCarteles; mapaA.on('moveend', ajustarCarteles); mapaA.on('resize', ajustarCarteles); }
    ajustarCarteles();
    mostrarTrazo();
  }

  // Pozos de la resolución 1000/2024 (datos/cambios.js): el ART23-03 en amarillo, los otros dos blancos y más chicos.
  // En la ficha 1 el ART23-03 lleva su cartel, debajo del punto (arriba va el cartel de la huella).
  const POZO_DESTACADO = 'ART23-03';
  function ponerPozos(elegido) {
    if (typeof POZOS_RES1000 === 'undefined') return;
    const poner = () => {
      if (!vistaMapa) return;
      if (!mapaA.getSource('pozos-res1000')) {
        mapaA.addSource('pozos-res1000', { type: 'geojson', data: POZOS_RES1000 });
        const destacado = ['==', ['get', 'nombre'], POZO_DESTACADO];
        mapaA.addLayer({
          id: 'pozos-res1000', type: 'circle', source: 'pozos-res1000',
          paint: {
            'circle-radius': ['case', destacado, 9, 6],
            'circle-color': ['case', destacado, '#ffd21f', '#ffffff'],
            'circle-stroke-color': '#13283d', 'circle-stroke-width': 2.5
          }
        });
      }
      mapaA.moveLayer('pozos-res1000'); // arriba del trazo
    };
    if (mapaA.arrancado) poner(); else mapaA.once('load', () => setTimeout(poner, 0));
    if (elegido !== 1) return;
    const f = POZOS_RES1000.features.find((x) => x.properties.nombre === POZO_DESTACADO);
    const e = crear('span', 'cartel-pozo', 'Pozo ART23-03 (resolución 1000/2024)');
    e.dataset.abajo = '1';
    vistaMapa.carteles.push(new maplibregl.Marker({ element: e, anchor: 'top', offset: [0, 12] }).setLngLat(f.geometry.coordinates).addTo(mapaA));
  }

  // Que ningún cartel se salga de la pantalla ni quede debajo de la fecha y el botón del trazo:
  // primero se corre de costado; si no entra al lado de los botones, baja hasta quedar debajo.
  function ajustarCarteles() {
    if (!vistaMapa) return;
    const caja = mapaA.getContainer();
    const ancho = caja.clientWidth, base = caja.getBoundingClientRect();
    const r = vistaMapa.caja && vistaMapa.caja.style.display !== 'none' ? vistaMapa.caja.getBoundingClientRect() : null;
    const ctl = r && { der: r.right - base.left, abajo: r.bottom - base.top };
    for (const m of vistaMapa.carteles) {
      const e = m.getElement();
      const p = mapaA.project(m.getLngLat()), w = e.offsetWidth, h = e.offsetHeight;
      let izq = Math.min(Math.max(p.x - w / 2, 8), ancho - w - 8);
      const arriba = e.dataset.abajo ? p.y + 12 : p.y - 10 - h; // casi todos cuelgan hacia arriba de su punto
      let bajar = 0;
      if (ctl && arriba < ctl.abajo + 6 && izq < ctl.der + 6) {
        if (ctl.der + 8 + w <= ancho - 8) izq = ctl.der + 8;
        else bajar = ctl.abajo + 8 - arriba;
      }
      e.style.translate = `${Math.round(izq - (p.x - w / 2))}px ${Math.round(bajar)}px`;
    }
  }

  // Cambia la imagen de fondo (una por fecha «después») y su fecha a la vista
  function ponerFondo(clave) {
    const f = typeof FONDOS_CAMBIOS !== 'undefined' && FONDOS_CAMBIOS[clave];
    if (!f) return;
    vistaMapa.fecha.textContent = 'Imagen del satélite: ' + f.fecha;
    const poner = () => {
      if (!vistaMapa || vistaMapa.fondo === clave) return;
      if (mapaA.getLayer('fondo-cambios')) { mapaA.removeLayer('fondo-cambios'); mapaA.removeSource('fondo-cambios'); }
      mapaA.addSource('fondo-cambios', { type: 'image', url: f.url, coordinates: f.esquinas });
      const debajo = mapaA.getStyle().layers.find((l) => !l.id.startsWith('fondo-'));
      mapaA.addLayer({ id: 'fondo-cambios', type: 'raster', source: 'fondo-cambios' }, debajo ? debajo.id : undefined);
      if (fotos) mapaA.setLayoutProperty('fondo-cambios', 'visibility', 'none'); // con antes y hoy en el mapa, este fondo de 2026 no va
      vistaMapa.fondo = clave;
    };
    if (mapaA.arrancado) poner(); else mapaA.once('load', poner);
  }

  // Recorte nítido alrededor del cambio elegido, encima del fondo general (que va comprimido a 150 kB
  // y ahí las huellas finas se pierden). Es la misma imagen y la misma fecha.
  function ponerDetalle(n) {
    const d = typeof DETALLE_DE_CAMBIO !== 'undefined' && DETALLE_DE_CAMBIO[n];
    if (!d) return;
    const poner = () => {
      if (!vistaMapa) return;
      if (mapaA.getLayer('fondo-detalle')) { mapaA.removeLayer('fondo-detalle'); mapaA.removeSource('fondo-detalle'); }
      mapaA.addSource('fondo-detalle', { type: 'image', url: d.url, coordinates: d.esquinas });
      const debajo = mapaA.getStyle().layers.find((l) => !l.id.startsWith('fondo-'));
      mapaA.addLayer({ id: 'fondo-detalle', type: 'raster', source: 'fondo-detalle' }, debajo ? debajo.id : undefined);
      if (fotos) mapaA.setLayoutProperty('fondo-detalle', 'visibility', 'none'); // con antes y hoy en el mapa, este fondo de 2026 no va
    };
    if (mapaA.arrancado) poner(); else mapaA.once('load', poner);
  }

  // Mostrar u ocultar el trazo y los carteles (la fecha queda siempre)
  function mostrarTrazo() {
    if (!vistaMapa) return;
    const ver = !vistaMapa.oculto;
    vistaMapa.boton.textContent = ver ? 'Ocultar el trazo' : 'Mostrar el trazo';
    vistaMapa.boton.setAttribute('aria-pressed', String(!ver));
    vistaMapa.carteles.forEach((m) => { m.getElement().style.visibility = ver ? '' : 'hidden'; });
    const aplicar = () => {
      for (const m of [mapaA, fotos && mapaB].filter(Boolean)) {
        for (const id of ['cambios', 'cambios-fondo', 'pozos-res1000']) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', ver ? 'visible' : 'none');
      }
    };
    if (mapaA.arrancado) aplicar(); else mapaA.once('load', () => setTimeout(aplicar, 0));
  }

  function sacarVistaMapa() {
    if (hayMapa()) quitarFotos();
    if (!vistaMapa) return;
    vistaMapa.carteles.forEach((m) => m.remove());
    vistaMapa.caja.remove();
    if (vistaMapa.ajuste && hayMapa()) { mapaA.off('moveend', ajustarCarteles); mapaA.off('resize', ajustarCarteles); }
    if (hayMapa()) {
      if (mapaA.getLayer('fondo-cambios')) { mapaA.removeLayer('fondo-cambios'); mapaA.removeSource('fondo-cambios'); }
      if (mapaA.getLayer('fondo-detalle')) { mapaA.removeLayer('fondo-detalle'); mapaA.removeSource('fondo-detalle'); }
      if (mapaA.getLayer('pozos-res1000')) { mapaA.removeLayer('pozos-res1000'); mapaA.removeSource('pozos-res1000'); }
      for (const id of ['cambios', 'cambios-fondo']) if (mapaA.getLayer(id)) mapaA.setLayoutProperty(id, 'visibility', 'visible');
    }
    vistaMapa = null;
  }
  const puntosDe = (g) => JSON.stringify(g.coordinates).match(/-?\d+\.?\d*,-?\d+\.?\d*/g).map((s) => s.split(',').map(Number));

  function limitesDeCambio(n) {
    const f = typeof CAMBIOS_GEO !== 'undefined' && CAMBIOS_GEO.features.find((x) => x.properties.n === n);
    if (!f) return null;
    const pts = puntosDe(f.geometry);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
  }

  function volar(n, suave = true) {
    const lim = limitesDeCambio(n);
    if (!hayMapa() || !lim) return;
    // En la ficha 1 entran también los tres pozos de la resolución 1000/2024
    if (n === 1 && typeof POZOS_RES1000 !== 'undefined') {
      for (const f of POZOS_RES1000.features) {
        const [x, y] = f.geometry.coordinates;
        lim[0][0] = Math.min(lim[0][0], x); lim[0][1] = Math.min(lim[0][1], y);
        lim[1][0] = Math.max(lim[1][0], x); lim[1][1] = Math.max(lim[1][1], y);
      }
    }
    const celular = window.innerWidth < 700;
    const alto = hoja.classList.contains('plegada') || hoja.hidden ? 90 : Math.min(hoja.offsetHeight, window.innerHeight * 0.75);
    const padding = celular ? { top: 150, bottom: alto + 30, left: 40, right: 40 } : { top: 150, bottom: 60, left: hoja.offsetWidth + 60, right: 60 };
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { mapaA.fitBounds(lim, { padding, maxZoom: 15, duration: suave && !reducir ? 1400 : 0 }); } catch (e) { /* hoja demasiado alta para el mapa: no se mueve */ }
  }

  function verEnMapa(n) {
    hoja.classList.add('plegada');
    volar(n);
  }

  // Paso 1 y paso 5: una hoja sola, con el mapa detrás encuadrando el lugar
  const HOJAS_PASO = { panorama: () => hojaPanorama(), alumbrera: () => hojaAlumbrera() };
  function abrirPaso(tipo) {
    preparar();
    sacarVistaMapa();
    actual = { tipo, n: 0 };
    hoja.classList.remove('plegada');
    hoja.classList.toggle('con-fotos', !!hayFotosMapa());
    hoja.replaceChildren(...HOJAS_PASO[tipo]().filter(Boolean));
    const franja = boton('', 'franja-plegada', () => { hoja.classList.remove('plegada'); });
    franja.append(crear('span', null, pasoTexto(tipo)), crear('b', null, ' · Ver'));
    hoja.prepend(franja);
    hoja.hidden = false;
    hoja.scrollTop = 0;
    document.getElementById('portada').hidden = true;
    const r = document.getElementById('respuesta'); if (r) r.hidden = true;
    if (typeof marcarPregunta === 'function') marcarPregunta(tipo);
    if (hayFotosMapa()) {
      const cfg = FOTOS_PASO[tipo]();
      ponerFotos(cfg);
      encuadrar(cfg.encuadre, false);
    } else if (hayMapa()) {
      const lim = tipo === 'alumbrera'
        ? [[ALUMBRERA.limites[0][0], -27.46], [-66.23, ALUMBRERA.limites[1][1]]] // Alumbrera y Agua Rica juntas
        : [[-66.3675, -27.4477], [-66.2409, -27.2764]];
      // En el celular la hoja tapa la parte de abajo: el lugar se encuadra en la franja de mapa que queda arriba
      const celular = window.innerWidth < 700;
      const altoMapa = mapaA.getContainer().clientHeight;
      const tapa = Math.min(hoja.offsetHeight, altoMapa - 120);
      const padding = celular ? { top: 12, bottom: tapa + 12, left: 24, right: 24 } : { top: 60, bottom: 60, left: hoja.offsetWidth + 60, right: 60 };
      try { mapaA.fitBounds(lim, { padding, duration: 0 }); } catch (e) { /* la hoja tapa casi todo: no se mueve */ }
    }
    hoja.querySelector('h2')?.setAttribute('tabindex', '-1');
    hoja.querySelector('h2')?.focus({ preventScroll: true });
    history.replaceState(null, '', conBorrador(`?paso=${tipo === 'panorama' ? 1 : PREGUNTAS.findIndex((p) => p.id === tipo) + 1}`));
  }

  function abrir(tipo, n = 1) {
    if (HOJAS_PASO[tipo]) return abrirPaso(tipo);
    preparar();
    if (!buscar(tipo, n)) return;
    actual = { tipo, n };
    hoja.classList.remove('plegada');
    hoja.classList.toggle('con-fotos', tipo === 'cambio' && !!hayFotosMapa());
    hoja.replaceChildren(...(tipo === 'cambio' ? fichaCambio(n) : tarjeta(n)).filter(Boolean));
    // Plegada: una franja con el título para volver a abrir la ficha
    const franja = boton('', 'franja-plegada', () => { hoja.classList.remove('plegada'); });
    franja.append(crear('span', null, tipo === 'cambio' ? `Cambio ${n}` : `Tarjeta ${n}`), crear('b', null, ' · Ver la ficha'));
    hoja.prepend(franja);
    hoja.hidden = false;
    hoja.scrollTop = 0;
    document.getElementById('portada').hidden = true;
    const r = document.getElementById('respuesta'); if (r) r.hidden = true;
    prepararMapa(tipo, n);
    if (tipo === 'cambio' && hayFotosMapa() && FOTOS_MAPA.cambios[n]) {
      const cfg = FOTOS_PASO.cambio(buscar('cambio', n));
      ponerFotos(cfg);
      encuadrar(cfg.encuadre);
    } else if (tipo === 'cambio') { if (hayMapa()) quitarFotos(); volar(n); }
    else if (hayMapa()) quitarFotos();
    if (tipo !== 'cambio') {
      if (buscar('tarjeta', n).cambio) volar(buscar('tarjeta', n).cambio);
    }
    hoja.querySelector('h2')?.setAttribute('tabindex', '-1');
    hoja.querySelector('h2')?.focus({ preventScroll: true });
    history.replaceState(null, '', conBorrador(`?${tipo}=${n}`));
  }

  function cerrar() {
    if (!hoja) return;
    hoja.hidden = true;
    sacarVistaMapa();
    if (actual) history.replaceState(null, '', conBorrador(''));
    actual = null;
  }

  // Sin mapa (sin WebGL): botones para leer igual las fichas
  function sinMapa(contenedor) {
    const caja = crear('div', 'sin-mapa-fichas');
    caja.append(crear('p', null, 'Igual podés leer las fichas:'),
      boton('¿Qué cambió en el cerro?', 'principal', () => abrir('cambio', 1)),
      boton('¿Coincide con lo que dijeron?', '', () => abrir('tarjeta', 1)));
    contenedor.append(caja);
  }

  // Enlace directo a una ficha: ?cambio=1 o ?tarjeta=1
  function desdeEnlace() {
    const p = new URLSearchParams(location.search);
    for (const tipo of ['cambio', 'tarjeta']) if (p.has(tipo)) { abrir(tipo, Number(p.get(tipo)) || 1); return true; }
    return false;
  }

  // Sin mapa (sin WebGL), modo pasos: «El agua» se lee como texto y listas en la misma hoja
  function abrirLectura(id, partes) {
    preparar();
    sacarVistaMapa();
    actual = { tipo: 'lectura', n: 0 };
    hoja.classList.remove('plegada');
    hoja.replaceChildren(...partes.filter(Boolean), pie());
    hoja.hidden = false;
    hoja.scrollTop = 0;
    document.getElementById('portada').hidden = true;
    hoja.querySelector('h2')?.setAttribute('tabindex', '-1');
    hoja.querySelector('h2')?.focus({ preventScroll: true });
    const i = PREGUNTAS.findIndex((p) => p.id === id);
    history.replaceState(null, '', conBorrador(`?paso=${i + 1}`));
  }

  return { abrir, cerrar, sinMapa, desdeEnlace, abrirLectura, pasoTexto, botonSiguiente };
})();
