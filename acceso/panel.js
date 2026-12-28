// =====================================================================
// YAKU CERRADO · panel de cuentas (solo la administradora)
// Lista las cuentas y permite aprobar o quitar el acceso.
// La base de datos solo deja ver y cambiar esto a quien es admin.
// =====================================================================
const sb = supabase.createClient(YAKU_ACCESO.url, YAKU_ACCESO.clave);
const lista = document.getElementById('lista');

function avisar(texto, tipo) {
  const a = document.getElementById('aviso');
  a.hidden = !texto; a.textContent = texto || ''; a.className = 'aviso' + (tipo ? ' ' + tipo : '');
}
const celda = (texto) => { const td = document.createElement('td'); td.textContent = texto; return td; };
const fecha = (f) => new Date(f).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });

async function cargar() {
  const { data: sesion } = await sb.auth.getSession();
  if (!sesion.session) return location.replace('entrar.html?volver=/panel.html');
  const { data, error } = await sb.from('perfiles').select('id,nombre,apellido,usuario,mail,documento,lugar,pertenece_org,organizacion,completo,aprobado,admin,creado').order('aprobado').order('creado', { ascending: false });
  if (error) return avisar('No se pudo leer la lista: ' + error.message, 'error');
  const yo = sesion.session.user.id;
  if (!data.some((p) => p.id === yo && p.admin)) return avisar('Esta página es solo para la administradora de Yaku.', 'error');
  const espera = data.filter((p) => !p.aprobado).length;
  avisar(espera ? `${espera} cuenta${espera > 1 ? 's' : ''} esperando aprobación.` : 'No hay cuentas esperando.', espera ? '' : 'ok');
  lista.replaceChildren(...data.map((p) => {
    const tr = document.createElement('tr');
    const estado = document.createElement('td');
    const et = document.createElement('span');
    et.className = 'etiqueta ' + (p.aprobado ? 'si' : 'espera');
    et.textContent = p.admin ? 'Administradora' : p.aprobado ? 'Aprobada' : p.completo ? 'Esperando' : 'Sin completar datos';
    estado.append(et);
    const accion = document.createElement('td');
    if (!p.admin) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.aprobado ? 'Quitar acceso' : 'Aprobar';
      if (p.aprobado) b.className = 'suave';
      b.addEventListener('click', () => cambiar(p, !p.aprobado, b));
      accion.append(b);
    }
    const org = p.pertenece_org ? p.organizacion : p.pertenece_org === false ? 'No' : '';
    tr.append(celda(`${p.nombre} ${p.apellido}`.trim()), celda(p.documento || ''), celda(p.lugar || ''), celda(org),
      celda(p.mail), celda(fecha(p.creado)), estado, accion);
    return tr;
  }));
}

async function cambiar(p, aprobar, boton) {
  boton.disabled = true;
  const { error } = await sb.from('perfiles').update({ aprobado: aprobar, aprobado_el: aprobar ? new Date().toISOString() : null }).eq('id', p.id);
  if (error) { boton.disabled = false; return avisar('No se pudo guardar: ' + error.message, 'error'); }
  await cargar();
}

cargar();
