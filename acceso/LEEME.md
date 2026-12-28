# Yaku cerrado: cómo se prende

Yaku pasa a ser un espacio cerrado. Para verlo hay que entrar **con Google (Gmail)** o con **usuario y contraseña**, completar un miniformulario (nombre, apellido, DNI u otro documento, de dónde es y si es parte de una organización de base o colectivo) y esperar que Fundación Puna apruebe la cuenta.

**Datos personales:** el DNI y los demás datos se piden con aviso y aceptación (Ley 25.326). Los ve solo la administradora. Si alguien pide que se borren, se borra su cuenta en Supabase (Authentication → Users).

## Cómo funciona

- **Supabase** guarda las cuentas y dice si cada una está aprobada.
- **Cloudflare Pages** sirve la página. Antes de entregar cualquier archivo (la página, los datos, las imágenes), un «portero» (`functions/_middleware.js`) revisa el pase de la persona. Sin cuenta aprobada no recibe nada.
- GitHub queda **privado**: si no, cualquiera podría leer los datos ahí.

Las dos cuentas son gratis. Las crea Victoria (Claude no crea cuentas ni maneja claves secretas).

## Pasos

1. **Supabase** (supabase.com): crear cuenta y un proyecto nuevo llamado «yaku», región São Paulo.
2. En Supabase, **SQL Editor → New query**: pegar todo `acceso/supabase.sql` y tocar **Run**.
3. **Authentication → Hooks → Customize Access Token (JWT) Claims**: elegir `public.claims_yaku` y prenderlo.
4. **Authentication → Sign In / Providers → Email**: apagar «Confirm email» (la aprobación manual ya filtra). Para que funcione «Me olvidé la contraseña» con cualquier mail, más adelante hay que cargar un servicio de mail propio (SMTP, por ejemplo Resend, gratis): el de Supabase solo manda mails al equipo del proyecto.
5. **Project Settings → API**: copiar la dirección (Project URL) y la clave pública (anon o publishable). Esas dos van en `acceso/config.js` (son públicas). La clave secreta (service_role) **no se comparte**: va solo en Cloudflare (paso 7).
6. **Cloudflare** (cloudflare.com): crear cuenta. **Workers & Pages → Create → Pages → Connect to Git** → repositorio `punafoundation/yaku`, rama `plataforma-cerrada`. Sin comando de construcción; carpeta de salida: `/`.
7. En el proyecto de Cloudflare, **Settings → Variables and Secrets**:
   - `SUPABASE_URL` = la Project URL
   - `SUPABASE_ANON_KEY` = la clave pública
   - `SUPABASE_SERVICE_KEY` = la clave secreta (tipo «Secret»)
8. En Supabase, **Authentication → URL Configuration**: Site URL = la dirección que dio Cloudflare (por ejemplo `https://yaku.pages.dev`); en Redirect URLs agregar `https://yaku.pages.dev/entrar.html**`.
8b. **Entrar con Google** (una sola vez, con la cuenta de Google de Fundación Puna):
   - En console.cloud.google.com crear un proyecto «Yaku».
   - **Google Auth Platform → Branding**: nombre «Yaku», mail de soporte de la fundación. **Audience**: External, y después «Publish app» (con nombre, mail y perfil no hace falta verificación).
   - **Clients → Create client → Web application**. En «Authorized redirect URIs» poner `https://TU-PROYECTO.supabase.co/auth/v1/callback`.
   - Copiar el Client ID y el Client Secret y pegarlos en Supabase: **Authentication → Sign In / Providers → Google** (prenderlo). El secret lo pega Victoria.
9. Abrir la dirección de Cloudflare, **crear tu cuenta** y después, en el SQL Editor de Supabase, hacerte administradora:
   `update public.perfiles set admin = true, aprobado = true, aprobado_el = now() where mail = 'TU_MAIL';`
10. Probar: entrar, ver el mapa, abrir «Sobre Yaku → Cuentas».
11. Recién entonces: **apagar GitHub Pages** y **pasar el repositorio a privado** (la dirección vieja deja de andar).

## Aprobar cuentas

«Sobre Yaku» → «Cuentas: aprobar quién entra». Las nuevas aparecen arriba como «Esperando».
«Quitar acceso» corta la entrada; si la persona tiene Yaku abierto, se corta en menos de una hora.
