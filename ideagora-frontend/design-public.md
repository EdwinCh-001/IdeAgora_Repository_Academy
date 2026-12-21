# IdeAgora — Diseño de interfaz: pantallas públicas y de usuario

> **Dirección visual vigente:** paleta equilibrada de azul, violeta y rojo; tipografía Nunito; sin el fondo decorativo de líneas. Esta dirección reemplaza los colores y fuentes descritos en el mockup original. No debe leerse como inventario exhaustivo de pantallas implementadas. Ver `ideagora-backend/architect.md` para el inventario vigente.
>
> Las rutas y flujos descritos más abajo son el diseño objetivo cuando difieren de las rutas actuales. Para cambios visuales, prevalecen los tokens y la dirección visual vigente indicados arriba.

> **Fuente:** segundo mockup (Landing, Explorar proyectos, Quiénes somos, Login, Registro paso 1 de 3).
> **Complementa a** `design-admin.md`: mismos tokens, mismos componentes. Aquí se definen las pantallas de visitante, estudiante y director, y las que **no venían en el mockup** se diseñan con el mismo enfoque.
> Leyenda: ⚠ propuesta mía o aproximación (validar) · ❓ falta información tuya.

---

## 1. Enfoque visual (común a todo IdeAgora)

- Fondo neutro `canvas`, tarjetas blancas, esquinas redondeadas y sombra suave.
- Tipografía Nunito; azul marino para estructura, violeta/índigo para acciones principales y rojo para acentos y acciones destructivas.
- Sin patrón de líneas topográficas ni otros fondos decorativos de líneas.
- Fotografías de estudiantes en pantallas de autenticación; ilustración en el hero.
- Botones en píldora, **planos**, sin ningún contorno extra.

### Tokens añadidos a los de `design-admin.md`

| Token | Valor ⚠ | Uso |
|---|---|---|
| `navy-800` | `#29385F` | tarjetas de "Quiénes somos", footer, títulos de sección, enlaces del navbar |
| `navy-900` | `#1D2948` | hover / texto sobre fondos claros |
| `brand-600` | `#4B51B5` | acciones principales y navegación activa |
| `accent-500` | `#B92B4B` | acentos rojos, CTA y acciones destructivas |

```css
@theme {
  --color-navy-800: #1f2a5e;
  --color-navy-900: #17204a;
}
```

## 2. Regla de botones: **sin halo**

El mockup dibuja un anillo doble (contorno + borde claro) alrededor de los botones. **No se implementa.**

| Permitido | Prohibido |
|---|---|
| Relleno plano de un solo color | `ring-*`, `outline-*` en reposo, `border` de otro color alrededor del relleno |
| Cambio de tono en hover (`brand-700`) | Sombras de color, `shadow-[0_0_…]`, brillos o "glow" |
| Sombra de tarjeta normal en el contenedor, no en el botón | Doble borde, borde + anillo |

Especificación:

| Variante | Clases base (Tailwind) | Uso |
|---|---|---|
| `primary` | `bg-brand-600 text-white rounded-full h-11 px-6 font-medium hover:bg-brand-700 disabled:opacity-50` | Ingresar, Iniciar sesión, Ver proyecto |
| `accent` | `bg-accent-500 text-ink rounded-full h-11 px-6 font-medium hover:brightness-95` | "Únete y busca proyectos", Guardar |
| `ghost` | `bg-transparent text-navy-800 rounded-full px-4 hover:bg-brand-50` | acciones secundarias, **sin borde** |
| `link` | `text-brand-600 underline-offset-2 hover:underline` | ¿Olvidaste tu contraseña?, Regístrate aquí |

- Mantener contraste suficiente para texto blanco sobre rojo y violeta; usar `ink` en fondos de acento claros.
- **Foco de teclado:** solo con `focus-visible`, `outline-2 outline-offset-2 outline-brand-600`. No aparece al hacer clic con el mouse. Es lo único que se conserva por accesibilidad; si se prefiere quitarlo, hay que dar otra señal de foco (p. ej. oscurecer el relleno).
- Revisión rápida en código: buscar `ring-` y `shadow-[` dentro de `shared/ui/Button`; no debe haber coincidencias.

