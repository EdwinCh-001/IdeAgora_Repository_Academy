# tasks.md — Estado actual y trabajo pendiente

> Inventario contrastado con `ideagora-backend/src`, `ideagora-frontend/src`, `prisma/schema.prisma` y los scripts disponibles. `[x]` indica que la capacidad está presente en el código actual; no implica que todo el producto esté terminado ni sustituye la validación requerida para futuros cambios.
>
> La propuesta visual y paleta en `../design-public.md` y `../design-admin.md` se mantienen sin cambios. No son tareas de rediseño.

## Hecho — identidad, cuentas y administración

### Base del proyecto

- [x] Backend NestJS + TypeScript con PostgreSQL/Prisma.
- [x] Frontend React + TypeScript + Vite.
- [x] Cliente Axios compartido, restauración de sesión y manejo de access token.
- [x] Validación HTTP global y guards de JWT/roles.
- [x] Scripts disponibles de build, lint y pruebas backend.
- [x] Incorporar runner Vitest y pruebas automatizadas iniciales del frontend.
- [x] Backend organizado por contextos, casos de uso y adaptadores; puertos de almacenamiento y prueba de límites arquitectónicos.
- [x] Frontend reorganizado en capas FSD (`app`, `pages`, `widgets`, `entities`, `features`, `shared`) con APIs públicas y prueba de dependencias entre capas/slices.
- [ ] Completar el aislamiento de Clean Architecture en backend: desacoplar los casos de uso de decoradores y excepciones de Nest.
- [ ] Evaluar migración de rutas manuales de `App.tsx` a un router si el alcance futuro lo requiere.

### HU-001 — universidades y administración local

- [x] Backend: listar/consultar/crear/actualizar, baja lógica y reactivación de universidades.
- [x] Backend: sedes y dominios; invitaciones de administradores locales, reenvío y foto.
- [x] Backend: registro de acciones administrativas en auditoría.
- [x] Frontend: vista de gestión de universidades y flujo de invitación.
- [ ] Verificar aceptación del flujo de extremo a extremo con SMTP real antes de despliegue.

### HU-002 y HU-005 — sesión, registro y verificación

- [x] Backend: inicio, refresh con rotación, cierre/revocación de sesión y bootstrap de admin global.
- [x] Backend: registro de estudiantes, opciones académicas/intereses, verificación y reenvío de correo.
- [x] Backend: aceptación de invitación de administrador local.
- [x] Frontend: login, registro, verificación y aceptación de invitación admin.
- [x] Mensaje de login genérico, bloqueo temporal y refresh por cookie `HttpOnly`.
- [x] Recuperación/restablecimiento de contraseña con flujo HTTP, token de 30 minutos de un solo uso, correo no bloqueante y UI.

### HU-003 — estructura académica

- [x] Backend: consulta y gestión de facultades/carreras dentro del ámbito del admin local.
- [x] Backend: activar/inactivar facultades y carreras con validación de duplicados.
- [x] Frontend: pantalla de estructura académica.

### HU-004 — gestión de usuarios

- [x] Backend: listado, suspensión y reactivación, con alcance por rol/ámbito.
- [x] Backend: motivo, confirmación, auditoría y revocación de sesiones al suspender.
- [x] Frontend: vista administrativa y formularios de suspensión/reactivación.

### HU-006 — hoja de vida del director

- [x] Backend: consulta/edición de perfil, documentos PDF protegidos y revisión del admin local.
- [x] Frontend: edición de hoja de vida y cola de revisión.
- [x] Revisión y carga de documentos limitadas por rol.

## Hecho — proyectos y comunidad (backend y frontend)

### HU-007 / HU-008 / HU-011 — proyectos y colaboración

- [x] Backend: modelo Prisma de proyectos, miembros, invitaciones, archivos, retroalimentación y revisiones.
- [x] Backend: CRUD de proyectos con alcance académico derivado del actor y permisos del dueño.
- [x] Backend: estados `DRAFT`, `IN_REVIEW`, `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`, `PUBLISHED` y `HIDDEN`, con auditoría de transiciones.
- [x] Backend: invitaciones por correo para `COLLABORATOR` y `DIRECTOR`, listado de invitaciones propias, aceptación/rechazo y cancelación.
- [x] Backend: límite aplicado de 5 participantes activos por proyecto, contando al dueño; el director asignado se valida aparte.
- [x] Backend: estudiantes y directores pueden crear proyectos; facultad y carrera se validan contra la universidad/sede activa del actor.
- [x] Frontend: creación, edición y gestión básica de proyectos conectadas a la API.
- [x] Frontend: espacio del proyecto con gestión de participantes e invitaciones, además de la bandeja de invitaciones recibidas.
- [x] Frontend: crear/editar sin seleccionar facultad ni carrera; el backend usa los datos académicos actuales de la cuenta.
- [x] Frontend/backend: tras aceptar, el proyecto aparece en la lista del colaborador o director; el director puede revisar proyectos en `IN_REVIEW`.
- [x] Sincronizar la base local y establecer migraciones formales de Prisma para desarrollo y despliegue.

