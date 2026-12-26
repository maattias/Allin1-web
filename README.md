# Allin1 — versión web para portafolio

Frontend original (Next.js) sin PostgreSQL, Go ni Docker.

## Probar en tu PC (Node 20.9 o superior)
    npm install
    npm run dev
Abre http://localhost:3000. No funciona con doble clic: Next.js necesita un servidor.

## Subir a GitHub
Crea en github.com un repositorio vacío llamado `allin1-web` y, dentro de esta carpeta:

    git init
    git add .
    git commit -m "Allin1 versión web"
    git branch -M main
    git remote add origin https://github.com/maattias/allin1-web.git
    git push -u origin main

## Publicar en Vercel
1. vercel.com > Add New > Project > importa `allin1-web`.
2. Framework: Next.js. No cambies comandos ni agregues variables de entorno.
3. Deploy. Copia la dirección que aparece en "Domains".

## Qué se adaptó
- `src/lib/localBackend.ts` responde las rutas de los servicios Go usando localStorage.
- Se quitó el middleware de sesión; se entra con un perfil de ejemplo.
- Explorar también muestra tus propias publicaciones (el original las ocultaba).
- `/publicaciones` redirige a `/explorar`.
- La fuente DM Sans viene incluida; las fotos se reducen antes de guardarse.
- Se quitaron pruebas, Docker y la página interna `test-media`.

## Limitaciones
- Los datos quedan solo en ese navegador; los visitantes no se comunican entre sí.
- No hay cuentas, pagos ni custodia de dinero reales, aunque la interfaz original los mencione.
- El inicio de sesión acepta cualquier correo y clave: no ingreses claves reales.
- Las rutas dinámicas (`/publicaciones/[id]`, `/perfil/[id]`) las genera Next.js en Vercel al visitarlas,
  por eso no es una exportación estática.
- Para reiniciar los datos, borra los datos del sitio en el navegador.
