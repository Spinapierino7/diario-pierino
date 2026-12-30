# Guía para subir **Diario** a la nube (Supabase + Vercel, 100% gratis)

Tu app ya está preparada para sincronizarse entre Windows, Mac e iPhone usando **Supabase** (base de datos + login privado) y **Vercel** (hosting HTTPS gratuito para instalar la PWA).

---

## Paso 1: Crear el proyecto en Supabase (gratis)

1. Entrá a [supabase.com](https://supabase.com/) y creá una cuenta o iniciá sesión.
2. Hacé clic en **New project** y elegí un nombre (ej. `diario-pierino`), una contraseña fuerte para la base y la región más cercana (ej. `South America (São Paulo)`).
3. Cuando termine de crearse, andá a **SQL Editor → New query**.
4. Copiá todo el contenido de `supabase/schema.sql`, pegalo y tocá **Run**.
   - Esto crea la tabla `diario_state` con **Row Level Security (RLS)** activado: nadie más que tu usuario autenticado puede leer o escribir tus datos.
5. Andá a **Project Settings → API** y copiá:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public key** (NUNCA copies ni uses la `service_role` key en el frontend).

---

## Paso 2: Subir el código a GitHub

1. Creá un repositorio **privado** en GitHub (ej. `diario-pierino`).
2. En la carpeta `Organizandome`, ejecutá:
   ```powershell
   git init
   git add .
   git commit -m "Diario v1 listo para la nube"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/diario-pierino.git
   git push -u origin main
   ```
   > El archivo `.env.local` está ignorado por `.gitignore`, así que no se suben claves al repositorio.

---

## Paso 3: Publicar en Vercel (gratis, con HTTPS para PWA)

1. Entrá a [vercel.com](https://vercel.com/) con tu cuenta de GitHub.
2. Hacé clic en **Add New → Project** e importá tu repo `diario-pierino`.
3. En **Environment Variables**, agregá estas dos variables:
   - `VITE_SUPABASE_URL` = tu Project URL de Supabase
   - `VITE_SUPABASE_ANON_KEY` = tu clave pública `anon` de Supabase
4. Tocá **Deploy**. En menos de un minuto vas a tener tu URL privada `https://diario-pierino.vercel.app`.

---

## Paso 4: Activar tu cuenta y conservar lo que ya cargaste

1. Si ya cargaste datos en tu navegador **local** (`localhost`), primero abrí **Apariencia y datos → Exportar respaldo JSON** para llevarte una copia de seguridad.
2. Abrí tu nueva URL de Vercel.
3. Andá a **Apariencia y datos → Sincronización en la nube (Supabase)**:
   - Creá tu cuenta con tu correo y una contraseña (o iniciá sesión si ya la creaste).
   - Si importás tu respaldo JSON en Vercel, hacé clic en **Subir datos locales a la nube**.
   - A partir de ahí, activá **Auto-sincronización** si querés que cada cambio se suba automáticamente.
4. En tu **iPhone**, abrí la URL en Safari → botón **Compartir → Agregar a pantalla de inicio**, iniciá sesión con el mismo correo y tocá **Traer datos desde la nube**.
