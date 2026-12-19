// =====================================================================
// BUSCADOR DE CUENCAS
// Arriba de «¿Qué querés saber?» y en la barra de arriba. Busca solo en la lista de
// observatorios.js, sin servicios externos. Ignora tildes, mayúsculas y errores chicos
// («andalgala», «Andalagala», «guayatayok»). Al elegir otra cuenca se abre su página:
// así nunca queda prendida una capa de la otra cuenca.
// Se carga antes que los datos: si el enlace trae ?territorio=..., salta a esa página enseguida.
// =====================================================================

const YakuBuscador = (() => {
  const OBS_ACTUAL = window.OBSERVATORIO || { id: 'salinas-grandes', raiz: '' };
  const parametros = new URLSearchParams(location.search);
  // Vista previa: en la compu propia (archivo o servidor local) o con ?borrador=1 se ven los borradores
  const vistaPrevia = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname) || parametros.has('borrador');

  const visibles = () => OBSERVATORIOS.filter((o) => o.estado === 'publicado' || vistaPrevia || o.id === OBS_ACTUAL.id);
  const actual = () => OBSERVATORIOS.find((o) => o.id === OBS_ACTUAL.id) || OBSERVATORIOS[0];

  // Texto sin tildes, en minúsculas y con espacios simples
  const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

  // Cuántas letras hay que cambiar para pasar de una palabra a otra (distancia de Levenshtein)
  function distancia(a, b) {
    let fila = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const nueva = [i];
      for (let j = 1; j <= b.length; j++) {
        nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      fila = nueva;
    }
    return fila[b.length];
  }

  // Errores permitidos según el largo de lo escrito: nada en palabras muy cortas
  const tolerancia = (n) => (n <= 3 ? 0 : n <= 6 ? 1 : 2);

  // Qué tan bien coincide lo escrito con un nombre (0 = perfecto; Infinity = no coincide)
  function puntaje(consulta, nombre) {
    const n = normalizar(nombre);
    if (n === consulta) return 0;
    if (n.startsWith(consulta)) return 0.5;
    if (n.split(' ').some((p) => p.startsWith(consulta))) return 1;
    const tol = tolerancia(consulta.length);
    if (!tol) return Infinity;
    // Contra el nombre entero, contra su comienzo y contra cada palabra o par de palabras
    const palabras = n.split(' ');
    const pedazos = [n, n.slice(0, consulta.length), ...palabras, ...palabras.slice(1).map((p, i) => palabras[i] + ' ' + p)];
    const d = Math.min(...pedazos.map((p) => distancia(consulta, p)));
    return d <= tol ? 1 + d : Infinity;
  }

  // Resultados: cada cuenca una sola vez, con el nombre que coincidió
  function buscar(texto) {
    const consulta = normalizar(texto);
    if (!consulta) return [];
    const resultados = [];
    for (const o of visibles()) {
      let mejor = { valor: Infinity };
      for (const nombre of [o.nombre, ...o.otrosNombres]) {
        const valor = puntaje(consulta, nombre);
        if (valor < mejor.valor) mejor = { valor, nombre };
      }
      if (mejor.valor < Infinity) resultados.push({ obs: o, por: mejor.nombre, valor: mejor.valor });
    }
    return resultados.sort((a, b) => a.valor - b.valor);
  }

  // Abrir la página de otra cuenca (o quedarse, si ya es esta)
  function ir(o) {
    if (o.id === OBS_ACTUAL.id) {
      modo('preguntas');
      document.querySelector('#portada-botones button')?.focus();
      return;
    }
    // Se conservan los enlaces directos a una ficha (?territorio=andalgala&cambio=1)
    const extra = '?elegida=1' + (parametros.has('borrador') ? '&borrador=1' : '')
      + ['cambio', 'tarjeta'].filter((k) => parametros.has(k)).map((k) => `&${k}=${encodeURIComponent(parametros.get(k))}`).join('');
    // Abierta como archivo (doble clic) la carpeta no abre sola su index.html: se agrega
    const pagina = location.protocol === 'file:' ? 'index.html' : '';
    location.href = ((OBS_ACTUAL.raiz || '') + o.carpeta || './') + pagina + extra;
  }

  // Enlace directo: ?territorio=andalgala abre esa página. Sin parámetro: la página que se pidió.
  const pedido = parametros.get('territorio');
  if (pedido) {
    const [primero] = buscar(pedido);
    if (primero && primero.obs.id !== OBS_ACTUAL.id && primero.valor <= 1) ir(primero.obs);
  }

  const crear = (etiqueta, clase, texto) => {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  };
  let caja, campo, lista, aviso, activo = -1, resultados = [];

  // La portada tiene dos pasos: primero el territorio, después «¿Qué querés saber?»
  // Paso 1 al abrir la raíz del sitio. Directo al paso 2 si el territorio ya se eligió
  // (página de otra cuenca, ?elegida=1 o ?territorio=...).
  function modo(cual) {
    const elegir = cual === 'territorio';
    const portada = document.getElementById('portada');
    portada.classList.toggle('eligiendo', elegir);
    document.getElementById('buscador-titulo').hidden = !elegir;
    document.getElementById('buscador-frase').hidden = !elegir;
    document.getElementById('buscador-volver').hidden = elegir;
    mensaje('');
  }

  function mensaje(texto) { aviso.textContent = texto; aviso.hidden = !texto; }

  function cerrarLista() {
    lista.hidden = true;
    campo.setAttribute('aria-expanded', 'false');
    campo.removeAttribute('aria-activedescendant');
    activo = -1;
  }

  function mostrar() {
    const texto = campo.value;
    resultados = buscar(texto);
    lista.replaceChildren();
    activo = -1;
    if (!normalizar(texto)) { cerrarLista(); mensaje(''); return; }
    if (!resultados.length) {
      cerrarLista();
      mensaje('Todavía no tenemos esa cuenca en Yaku. Estas son las que hay:');
      return;
    }
    mensaje('');
    resultados.forEach((r, i) => {
      const item = crear('li', 'buscador-opcion');
      item.id = 'buscador-opcion-' + i;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', 'false');
      const nombre = crear('b', null, r.obs.nombre);
      const detalle = normalizar(r.por) === normalizar(r.obs.nombre) ? r.obs.donde : `${r.por} · ${r.obs.donde}`;
      item.append(nombre, crear('span', null, detalle));
      if (r.obs.estado === 'borrador') item.append(crear('span', 'etiqueta-borrador', 'Borrador'));
      item.addEventListener('mousedown', (e) => e.preventDefault()); // que el campo no pierda el foco antes del clic
      item.addEventListener('click', () => ir(r.obs));
      lista.append(item);
    });
    lista.hidden = false;
    campo.setAttribute('aria-expanded', 'true');
  }

  function marcar(i) {
    const items = [...lista.children];
    if (!items.length) return;
    activo = (i + items.length) % items.length;
    items.forEach((it, k) => it.setAttribute('aria-selected', String(k === activo)));
    campo.setAttribute('aria-activedescendant', items[activo].id);
  }

  function botonCuenca(o) {
    const b = crear('button', 'boton-cuenca');
    b.type = 'button';
    b.append(crear('b', null, o.nombre), crear('span', null, o.donde));
    if (o.id === OBS_ACTUAL.id) { b.setAttribute('aria-current', 'true'); b.append(crear('span', 'etiqueta-aca', 'Estás acá')); }
    if (o.estado === 'borrador') b.append(crear('span', 'etiqueta-borrador', 'Borrador'));
    b.addEventListener('click', () => ir(o));
    return b;
  }

  function armar() {
    // Portada: campo, sugerencias y botones grandes
    caja = crear('section', 'buscador');
    caja.id = 'buscador';
    caja.setAttribute('aria-label', 'Elegir cuenca');
    const titulo = crear('h2', 'buscador-titulo', '¿Qué territorio querés mirar?');
    titulo.id = 'buscador-titulo';
    const frase = crear('p', 'buscador-frase', 'Escribí el nombre de una cuenca o de un lugar, o tocá uno de los botones.');
    frase.id = 'buscador-frase';
    const etiqueta = crear('label', 'buscador-etiqueta', 'Territorio');
    etiqueta.htmlFor = 'buscador-campo';
    // En el paso 2, una línea con el territorio elegido y «Cambiar»
    const volver = crear('div', 'buscador-volver');
    volver.id = 'buscador-volver';
    const o = actual();
    const cambiar = crear('button', 'buscador-cambiar', 'Cambiar');
    cambiar.type = 'button';
    cambiar.setAttribute('aria-label', 'Cambiar de territorio');
    cambiar.addEventListener('click', () => { modo('territorio'); campo.focus(); });
    volver.append(crear('span', null, 'Territorio:'), crear('b', null, o.nombre), cambiar);
    campo = crear('input', 'buscador-campo');
    Object.assign(campo, { id: 'buscador-campo', type: 'search', placeholder: 'Buscá una cuenca o un lugar', autocomplete: 'off', spellcheck: false });
    campo.setAttribute('role', 'combobox');
    campo.setAttribute('aria-autocomplete', 'list');
    campo.setAttribute('aria-expanded', 'false');
    campo.setAttribute('aria-controls', 'buscador-lista');
    campo.setAttribute('enterkeyhint', 'search');
    lista = crear('ul', 'buscador-lista');
    lista.id = 'buscador-lista';
    lista.setAttribute('role', 'listbox');
    lista.setAttribute('aria-label', 'Cuencas que coinciden');
    lista.hidden = true;
    aviso = crear('p', 'buscador-aviso');
    aviso.setAttribute('aria-live', 'polite');
    aviso.hidden = true;
    const botones = crear('div', 'buscador-botones');
    botones.setAttribute('role', 'group');
    botones.setAttribute('aria-label', 'Cuencas disponibles');
    visibles().forEach((o) => botones.append(botonCuenca(o)));
    const envoltura = crear('div', 'buscador-envoltura');
    envoltura.append(campo, lista);
    const eleccion = crear('div', 'buscador-eleccion');
    eleccion.append(etiqueta, envoltura, aviso, botones);
    caja.append(titulo, frase, eleccion, volver);
    document.querySelector('.portada-caja').prepend(caja);
    const yaElegida = OBS_ACTUAL.raiz || ['elegida', 'territorio', 'cambio', 'tarjeta'].some((k) => parametros.has(k));
    modo(yaElegida ? 'preguntas' : 'territorio');

    campo.addEventListener('input', mostrar);
    campo.addEventListener('blur', () => setTimeout(cerrarLista, 100));
    campo.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (lista.hidden) mostrar(); marcar(activo + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(activo - 1); }
      else if (e.key === 'Escape') cerrarLista();
      else if (e.key === 'Enter') {
        e.preventDefault();
        const r = resultados[activo >= 0 ? activo : 0];
        if (r) ir(r.obs);
        else mostrar();
      }
    });

    // Barra de arriba: en qué cuenca estás, con «Cambiar»
    const chip = crear('button', 'cuenca-actual');
    chip.id = 'cuenca-actual';
    chip.type = 'button';
    chip.setAttribute('aria-label', `Cuenca: ${o.nombre}. Cambiar de cuenca`);
    const nombreLargo = crear('span', 'cuenca-nombre solo-grande', o.nombre);
    const nombreCorto = crear('span', 'cuenca-nombre solo-chico', o.corto);
    chip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.4" fill="currentColor"/></svg>';
    chip.append(nombreLargo, nombreCorto, crear('span', 'cuenca-cambiar', 'Cambiar'));
    chip.addEventListener('click', () => {
      document.getElementById('portada').hidden = false;
      modo('territorio');
      caja.scrollIntoView({ block: 'start' });
      campo.focus();
    });
    document.querySelector('.marca').after(chip);
  }

  return { armar, buscar, normalizar };
})();
