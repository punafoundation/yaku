// =====================================================================
// YAKU CERRADO · entrar con usuario (o mail) y contraseña
// Supabase solo sabe entrar con mail. Acá buscamos el mail del usuario en el
// servidor, con la clave secreta, para que los mails nunca queden a la vista.
// Devuelve la sesión de Supabase (o un error que no dice si el usuario existe).
// =====================================================================

const MAL = () => new Response(JSON.stringify({ error: 'Usuario o contraseña incorrectos.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });

export async function onRequestPost({ request, env }) {
  let cuerpo;
  try { cuerpo = await request.json(); } catch { return MAL(); }
  const usuario = String(cuerpo.usuario || '').trim().toLowerCase();
  const contrasena = String(cuerpo.contrasena || '');
  if (!usuario || !contrasena || usuario.length > 200 || contrasena.length > 200) return MAL();

  const base = env.SUPABASE_URL.replace(/\/$/, '');
  let mail = usuario;
  if (!usuario.includes('@')) {
    const r = await fetch(`${base}/rest/v1/perfiles?select=mail&usuario=eq.${encodeURIComponent(usuario)}`, {
      // Las claves nuevas (sb_secret_…) van solo en «apikey»; las viejas (JWT) también como Bearer
      headers: env.SUPABASE_SERVICE_KEY.startsWith('eyJ')
        ? { apikey: env.SUPABASE_SERVICE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}` }
        : { apikey: env.SUPABASE_SERVICE_KEY }
    });
    const filas = r.ok ? await r.json() : [];
    if (!filas.length) { await new Promise((ok) => setTimeout(ok, 400)); return MAL(); }
    mail = filas[0].mail;
  }

  const r = await fetch(`${base}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json',
      // para que Supabase cuente los intentos por persona y no por servidor
      'X-Forwarded-For': request.headers.get('CF-Connecting-IP') || '' },
    body: JSON.stringify({ email: mail, password: contrasena })
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) {
    const sinConfirmar = /confirm/i.test(datos.msg || datos.error_description || datos.error_code || '');
    if (sinConfirmar) return new Response(JSON.stringify({ error: 'Todavía no confirmaste tu mail. Buscá el mail de Yaku (mirá también en «spam»).' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    return MAL();
  }
  return new Response(JSON.stringify({ access_token: datos.access_token, refresh_token: datos.refresh_token }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}
