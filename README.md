# CuidaPatas — App/Web (versión instalable)

Esta carpeta es la app completa (Login, Inicio, Adoptame, Encuéntrame y Cuenta
en modo "muy pronto") lista para publicarse como una web que además se puede
**instalar** desde el navegador en el celular, sin pasar por las tiendas de
Apple/Google todavía.

No hace falta instalar nada para que funcione: son archivos HTML/CSS/JS
simples. Vercel (el hosting) se encarga de todo el resto.

## 1. Probarla ahora mismo en tu computadora (opcional)

Si querés verla antes de publicarla:
1. Abrí una terminal en esta carpeta.
2. Ejecutá: `python3 -m http.server 8080`
3. Abrí `http://localhost:8080` en el navegador.

Vas a poder "iniciar sesión" con cualquier correo/contraseña: como Firebase
todavía no está conectado (ver paso 3), queda activo el **modo vista previa**,
que guarda todo en el propio navegador para que puedas recorrer toda la app.

## 2. Publicarla (Vercel)

1. Entrá a [vercel.com](https://vercel.com) e iniciá sesión con tu cuenta de GitHub.
2. "Add New..." → "Project".
3. Elegí el repositorio **cuidapatas-app**.
4. Framework Preset: dejalo en "Other" (no hace falta ningún comando de build,
   es un sitio estático).
5. "Deploy". En menos de un minuto te da una URL pública (algo como
   `cuidapatas-app.vercel.app`).
6. Esa URL ya es instalable: abrila desde el celular (Chrome en Android o
   Safari en iPhone) y el navegador va a ofrecer "Agregar a la pantalla de
   inicio" / "Añadir a inicio". Así queda como un ícono más, sin pasar por
   ninguna tienda.

Cada vez que yo suba un cambio al repositorio de GitHub, Vercel vuelve a
publicar la web sola, en 1-2 minutos. No hay que hacer nada manual.

## 3. Conectar Firebase (cuentas, mascotas, favoritos reales)

Mientras no completes este paso, la app funciona en "modo vista previa"
(los datos quedan solo en el navegador de cada persona, no se comparten).
Para que sea real:

1. Andá a [console.firebase.google.com](https://console.firebase.google.com)
   y creá un proyecto (podés llamarlo "CuidaPatas").
2. Dentro del proyecto: **Compilación → Authentication → Comenzar** →
   activá el proveedor **"Correo electrónico/contraseña"**.
3. **Compilación → Firestore Database → Crear base de datos** → modo
   producción → la región más cercana (ej. `southamerica-east1`).
4. **Compilación → Storage → Comenzar** (para las fotos de mascotas más adelante).
5. Volvé a la página principal del proyecto (ícono de engranaje ⚙️ arriba a
   la izquierda → "Configuración del proyecto").
6. Abajo, en "Tus apps", hacé clic en el ícono `</>` (Web) para crear una app
   web. Ponele de nombre "CuidaPatas Web".
7. Firebase te va a mostrar un bloque de código con `const firebaseConfig = { ... }`.
   Copiá esos valores.
8. Abrí el archivo `js/firebase-config.js` de este proyecto y reemplazá los
   valores de ejemplo (`TU_API_KEY`, etc.) por los tuyos reales. Guardá.
9. **Importante — reglas de seguridad:** abrí el archivo `firestore.rules`
   de este proyecto, copiá todo su contenido, y pegalo en Firebase Console →
   Firestore Database → pestaña **"Reglas"** → Publicar. Sin este paso,
   Firestore rechaza todas las lecturas y escrituras y la app no va a poder
   guardar nada (ni promociones, ni mascotas, ni publicaciones) aunque el
   resto esté bien configurado.
10. Subí esos cambios (yo me encargo si me pasás el contenido, o lo hacemos
   juntos la primera vez).

En cuanto `firebase-config.js` tenga tus datos reales, la app deja el modo
vista previa automáticamente y empieza a usar cuentas y datos reales,
compartidos entre todos los usuarios.

## 4. Panel de administración

Entrando con tu cuenta (`silvinabetarte_@outlook.com`), vas a ver un botón
"⚙️ Panel de administración" arriba de Inicio. Desde ahí podés cargar y
editar las promociones del carrusel y los servicios de la lista, sin tocar
código. Mientras Firebase no esté conectado, lo que cargues ahí sólo se ve
en tu propio navegador (modo vista previa) — es normal, sirve para probar
el panel; una vez conectado Firebase (pasos 3 y 9 arriba) lo que cargues
lo ven todos los usuarios reales.

Si no hay ninguna promoción activa cargada, el carrusel de Home muestra
automáticamente una serie de tips de cuidado de perros y gatos (contenido
ya preparado, pensado para que el carrusel nunca se vea vacío).

Desde el mismo panel también podés gestionar el **directorio de
veterinarias** y el **mapa de parques y espacios pet-friendly** (pestañas
"Veterinarias" y "Espacios"): agregar, corregir o borrar lugares sin tocar
código. Las dos páginas (`veterinarias.html` y `parques.html`) se abren
desde Home, tocando "Veterinarias Cercanas" o "Parques y Espacios" en la
lista de servicios. Vienen con un listado inicial real (no inventado),
relevado de directorios públicos de Uruguay (veterinarias en Montevideo,
Maldonado, Tacuarembó, Salto, Paysandú, Rivera, Artigas, Cerro Largo y
Treinta y Tres; parques y playas pet-friendly en Montevideo, Maldonado y
Rocha) — todavía no cubre los 19 departamentos, así que convine ampliarlo
de a poco desde el panel a medida que confirmes más lugares. Las
coordenadas de los parques/playas son aproximadas (el centro de la zona,
no un pin exacto) y se pueden afinar desde el mismo panel.

## 5. Qué falta (a propósito, por ahora)

- **Chat interno de Encuéntrame**: todavía no está — el mapa, publicar/
  despublicar una mascota perdida, cambiar su estado a "encontrada" y
  reportar publicaciones sí están funcionando. El chat (para coordinar
  entre quien perdió la mascota y quien cree haberla visto) queda para una
  próxima etapa.
- **Bloquear usuarios**: pendiente — es un requisito obligatorio de Apple
  antes de enviar la app a la App Store (no bloquea esta publicación web, sí
  bloqueará el envío a las tiendas más adelante). Reportar contenido sí ya
  está implementado.
- El mapa de Encuéntrame usa Leaflet + OpenStreetMap (gratis, sin necesidad
  de ninguna clave de API). Para que lo veas andar necesitás que el
  dispositivo que lo abre tenga internet normal — no se puede probar en
  este espacio de trabajo en la nube porque tiene acceso restringido a
  internet, pero funciona igual que cualquier mapa de una página web común.
- Fotos reales de mascotas en adopción: por ahora hay 3 mascotas de ejemplo
  con un cuadro de color en vez de foto. En cuanto tengas fotos/datos reales
  de refugios, se cargan ahí (por ahora a mano; más adelante con un
  formulario).
- El carrusel de cuidadores (Cuidapatas) queda para una próxima etapa, a
  pedido tuyo.

## 6. Estructura del proyecto (por si alguna vez querés mirar)

```
index.html         → Login
home.html          → Inicio (promociones/tips + servicios, editable desde admin.html)
admin.html         → Panel de administración (solo para tu cuenta)
adoptame.html      → Adoptame
encontrame.html    → Encuéntrame (feed + mapa + reportar)
veterinarias.html  → Directorio de veterinarias, filtrable por departamento
parques.html       → Mapa de parques/playas pet-friendly (pin con huella dorada)
cuenta.html        → Cuenta / perfil / Mis mascotas
privacy.html       → Política de privacidad (borrador)
terms.html         → Términos y condiciones (borrador)
firestore.rules    → Reglas de seguridad para pegar en Firebase Console
css/               → estilos (tokens.css = colores de marca, components.css = componentes)
js/                → lógica (store.js = datos, ui.js = header/nav, firebase.js = conexión a Firebase)
icons/, assets/    → ícono de la app y logo
manifest.json, service-worker.js → lo que hace que se pueda "instalar"
```

No se necesita Node, npm ni ningún instalador: son archivos que cualquier
hosting de sitios estáticos (Vercel, Firebase Hosting, GitHub Pages) puede
publicar tal cual.