## 3. Layouts

| Layout | Pantallas | Estructura |
|---|---|---|
| `PublicLayout` | landing, explorar, quiénes somos, detalle de proyecto | navbar + contenido + footer |
| `AuthLayout` (pantalla dividida) | login, registro, verificar correo, recuperar contraseña | navbar + foto a la izquierda + tarjeta a la derecha |
| `UserLayout` | todo lo de estudiante/director con sesión | navbar con menú de usuario + contenido (sin sidebar) ⚠ |
| `AdminLayout` | `/admin/*` | sidebar (ver `design-admin.md`) |

### Navbar (público y de usuario)

- Izquierda: nombre de la plataforma, sin el logotipo anterior de IdeAgora.
- Centro/derecha: **Explorar · Quiénes somos · Servicios** y botón `primary` **Iniciar sesión**.
- Con sesión: Explorar · Mis proyectos · Favoritos · Invitaciones, campana de notificaciones y avatar con menú (Perfil, Hoja de vida si es director, Cerrar sesión).
- Móvil: menú hamburguesa.
- ❓ **"Servicios":** el mockup lo muestra pero no hay pantalla ni contenido. Mientras no se defina, se implementa como ancla a la sección "Por qué unirse" de la landing.

### Footer ⚠

Banda `navy-800` con logos institucionales (EPN y las universidades registradas), enlaces (Explorar, Quiénes somos, Iniciar sesión) y © año. El mockup solo lo muestra en "Quiénes somos"; se propone en todas las páginas públicas.

---

## 4. Pantallas del mockup

### 4.1 Landing (`/`)

> El mockup la rotula "HU-002", pero HU-002 es *Iniciar y cerrar sesión*; la landing no tiene HU propia.

- **Hero** (dos columnas): a la izquierda H1 violeta/índigo **"Descubre, colabora e innova compartiendo proyectos académicos"**, subtítulo y CTA rojo **"Únete y busca proyectos"** (→ `/registro`); a la derecha ilustración de estudiantes alrededor de una mesa.
- Subtítulo propuesto ⚠: "Un espacio de colaboración académica. Encuentra inspiración, conecta con tus pares y haz crecer tus ideas en un ecosistema interuniversitario."
- **"Por qué unirse"** (fondo blanco, título navy): 3 beneficios con ícono ⚠:
  1. *Descubre* — proyectos de distintas universidades en un solo lugar.
  2. *Colabora* — invita coautores y recibe retroalimentación de directores.
  3. *Publica* — da visibilidad a tu trabajo más allá de la evaluación.
- Con sesión iniciada, el CTA cambia a "Explorar proyectos".

### 4.2 Explorar proyectos (`/explorar`) — HU-012, pública

- **H1** violeta/índigo "Explorar proyectos" + buscador (campo redondeado con botón circular rojo de lupa).
- ⚠ **Barra de filtros** (no aparece en el mockup pero la HU la exige): universidad, facultad, carrera, palabras clave y orden (relevancia / fecha de publicación). En escritorio, fila bajo el buscador; en móvil, panel desplegable.
- **Grilla** de tarjetas: 3 columnas ≥1024 px, 2 en tablet, 1 en móvil. Paginación al final.
- **Tarjeta de proyecto:**
  - chip rojo arriba con la **carrera** (⚠ el mockup dice categoría; ver decisión abierta 2 de `architect.md`);
  - título (máx. 2 líneas), descripción (máx. 3 líneas);
  - pie con avatares apilados de autores, nombres y sigla(s) de universidad (ej. `EPN` o `EPN · ESPE`);
  - acciones: `primary` **Ver proyecto** (siempre) + dos botones de ícono **me gusta** (corazón) y **guardar** (marcador) con contador.