### HU-010 / HU-009 / HU-016 / HU-014 — ciclo de revisión y archivos

- [x] Backend: envío a revisión solo por el dueño, con director aceptado y al menos un archivo vigente.
- [x] Backend: revisión exclusiva del director asignado, con decisiones `APPROVED`, `CHANGES_REQUESTED` y `REJECTED`.
- [x] Backend: retroalimentación cronológica append-only para dueño, colaboradores y director; sin endpoints de edición o borrado.
- [x] Backend: publicación y ocultamiento por el dueño; el detalle público solo expone proyectos publicados y la descarga pública exige autenticación.
- [x] Backend: carga, descarga y versionado de archivos PDF, DOCX, ZIP, JPG y PNG, hasta 10 MB por archivo y 5 archivos lógicos vigentes por proyecto, con validación por firma real del contenido.
- [x] Frontend: carga/descarga de archivos, retroalimentación y revisión desde el espacio del proyecto.
- [x] Frontend: vista dedicada del historial y descarga de versiones anteriores.
- [x] Frontend: detalle público del proyecto y enlaces desde el catálogo.

## Hecho — catálogo e interacción (backend y frontend)

### HU-012 / HU-015 — catálogo e interacción

- [x] Backend: `GET /public/projects` paginado, con búsqueda por texto y filtros por universidad, sede, facultad, carrera y palabra clave.
- [x] Backend: orden por publicación reciente, más antiguo o título; solo expone proyectos `PUBLISHED`.
- [x] Backend: conteos de likes y favoritos incluidos en el catálogo y el detalle público.
- [x] Backend: likes y favoritos autenticados, idempotentes y auditados; listados propios en `/projects/me/likes` y `/projects/me/favorites`.
- [x] Frontend: catálogo en `/explorar` (`/projects`) conectado, paginado, con búsqueda, filtros académicos y orden.
- [x] Frontend: detalle público, likes y favoritos conectados a los endpoints.
- [x] Frontend: lista de favoritos del usuario conectada a la API.
- [x] Definir puertos neutrales para embeddings, índice vectorial, búsqueda semántica y recomendaciones.
- [x] Backend: búsqueda semántica pública (`GET /public/projects/semantic-search`) y recomendaciones autenticadas (`GET /projects/recommendations`) usando Ollama local y pgvector.
- [x] Backend: indexar proyectos publicados y regenerar embeddings cuando cambia el contenido o el modelo; excluir de recomendaciones proyectos propios o donde participa el usuario.
- [x] Frontend: alternar entre búsqueda textual/semántica en `/explorar` y mostrar proyectos recomendados a estudiantes/directores.
- [ ] Configurar el entorno de despliegue: instalar pgvector en PostgreSQL, instalar Ollama, descargar `embeddinggemma`, configurar variables y aplicar migraciones Prisma.

## Pendiente — proyectos y funciones de comunidad

### Moderación, notificaciones y reportes

- [x] Denuncias y moderación de proyectos con ámbito de administración.
- [x] Notificaciones internas vinculadas a invitaciones, revisiones, moderación y validación de perfiles.
- [x] Estadísticas/reportes administrativos agregados y limitados por ámbito.
- [x] Recuperación de contraseña (también registrada en HU-002/HU-005).

---

## Sprint 4 — Analítica, Seguridad, Perfil y Cierre Funcional

> Alcance alineado con el Sprint Backlog del TIC (`HU-017`, `HU-018`, `HU-019`) y los pendientes críticos detectados en `ideagora-backend` e `ideagora-frontend`.

### HU-017 — Visualizar estadísticas de uso de la plataforma (Administración)

- [x] **Backend (`AnalyticsModule` / `AdminController`):** Crear endpoints de indicadores agregados filtrados estrictamente por ámbito del rol:
  - **Administrador Global:** totales globales de usuarios activos/suspendidos, universidades activas, sedes, proyectos por estado (`DRAFT`, `IN_REVIEW`, `APPROVED`, `PUBLISHED`, `REJECTED`), palabras clave/carreras más frecuentes y proyectos con mayor interacción (likes, favoritos y vistas/descargas).
  - **Administrador Local:** mismos indicadores restringidos exclusivamente a su `universityId` / `campusId`.
  - Garantizar que las consultas agregadas (`groupBy`, `count`) no expongan datos personales sensibles ni contraseñas.
- [x] **Frontend (Dashboard Administrativo):** Conectar tarjetas de KPIs y gráficos/tablas resumen en la vista de administración respetando la paleta y componentes definidos en `../design-admin.md`.
- [x] **Pruebas:** Validar aislamiento de datos entre Administrador Global y Administrador Local (un admin local no debe poder consultar métricas de otra universidad).

### HU-018 — Editar perfil de usuario (Administrador, Director y Estudiante)

