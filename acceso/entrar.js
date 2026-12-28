// =====================================================================
// YAKU CERRADO · página de entrada
// Entrar, crear cuenta, recuperar contraseña y «esperando aprobación».
// Cuando la cuenta está aprobada, guarda el pase en una cookie (yaku_pase)
// que el portero del servidor (functions/_middleware.js) revisa en cada archivo.
// =====================================================================

const sb = supabase.createClient(YAKU_ACCESO.url, YAKU_ACCESO.clave);
const $ = (id) => document.getElementById(id);
const VISTAS = ['entrar', 'crear', 'olvido', 'nueva', 'datos', 'espera'];

// Adónde volver después de entrar: solo rutas de este mismo sitio
function destino() {
  const v = new URLSearchParams(location.search).get('volver') || '/';
  return v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/entrar') ? v : '/';
}

function ver(nombre) {
  VISTAS.forEach((v) => { $('vista-' + v).hidden = v !== nombre; });
  avisar('');
}

function avisar(texto, tipo) {
  const a = $('aviso');
  a.hidden = !texto;
  a.textContent = texto || '';
  a.className = 'aviso' + (tipo ? ' ' + tipo : '');
}

function datosDelPase(token) {
  try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; }
}

function guardarPase(sesion) {
  const segundos = Math.max(60, (sesion.expires_at || 0) - Math.floor(Date.now() / 1000));
  document.cookie = `yaku_pase=${sesion.access_token}; Path=/; Max-Age=${segundos}; SameSite=Lax; Secure`;
}

// Con una sesión: primero el miniformulario (una vez); si está aprobada, adelante; si no, a la espera
async function seguir(sesion) {
  if (!sesion) return ver('entrar');
  const { data: perfil } = await sb.from('perfiles').select('completo,nombre').eq('id', sesion.user.id).maybeSingle();
  if (perfil && !perfil.completo) {
    if (perfil.nombre && !$('d-nombre').value) $('d-nombre').value = perfil.nombre;
    return ver('datos');
  }
  if (datosDelPase(sesion.access_token).aprobado === true) {
    guardarPase(sesion);
    location.replace(destino());
  } else {
    ver('espera');
  }
}

async function ocupado(boton, tarea) {
  boton.disabled = true;
  try { await tarea(); } finally { boton.disabled = false; }
}

// ---------- Entrar ----------
$('form-entrar').addEventListener('submit', (e) => {
  e.preventDefault();
  ocupado(e.submitter, async () => {
    avisar('Entrando…');
    const r = await fetch('/api/entrar', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario: $('e-usuario').value, contrasena: $('e-clave').value }) });
    const datos = await r.json().catch(() => ({}));
    if (!r.ok) return avisar(datos.error || 'No se pudo entrar. Probá de nuevo.', 'error');
    const { data, error } = await sb.auth.setSession({ access_token: datos.access_token, refresh_token: datos.refresh_token });
    if (error) return avisar('No se pudo entrar. Probá de nuevo.', 'error');
    seguir(data.session);
  });
});

// ---------- Crear cuenta ----------
$('form-crear').addEventListener('submit', (e) => {
  e.preventDefault();
  ocupado(e.submitter, async () => {
    const usuario = $('c-usuario').value.trim().toLowerCase();
    if ($('c-clave').value !== $('c-clave2').value) return avisar('Las dos contraseñas no son iguales.', 'error');
    const libre = await sb.rpc('usuario_libre', { u: usuario });
    if (libre.error) return avisar('No se pudo revisar el usuario. Probá de nuevo.', 'error');
    if (libre.data === false) return avisar('Ese usuario ya existe. Elegí otro.', 'error');
    const { data, error } = await sb.auth.signUp({
      email: $('c-mail').value.trim(),
      password: $('c-clave').value,
      options: { data: { usuario }, emailRedirectTo: location.origin + '/entrar.html' }
    });
    if (error) return avisar(/registered|exists/i.test(error.message) ? 'Ya hay una cuenta con ese mail.' : 'No se pudo crear la cuenta: ' + error.message, 'error');
    e.target.reset();
    if (data.session) return seguir(data.session); // sin confirmación por mail: sigue al miniformulario
    ver('entrar');
    avisar('Listo. Te mandamos un mail: abrilo y tocá el enlace para confirmar. Después, Fundación Puna aprueba tu cuenta.', 'ok');
  });
});

