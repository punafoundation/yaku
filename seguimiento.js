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

  // Comparador: se arrastra la línea; quien no pueda arrastrar tiene «Antes» y «Después»
  function comparador(c) {
    const caja = crear('figure', 'comparador');
    const marco = crear('div', 'comparador-marco');
    const imgA = crear('img'); imgA.src = c.antes.imagen; imgA.alt = `Antes: ${c.antes.fecha}`; imgA.loading = 'lazy';
    const imgD = crear('img', 'despues'); imgD.src = c.despues.imagen; imgD.alt = `Después: ${c.despues.fecha}`; imgD.loading = 'lazy';
    const linea = crear('span', 'comparador-linea');
    const etA = crear('span', 'etiqueta-foto izq', 'Antes · ' + c.antes.fecha);
    const etD = crear('span', 'etiqueta-foto der', 'Después · ' + c.despues.fecha);
    const rango = crear('input', 'comparador-rango');
    Object.assign(rango, { type: 'range', min: 0, max: 100, value: 50 });
    rango.setAttribute('aria-label', 'Mover para comparar el antes y el después');
    const poner = (v) => {
      rango.value = v;
      imgD.style.clipPath = `inset(0 0 0 ${v}%)`;
      linea.style.left = v + '%';
      rango.setAttribute('aria-valuetext', v >= 100 ? 'Solo el antes' : v <= 0 ? 'Solo el después' : `Antes a la izquierda, después a la derecha`);
    };
    rango.addEventListener('input', () => poner(+rango.value));
    poner(50);
    marco.append(imgA, imgD, linea, etA, etD, rango);
    const botones = crear('div', 'comparador-botones');
    botones.setAttribute('role', 'group');
    botones.setAttribute('aria-label', 'Ver una sola imagen');
    botones.append(boton('Antes', '', () => poner(100)), boton('Después', '', () => poner(0)));
    caja.append(marco, botones);
    return caja;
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
    nav.append(volver, anterior, crear('span', 'contador', `${n} de ${total}`), siguiente);
    return nav;
  }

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
      boton('Ver en el mapa', 'principal', () => verEnMapa(c.n)),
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
      comparador(c),
      bloque('ve', null, c.seVe),
      bloque('doc', null, c.documento.texto, c.documento.fuentes),
      bloque('falta', null, c.falta),
      acciones, aviso, como, pie()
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
    partes.push(preguntar, acciones, aviso, pie());
    return partes;
  }

  // ---- Vista del mapa para fichas y tarjetas ----
  // Solo los cambios (sin límites de cuencas ni ríos), sobre la imagen «después» de cada cambio, con la fecha
  // a la vista, su número y su cartel. (El fondo general es de 2024 y ahí varios cambios todavía no están.)
  // «Ocultar el trazo» deja ver solo la foto, para que cada quien compruebe que el cambio está.
  function prepararMapa(tipo, n) {
    if (typeof marcarPregunta === 'function') marcarPregunta(tipo === 'cambio' ? 'cerro' : 'papeles');
    if (!hayMapa()) return;
    if (typeof estado !== 'undefined' && (estado.prendidas.size !== 1 || !estado.prendidas.has('cambios'))) {
      estado.prendidas = new Set(['cambios']);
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
    };
    if (mapaA.arrancado) poner(); else mapaA.once('load', poner);
  }

  // Mostrar u ocultar el trazo y los carteles (la fecha queda siempre)
  function mostrarTrazo() {
    const ver = !vistaMapa.oculto;
    vistaMapa.boton.textContent = ver ? 'Ocultar el trazo' : 'Mostrar el trazo';
    vistaMapa.boton.setAttribute('aria-pressed', String(!ver));
    vistaMapa.carteles.forEach((m) => { m.getElement().style.visibility = ver ? '' : 'hidden'; });
    const aplicar = () => {
      for (const id of ['cambios', 'cambios-fondo', 'pozos-res1000']) if (mapaA.getLayer(id)) mapaA.setLayoutProperty(id, 'visibility', ver ? 'visible' : 'none');
    };
    if (mapaA.arrancado) aplicar(); else mapaA.once('load', () => setTimeout(aplicar, 0));
  }

  function sacarVistaMapa() {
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

  function abrir(tipo, n = 1) {
    preparar();
    if (!buscar(tipo, n)) return;
    actual = { tipo, n };
    hoja.classList.remove('plegada');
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
    if (tipo === 'cambio') volar(n);
    else if (buscar('tarjeta', n).cambio) volar(buscar('tarjeta', n).cambio);
    hoja.querySelector('h2')?.setAttribute('tabindex', '-1');
    hoja.querySelector('h2')?.focus({ preventScroll: true });
    history.replaceState(null, '', `?${tipo}=${n}`);
  }

  function cerrar() {
    if (!hoja) return;
    hoja.hidden = true;
    sacarVistaMapa();
    if (actual) history.replaceState(null, '', location.pathname);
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

  return { abrir, cerrar, sinMapa, desdeEnlace };
})();
