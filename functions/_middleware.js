// =====================================================================
// YAKU CERRADO · portero del servidor (Cloudflare Pages Functions)
// Corre ANTES de entregar cualquier archivo. Si la persona no tiene un pase
// válido de una cuenta aprobada, no recibe nada: la mandamos a /entrar.html.
// Así ni la página, ni los datos, ni las imágenes se pueden ver sin cuenta.
//
// Variables que se cargan en Cloudflare (Settings → Variables and Secrets):
//   SUPABASE_URL          dirección del proyecto, por ejemplo https://abcd.supabase.co
//   SUPABASE_ANON_KEY     clave pública del proyecto (anon / publishable)
//   SUPABASE_SERVICE_KEY  clave secreta (service_role): SOLO acá, nunca en la página
//   SUPABASE_JWT_SECRET   (solo si el proyecto usa la clave vieja HS256)
// =====================================================================

const COOKIE = 'yaku_pase';

// Lo único que se ve sin cuenta: la página de entrada y lo que ella necesita
const LIBRES = ['/entrar.html', '/entrar', '/api/entrar', '/img/yaku-simbolo.svg', '/favicon.ico',
  '/acceso/config.js', '/acceso/entrar.js', '/acceso/acceso.css'];

// Archivos de trabajo que nunca se entregan, ni con cuenta
const NUNCA = [/\.md$/i, /\.sql$/i, /\.py$/i, /^\/\.git/, /^\/functions\//];

export async function onRequest(ctx) {
  const { request, env, next } = ctx;
  const url = new URL(request.url);
  const ruta = url.pathname;

  if (NUNCA.some((r) => r.test(ruta))) return new Response('No encontrado', { status: 404 });
  if (LIBRES.includes(ruta)) return next();

  const pase = leerCookie(request.headers.get('Cookie') || '', COOKIE);
  const datos = pase ? await verificar(pase, env).catch(() => null) : null;

  if (datos && datos.aprobado === true) {
    const r = await next();
    const resp = new Response(r.body, r);
    resp.headers.set('Cache-Control', 'private, no-cache'); // que ningún caché compartido guarde el contenido
    resp.headers.set('X-Robots-Tag', 'noindex');
    return resp;
  }

  // Páginas: a la entrada (y después vuelve acá). Datos e imágenes: no.
  const esPagina = ruta.endsWith('/') || ruta.endsWith('.html') || (request.headers.get('Accept') || '').includes('text/html');
  if (esPagina) {
    const volver = encodeURIComponent(ruta + url.search);
    return new Response(null, { status: 302, headers: { Location: `/entrar.html?volver=${volver}`, 'Cache-Control': 'no-store' } });
  }
  return new Response('Hace falta entrar con una cuenta aprobada', { status: 401, headers: { 'Cache-Control': 'no-store' } });
}

function leerCookie(texto, nombre) {
  for (const parte of texto.split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === nombre) return v.join('=');
  }
  return null;
}

// ---------- Revisar el pase (un JWT firmado por Supabase) ----------
const b64aBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const b64aJson = (s) => JSON.parse(new TextDecoder().decode(b64aBytes(s)));

let llaves = { hasta: 0, lista: [] }; // claves públicas de Supabase, guardadas 10 minutos

async function llavePublica(kid, env) {
  if (Date.now() > llaves.hasta || !llaves.lista.some((k) => k.kid === kid)) {
    const r = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/.well-known/jwks.json');
    if (r.ok) llaves = { hasta: Date.now() + 600000, lista: (await r.json()).keys || [] };
  }
  return llaves.lista.find((k) => k.kid === kid) || null;
}

export async function verificar(pase, env) {
  const partes = pase.split('.');
  if (partes.length !== 3) return null;
  const [h, p, f] = partes;
  const cabeza = b64aJson(h);
  const datos = b64aJson(p);
  const firmado = new TextEncoder().encode(h + '.' + p);
  const firma = b64aBytes(f);
  let ok = false;

  if (cabeza.alg === 'HS256') {
    if (!env.SUPABASE_JWT_SECRET) return null;
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.SUPABASE_JWT_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    ok = await crypto.subtle.verify('HMAC', k, firma, firmado);
  } else if (cabeza.alg === 'ES256' || cabeza.alg === 'RS256') {
    const jwk = await llavePublica(cabeza.kid, env);
    if (!jwk) return null;
    const alg = cabeza.alg === 'ES256'
      ? [{ name: 'ECDSA', namedCurve: 'P-256' }, { name: 'ECDSA', hash: 'SHA-256' }]
      : [{ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, { name: 'RSASSA-PKCS1-v1_5' }];
    const k = await crypto.subtle.importKey('jwk', jwk, alg[0], false, ['verify']);
    ok = await crypto.subtle.verify(alg[1], k, firma, firmado);
  } else {
    return null; // cualquier otro tipo de firma (incluido «none») se rechaza
  }
  if (!ok) return null;

  const ahora = Math.floor(Date.now() / 1000);
  const emisor = env.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1';
  const aud = Array.isArray(datos.aud) ? datos.aud : [datos.aud];
  if (!datos.exp || datos.exp < ahora) return null;
  if (datos.iss !== emisor) return null;
  if (!aud.includes('authenticated')) return null;
  return datos;
}