- [x] **Backend (`UsersModule` / `ProfileController`):** Implementar `GET /users/me` y `PATCH /users/me` para actualizar información del perfil autenticado:
  - Nombre completo, datos de contacto, intereses académicos (usados luego por el motor de recomendación) y fotografía de perfil.
  - Validar formatos de imagen permitidos (`JPG`, `PNG`) y límite de tamaño para avatar, almacenando de forma segura y eliminando/reemplazando el archivo anterior si aplica.
  - Registrar cambios relevantes en bitácora de auditoría sin permitir modificar el correo institucional ni el rol desde este endpoint.
- [x] **Frontend (Vista de Perfil):** Implementar formulario de edición de perfil conectado a la API, previsualización de foto de perfil y gestión de etiquetas de intereses.
- [x] **Pruebas:** Verificar validación de DTOs, restricción de campos inmutables (`email`, `role`, `universityId`) y actualización inmediata en el estado global de sesión.

### HU-019 — Recuperación y restablecimiento de contraseña

- [x] **Backend (`AuthModule`):** Implementar el flujo completo de recuperación:
  - `POST /auth/forgot-password`: recibe correo institucional, verifica usuario activo (respondiendo siempre con mensaje genérico por seguridad para evitar enumeración de cuentas), genera token criptográfico único de un solo uso con expiración estricta de **30 minutos** y despacha el correo de forma asíncrona/no bloqueante.
  - `POST /auth/reset-password`: valida token vigente y no usado, verifica política de contraseña (**mínimo 8 caracteres, al menos 1 mayúscula, 1 minúscula y 1 número**), cifra con hash seguro, marca el token como invalidado y revoca sesiones/refresh tokens activos previos.
- [x] **Frontend (Vistas públicas de Auth):** Crear pantallas/formularios de *"¿Olvidaste tu contraseña?"* y *"Restablecer contraseña"* (leyendo el token desde query params), con validación en cliente y manejo de token expirado/inválido.
- [x] **Pruebas:** Comprobar expiración a los 30 minutos, invalidación tras el primer uso y rechazo de contraseñas débiles.

### Moderación, Notificaciones y Pendientes de Cierre

- [x] **Denuncias y moderación institucional:**
  - Backend: endpoints para reportar proyectos publicados (con motivo) y panel de revisión para Administrador Local (de su institución) y Global (escalados), permitiendo ocultar (`HIDDEN`) o restaurar proyectos auditando la acción.
  - Frontend: botón de reporte en detalle público y bandeja de denuncias en el panel administrativo.
- [x] **Notificaciones internas (in-app):**
  - Backend: tabla/módulo de notificaciones persistentes disparadas por eventos clave (invitación recibida a proyecto, cambio de estado de revisión `APPROVED` / `CHANGES_REQUESTED` / `REJECTED`, validación de hoja de vida de director) con endpoints `GET /notifications` y `PATCH /notifications/:id/read`.
  - Frontend: indicador/campana de notificaciones en la barra superior con listado y marcado como leídas.
- [x] **Motor de búsqueda y recomendación semántica (`OE4` — Ollama local + `pgvector`):**
  - [x] Backend: definir puertos de aplicación independientes del proveedor para generar embeddings, indexar, buscar y recomendar.
  - [x] Backend: crear migración de pgvector, generar embeddings de proyectos publicados y perfiles, y exponer búsqueda coseno y recomendaciones.
  - [x] Frontend: integrar búsqueda semántica en `/explorar` y sección *"Recomendados para ti"* en esa vista para estudiante/director.
  - [x] Mantener búsqueda textual como alternativa; indexar/reindexar proyectos publicados bajo demanda según contenido y modelo.
  - [ ] Configurar dependencias del entorno real y aplicar la migración; requiere pgvector instalado en PostgreSQL y Ollama con `embeddinggemma`.
- [x] **Colaboración y gestión de archivos del proyecto:**
  - Frontend: espacio tipo repositorio con vista principal Trabajar, invitación en modal centrado, resumen del proyecto, carga con descripción, reemplazo por nuevas versiones, historial, descarga, eliminación confirmada y vista previa amplia.
  - Backend: eliminación autorizada y auditada de un archivo con todas sus versiones.
- [ ] **Estabilización y calidad para entrega (`OE5` / `OE6`):**
  - [x] Generar y aplicar migraciones formales de Prisma (`migrate deploy`), con sincronización de la base local y migración idempotente para los contadores.
  - [x] Configurar runner de pruebas en `ideagora-frontend` (Vitest + Testing Library) y añadir pruebas de los flujos de recuperación.
  - [ ] Completar mínimo 3 pruebas verificables por cada componente/módulo para el Anexo II del documento TIC.
  - [ ] Validar envío real de correos transaccionales con dominio autenticado (SPF/DKIM); requiere credenciales y dominio del entorno de despliegue.

## Seguimiento de documentación

- [x] `architect.md` refleja stack, módulos, rutas, esquema y capacidades observadas actualmente.
- [x] `worker.md` usa los comandos y patrones del repositorio y no exige herramientas inexistentes.
- [x] Los documentos de diseño distinguen la propuesta visual de las pantallas implementadas sin cambiar paleta ni diseño.
- [ ] Si se decide crear copias de estos documentos dentro del frontend, acordar primero cuál será la fuente de verdad para evitar divergencias.
