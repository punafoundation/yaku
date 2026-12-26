// =====================================================================
// YAKU CERRADO · en cada página del mapa
// - Renueva el pase (la cookie yaku_pase) mientras la página está abierta.
// - Agrega al panel «Sobre Yaku»: con qué cuenta entraste, «Cuentas» (solo la
//   administradora) y «Salir».
// El control de verdad lo hace el servidor (functions/_middleware.js).
// =====================================================================
(function () {
  if (typeof supabase === 'undefined' || typeof YAKU_ACCESO === 'undefined') return;
  if (YAKU_ACCESO.url.includes('PEGAR-ACA')) return; // todavía sin configurar: la página anda abierta
  const sb = supabase.createClient(YAKU_ACCESO.url, YAKU_ACCESO.clave);
  const raiz = document.currentScript.src.replace(/acceso\/guardia\.js.*$/, '');

  const datosDelPase = (t) => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; } };
  function guardarPase(s) {
    const seg = Math.max(60, (s.expires_at || 0) - Math.floor(Date.now() / 1000));
    document.cookie = `yaku_pase=${s.access_token}; Path=/; Max-Age=${seg}; SameSite=Lax; Secure`;
  }
  const aEntrar = () => location.replace(raiz + 'entrar.html?volver=' + encodeURIComponent(location.pathname + location.search));

  sb.auth.onAuthStateChange((evento, sesion) => {
    if (sesion && (evento === 'TOKEN_REFRESHED' || evento === 'SIGNED_IN' || evento === 'INITIAL_SESSION')) {
      if (datosDelPase(sesion.access_token).aprobado === true) guardarPase(sesion);
      else aEntrar(); // le quitaron el acceso
    }
    if (evento === 'SIGNED_OUT') aEntrar();
  });

  function armar(sesion) {
    const panel = document.getElementById('panel');
    if (!panel || !sesion) return;
    const d = datosDelPase(sesion.access_token);
    const caja = document.createElement('div');
    caja.className = 'cuenta-yaku';
    const quien = document.createElement('p');
    quien.textContent = 'Entraste como ' + (sesion.user.user_metadata.usuario || sesion.user.email);
    caja.append(quien);
    if (d.admin === true) {
      const a = document.createElement('a');
      a.href = raiz + 'panel.html'; a.className = 'boton-acerca'; a.textContent = 'Cuentas: aprobar quién entra';
      caja.append(a);
    }
    const salir = document.createElement('button');
    salir.className = 'boton-acerca'; salir.type = 'button'; salir.textContent = 'Salir';
    salir.addEventListener('click', async () => {
      await sb.auth.signOut();
      document.cookie = 'yaku_pase=; Path=/; Max-Age=0';
      location.replace(raiz + 'entrar.html');
    });
    caja.append(salir);
    panel.append(caja);
  }

  sb.auth.getSession().then(({ data }) => {
    if (!data.session) return aEntrar();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => armar(data.session));
    else armar(data.session);
  });
})();