// ---------- Entrar con Google ----------
$('con-google').addEventListener('click', async () => {
  avisar('Abriendo Google…');
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google',
    options: { redirectTo: location.origin + '/entrar.html' + (location.search.includes('volver=') ? location.search : '') } });
  if (error) avisar('No se pudo abrir Google. Probá de nuevo.', 'error');
});

// ---------- Miniformulario ----------
document.querySelectorAll('input[name="d-org"]').forEach((r) => r.addEventListener('change', () => {
  const si = document.querySelector('input[name="d-org"]:checked')?.value === 'si';
  $('d-org-cual').hidden = !si;
  $('d-organizacion').required = si;
}));
$('form-datos').addEventListener('submit', (e) => {
  e.preventDefault();
  ocupado(e.submitter, async () => {
    const si = document.querySelector('input[name="d-org"]:checked')?.value === 'si';
    const { error } = await sb.rpc('completar_perfil', {
      p_nombre: $('d-nombre').value, p_apellido: $('d-apellido').value, p_documento: $('d-documento').value,
      p_lugar: $('d-lugar').value, p_pertenece: si, p_organizacion: si ? $('d-organizacion').value : null });
    if (error) return avisar('No se pudo guardar. Revisá que estén todos los datos.', 'error');
    const { data } = await sb.auth.getSession();
    await seguir(data.session);
    avisar('Gracias. Ahora Fundación Puna revisa tu pedido.', 'ok');
  });
});

// ---------- Me olvidé la contraseña ----------
$('form-olvido').addEventListener('submit', (e) => {
  e.preventDefault();
  ocupado(e.submitter, async () => {
    await sb.auth.resetPasswordForEmail($('o-mail').value.trim(), { redirectTo: location.origin + '/entrar.html' });
    avisar('Si ese mail tiene cuenta, te llega un enlace en unos minutos (mirá también en «spam»).', 'ok');
  });
});

$('form-nueva').addEventListener('submit', (e) => {
  e.preventDefault();
  ocupado(e.submitter, async () => {
    const { data, error } = await sb.auth.updateUser({ password: $('n-clave').value });
    if (error) return avisar('No se pudo guardar: ' + error.message, 'error');
    avisar('Contraseña guardada.', 'ok');
    const s = await sb.auth.getSession();
    setTimeout(() => seguir(s.data.session), 800);
  });
});

// ---------- Esperando aprobación ----------
$('probar').addEventListener('click', (e) => ocupado(e.target, async () => {
  const { data, error } = await sb.auth.refreshSession(); // trae el pase nuevo, con la aprobación al día
  if (error) return ver('entrar');
  if (datosDelPase(data.session.access_token).aprobado !== true) avisar('Todavía no está aprobada.', 'error');
  else seguir(data.session);
}));
$('salir').addEventListener('click', async () => {
  await sb.auth.signOut();
  document.cookie = 'yaku_pase=; Path=/; Max-Age=0';
  ver('entrar');
});

document.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => ver(b.dataset.ir)));

// ---------- Al abrir ----------
let recuperando = false;
sb.auth.onAuthStateChange((evento) => {
  if (evento === 'PASSWORD_RECOVERY') { recuperando = true; ver('nueva'); }
});

(async () => {
  if (new URLSearchParams(location.search).get('salir') !== null) {
    await sb.auth.signOut();
    document.cookie = 'yaku_pase=; Path=/; Max-Age=0';
    return ver('entrar');
  }
  // Si ya había una sesión (el pase venció), se renueva sola y vuelve adonde estaba
  const { data } = await sb.auth.getSession();
  if (recuperando) return;
  if (data.session) {
    const r = await sb.auth.refreshSession();
    if (!recuperando) seguir(r.data.session || null);
  } else {
    ver('entrar');
  }
})();