- ⚠ Se **elimina el corazón suelto** de la esquina superior (duplicaba "Me gusta"). En el mockup la tercera tarjeta muestra solo "Ver proyecto": ese es el estado del **visitante**.
- **Visitante:** los botones de ícono se ven, pero al pulsarlos aparece un modal "Inicia sesión para continuar" con botón **Iniciar sesión** y enlace **Crear cuenta** (descargar, me gusta y favoritos exigen sesión).
- Estados: cargando (6 tarjetas esqueleto), sin resultados ("No encontramos proyectos con esos filtros" + limpiar filtros), error.

### 4.3 Quiénes somos (`/quienes-somos`)

- **H1** violeta/índigo centrado. Tres bloques-tarjeta `navy-800` con texto claro:
  1. **Nuestra misión** — foto de equipo a la izquierda + texto.
  2. **Nuestro equipo directivo** — 3 fotos circulares con nombre y cargo.
  3. **Fundadores** — 2 fotos circulares con nombre y cargo.
- Footer navy con logos institucionales.
- ❓ **Contenido real:** el mockup trae nombres y fotos de ejemplo. De la tesis solo consta: dirección/Product Owner **Ing. Lorena Chulde** y desarrollo **Edwin Chusin**. Necesito que me digas quiénes salen y qué texto lleva la misión. Hasta entonces, datos de ejemplo.
- Pantalla estática (sin backend).

### 4.4 Iniciar sesión (`/iniciar-sesion`) — HU-002

- `AuthLayout`: foto de estudiante sonriente a la izquierda; tarjeta blanca a la derecha.
- Tarjeta: título violeta/índigo **"Iniciar sesión"**; campos **Correo institucional** y **Contraseña** (con botón mostrar/ocultar); enlace `link` **"¿Olvidaste tu contraseña?"** (alineado a la derecha; lleva a HU-019, Sprint 4); botón `primary` ancho completo **Ingresar**; pie: "¿No tienes una cuenta? **Regístrate aquí**".
- Reglas visibles:
  - error **genérico** ("Correo o contraseña incorrectos"), nunca dice cuál falló;
  - tras 5 intentos: aviso de bloqueo de 1 hora;
  - cuenta suspendida: mensaje con motivo y vigencia ⚠;
  - correo sin verificar: mensaje con botón "Reenviar verificación".
- Éxito → redirección por rol: administradores a `/admin`; estudiante/director a `/explorar`. El mismo login sirve para administradores.
- Móvil: se oculta la foto; la tarjeta ocupa el ancho.

### 4.5 Registro (`/registro`) — HU-005, **3 pasos** ⚠

El mockup solo muestra el paso 1 ("Paso 1 de 3", en rojo bajo el título). Los otros dos los defino yo a partir de HU-005 y del alcance:

| Paso | Contenido |
|---|---|
| **1 · Cuenta y perfil académico** *(mockup)* | Nombres y apellidos (solo letras) · Correo institucional · Contraseña · Universidad · Facultad · Carrera |
| **2 · Intereses** | chips de una lista genérica (abogacía, sistemas, ambiente…), selección múltiple, **omitible** ("Omitir por ahora") |
| **3 · Verifica tu correo** | mensaje "Te enviamos un enlace a tu correo institucional", botón **Reenviar** (con espera), enlace a "Cambiar correo" |

Detalles del paso 1:
- **Correo institucional:** al escribir, el sistema reconoce el dominio; si pertenece a una universidad **activa** aparece el indicador de éxito; si no, "Tu universidad aún no está disponible".
- **Universidad:** se **autocompleta por el dominio y queda bloqueada** (el mockup la muestra como lista; el alcance dice que se reconoce por el correo).
- **Facultad** obligatoria; **Carrera** opcional y editable después ⚠ (según lo definido en Sprint 1).
- Indicador de fuerza de contraseña y reglas (≥ 8, mayúscula, minúscula, número).
- Botón `primary` **Siguiente**. Cuenta se crea al terminar el paso 2 (o al omitirlo); el paso 3 espera la verificación.
- Foto lateral de estudiantes riendo (oculta en móvil).
- ❓ **Alias / nombre de usuario:** en tus notas aparece como alias; el mockup no lo trae. Por ahora no se pide.

### 4.6 Texto del mockup con errores (no copiar)

| En la imagen | Usar |
|---|---|
| "Quiénes Somos / Nostres Equipe Directive" | Nuestro equipo directivo |
| Títulos de tarjetas repetidos y corrupto | datos reales del catálogo |
| "Contraceña", "Corseo Insitucional" | Contraseña, Correo institucional |
| "Interes / Áreas de estudio" | Intereses y áreas de estudio |
| Etiqueta "HU-002" en la landing | sin HU |

---

## 5. Pantallas que faltan (mismo enfoque)

Todas usan `UserLayout`, tarjetas blancas, títulos violeta/índigo, botones planos y los mismos estados (cargando / vacío / error).

| Pantalla | Ruta | Rol | HU | Sprint |
|---|---|---|---|---|
| Verificar correo (resultado del enlace) | `/verificar-correo` | todos | HU-005 | 1 |
| Perfil | `/perfil` | est./dir. | HU-018 | 4 |
| Hoja de vida del director | `/perfil/hoja-de-vida` | director | HU-006 | 1 |
| Mis proyectos | `/mis-proyectos` | est./dir. | HU-007 | 2 |
| Nuevo / editar proyecto | `/mis-proyectos/nuevo` | est./dir. | HU-007 | 2 |
| Espacio del proyecto | `/mis-proyectos/:id` | participantes | HU-008, 009, 010, 014, 016 | 2–3 |
| Invitaciones | `/invitaciones` | est./dir. | HU-011 | 2 |
| Revisiones asignadas | `/revision` | director | HU-010 | 2 |
| Detalle público de proyecto | `/proyectos/:id` | todos | HU-012 | 3 |
| Favoritos | `/favoritos` | est./dir. | HU-015 | 3 |
| Notificaciones | `/notificaciones` | est./dir. | — | 2 |
| Recuperar / restablecer contraseña | `/recuperar-contrasena`, `/restablecer-contrasena/:token` | todos | HU-019 | 4 |
| 403 · 404 · cuenta suspendida | — | todos | — | 1 |

### 5.1 Mis proyectos
- H1 + botón `primary` **Nuevo proyecto**.
- Pestañas por estado: Borrador · En revisión · Aprobado · Publicado · Oculto · Suspendido (con contador).
- Tarjetas iguales a las del catálogo, más un **badge de estado** (soft pill) y menú `⋯` con acciones según estado.

### 5.2 Nuevo / editar proyecto
- Formulario en secciones dentro de una tarjeta: **Datos** (título, descripción, carrera, palabras clave) · **Archivos** (zona de carga: PDF, DOCX, ZIP, JPG, PNG; ≤ 10 MB; máx. 5; con descripción breve por archivo) · **Equipo** (invitar coautores y un director).
- Guardado como **Borrador**; botones `primary` Guardar y `ghost` Cancelar.
- Errores en línea (título duplicado en la misma universidad y carrera, formato no permitido).

### 5.3 Espacio del proyecto
- Cabecera compacta con título, estado y botón **Invitar colaborador**; la invitación se completa en un modal centrado.
- Franja resumen con equipo, documentos, observaciones y actividad; navegación horizontal subrayada inspirada en repositorios, sin tarjetas-botón.
- **Trabajar** es la vista inicial: descripción del proyecto, estado y acciones principales; adjuntos con descripción, reemplazo versionado, eliminación confirmada, historial y visor amplio.
- El director asignado encuentra la revisión y retroalimentación en el flujo de trabajo; el resto del equipo puede registrar observaciones.
- Pestañas secundarias: Resumen · Equipo · Actividad · Análisis.
- **Acción principal según estado** (un solo botón `primary` visible): Enviar a revisión (borrador) · Publicar (aprobado, solo dueño) · Ocultar / Republicar (publicado/oculto).
- Proyecto publicado: solo lectura (se muestra aviso "Para cambios, crea un proyecto nuevo").
- **Retroalimentación:** hilo cronológico, cada observación con autor, fecha, hora y tipo (documentación, contenido, metodología, resultados, técnico); no se edita ni se borra.
- **Revisión (solo director invitado):** selector Aprobado / Requiere correcciones / Rechazado + observaciones; no deja aprobar sin documentación.

### 5.4 Invitaciones
- Lista de tarjetas: proyecto, quién invita, rol propuesto (coautor o director), fecha; botones `primary` **Aceptar** y `ghost` **Rechazar**. Estados: pendiente · aceptada · rechazada.

### 5.5 Detalle público de proyecto
- Título, chip de carrera, universidad(es), autores y director, fecha de publicación, palabras clave, descripción, lista de archivos (**descarga con sesión**), me gusta / guardar con contador, menú `⋯` → **Denunciar** (con sesión).
- La retroalimentación y el historial **no** se muestran al público.

### 5.6 Favoritos
- Grilla igual al catálogo, solo de proyectos guardados; vacío: "Aún no guardaste proyectos" + botón Explorar.

### 5.7 Perfil y hoja de vida
- **Perfil:** foto, nombres, correo (solo lectura), facultad, carrera, intereses (chips editables, se pueden agregar libremente).
- **Hoja de vida (director):** resumen, áreas de especialización, títulos, experiencia, enlaces; PDF ≤ 10 MB; banner de estado: *Pendiente de validación* / *Validada* / *Rechazada* (con opción de reenviar).
- Estudiante: tarjeta "¿Eres profesor o profesional? **Solicita ser director**"; mientras espera sigue como estudiante.

### 5.8 Notificaciones
- Campana con contador y desplegable de las últimas; página completa con lista y "Marcar todo como leído".
- Solo las definidas: invitaciones, resultado de retroalimentación, aprobación, suspensión/eliminación por denuncia y me gusta.

### 5.9 Estados de cuenta y errores
- **Suspendida:** pantalla informativa con motivo y duración; solo permite cerrar sesión.
- **403 / 404:** ilustración simple, mensaje claro y botón `primary` para volver al inicio.

---

## 6. Mapa a Feature-Sliced Design

| Página | widgets | features | entities |
|---|---|---|---|
| `landing` | `public-navbar`, `hero`, `benefits-section`, `public-footer` | — | — |
| `explore` | `project-search-bar`, `project-filters`, `project-grid` | `catalog-search`, `like-toggle`, `favorite-toggle` | `project` |
| `about` | `team-section`, `public-footer` | — | — |
| `login` | `auth-split-layout` | `auth-login` | `session` |
| `register` | `auth-split-layout`, `register-stepper` | `auth-register`, `onboarding-interests`, `email-verify` | `session`, `university` |
| `my-projects` | `project-grid` | `project-create` | `project` |
| `project-editor` | `project-form`, `file-uploader` | `project-edit`, `project-file-upload`, `project-invite-coauthor` | `project` |
| `project-workspace` | `workspace-tabs`, `feedback-thread`, `review-panel` | `feedback-add`, `project-review`, `project-publish` | `project`, `user` |
| `invitations` | `invitation-list` | `invitation-respond` | `invitation` |
| `favorites` | `project-grid` | `favorite-toggle` | `project` |
| `profile` / `director-resume` | `profile-form`, `resume-form` | `profile-edit`, `director-resume-edit`, `director-request` | `user` |
| `notifications` | `notification-list`, `notification-bell` | `notification-read` | `notification` |

## 7. Responsive y accesibilidad (resumen)

- ≥1024 px: layouts completos · 768–1023: 2 columnas, filtros colapsables · <768: 1 columna, menú hamburguesa, fotos de autenticación ocultas.
- Contraste AA en todos los textos, en especial sobre rojo y sobre `navy`.
- Formularios con etiqueta visible, errores asociados al campo, mensajes en español.
- Imágenes con `alt`; las fotos decorativas llevan `alt=""`.
- Fotos e ilustraciones: usar recursos con derechos de uso (los del mockup son de ejemplo).