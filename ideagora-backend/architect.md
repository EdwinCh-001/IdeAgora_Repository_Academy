# architect.md — Arquitectura actual y dirección de IdeAgora

> Fuente de verdad de la arquitectura **implementada**. Separa lo que existe de lo que está en el roadmap; no describas una capacidad como disponible hasta que exista en backend y frontend. Al cambiar una decisión técnica, actualiza este archivo y `tasks.md`.

## 1. Estado del producto

IdeAgora es una aplicación web con frontend React independiente y API NestJS. El backend implementa autenticación y cuentas, gestión de universidades y estructura académica, administración de usuarios, perfiles profesionales de directores y el ciclo de proyectos: colaboración, invitaciones, archivos versionados, retroalimentación, revisión y publicación. El frontend consume esos flujos desde el catálogo público, detalle, proyectos propios, espacio de colaboración, favoritos e invitaciones.

Denuncias, moderación, notificaciones y analítica continúan como trabajo futuro. El historial de versiones de archivos está disponible en la API; la interfaz aún no expone una vista dedicada de ese historial.

## 2. Stack y herramientas confirmados

| Área | Implementación actual |
|---|---|
| Backend | Node.js, TypeScript, NestJS 12, Express mediante `@nestjs/platform-express` |
| Persistencia | PostgreSQL, Prisma 6; esquema en `prisma/schema.prisma`, cliente generado en `generated/prisma` |
| Frontend | React 19, TypeScript, Vite |
| Formularios | React Hook Form y Zod |
| HTTP del frontend | Axios, cliente compartido en `src/shared/api/api-client.ts` |
| UI | CSS propio; Lucide React y Framer Motion. No se usa Tailwind ni una estructura FSD completa |
| Pruebas backend | Vitest; unitarias y de integración de repositorios según el módulo |
| Calidad | `npm run build`, `npm run lint`, `npm test` en backend; `npm run build`, `npm run lint` en frontend |

No hay router dedicado: `src/App.tsx` resuelve las rutas actuales con `window.location.pathname` y navegación mediante History API. No asumir que existen `app/router`, `pages/`, `entities/` o capas del frontend no presentes en el código.

## 3. Estructura existente

### Backend

```text
ideagora-backend/src/
├── main.ts                  # NestFactory, CORS, cookies y ValidationPipe global
├── app.module.ts            # Config, observabilidad, Prisma y módulos de producto
├── common/                  # guards JWT/roles, request autenticado y suspensión temporal
├── config/
├── modules/
│   ├── authentication/
│   ├── universities/        # universidades, sedes, dominios y estructura académica
│   ├── administration/      # gestión/suspensión de usuarios
│   ├── profiles/            # perfil profesional y revisión de directores
│   └── projects/            # proyectos, colaboración, archivos, revisión y publicación
└── prisma/                  # servicio, módulo y bootstrap del primer admin global
```

Los módulos siguen, de forma pragmática, los segmentos `domain`, `application`, `infrastructure`/`infraestructure` y `presentation`. Los controladores son la capa HTTP de NestJS y los repositorios Prisma implementan interfaces del dominio. Algunas carpetas conservan el nombre histórico `infraestructure`; no renombrarlas como parte de una funcionalidad ordinaria.

### Frontend

```text
ideagora-frontend/src/
├── App.tsx                  # restauración de sesión y selección de página/ruta
├── features/
│   ├── auth/                # login, registro, verificación y aceptación de invitación admin
│   ├── universities/        # universidades y estructura académica
│   ├── administration/     # gestión de usuarios
│   ├── profiles/            # hoja de vida y revisión de directores
│   ├── projects/            # catálogo/detalle, CRUD propio, favoritos, invitaciones y colaboración
│   └── home/                # bienvenida, inicio, exploración y quiénes somos
└── shared/
    ├── api/                 # Axios y gestión del access token
    └── ui/                  # layouts públicos/privados, workspace administrativo, temas y fondos
```

Las funcionalidades se agrupan por área y contienen páginas, API, tipos y esquemas. Mantener ese patrón existente; una migración a FSD formal requiere una tarea independiente.

## 4. Backend: dependencias y reglas

- Los controladores reciben y validan solicitudes; los casos de uso concentran las operaciones; los repositorios encapsulan persistencia. Evitar mover reglas de negocio a controladores o componentes.
- Las reglas de autorización se validan en guards/controladores y también en los casos de uso/repositorios cuando afectan alcance institucional o pertenencia.
- Prisma se usa en infraestructura. Los casos de uso dependen de contratos y no deben acoplarse al cliente generado.
- Usar DTOs y `class-validator` en las entradas HTTP. El `ValidationPipe` global aplica `whitelist`, `forbidNonWhitelisted` y `transform`.
- Registrar acciones administrativas en `audit_logs`; no guardar contraseñas, tokens completos ni secretos en logs.
- Mantener persistencia/consultas existentes y sus transacciones. Añadir abstracciones solo cuando exista una necesidad concreta.
- Los errores deben conservar el comportamiento HTTP existente; si se modifica su formato, coordinarlo con el cliente Axios y las pantallas que lo presentan.

## 5. API realmente disponible

El backend **no** configura prefijo global `/api/v1`; las rutas actuales son relativas a la raíz del servidor:

| Área | Rutas principales |
|---|---|
| Sesión y registro | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/register`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/accept-admin-invitation`; `GET /auth/registration-options` |
| Universidades (admin global) | `GET /universities`, `GET /universities/:id`, `POST /universities`, `PUT /universities/:id`, `DELETE /universities/:id`, `POST /universities/:id/reactivate`, invitaciones y reenvío bajo `/universities/:id/administrators` |
| Foto de administrador | `POST /universities/admin-profile-photos`; consulta pública de archivos bajo `/public/admin-profile-photos/:filename` |
| Estructura académica (admin local) | `GET /academic-structure`, operaciones `POST`/`PUT` de facultades y carreras, y `PATCH` de sus estados |
| Usuarios (admin global/local según ámbito) | `GET /administration/users`, `POST /administration/users/:id/suspension`, `POST /administration/users/:id/reactivation` |
| Perfil de director | `GET`/`PUT /profiles/me`, carga y descarga de documentos en `/profiles/me/documents` |
| Revisión de perfil (admin local) | `GET /profiles/review-queue`, `PATCH /profiles/:profileId/review` y descarga autorizada de documentos de revisión |
| Proyectos (estudiante/director) | `GET`/`POST /projects`, `GET`/`PUT`/`DELETE /projects/:projectId`, `POST /projects/:projectId/submit`, `/publish` y `/hide` |
| Colaboración | `GET`/`DELETE` de `/projects/:projectId/members`, `GET`/`POST`/`DELETE` de `/projects/:projectId/invitations`, `GET /invitations` y `POST /invitations/:invitationId/respond` |
| Archivos de proyecto | `POST`/`GET /projects/:projectId/files`, `POST`/`GET /projects/:projectId/files/:fileId/versions` y descarga autenticada en `/projects/:projectId/files/:fileId/download` |
| Retroalimentación y revisión | `GET`/`POST /projects/:projectId/feedback`, `GET`/`POST /projects/:projectId/reviews` (revisión solo `DIRECTOR` asignado) |
| Catálogo público | `GET /public/projects` con `q`, `universityId`, `campusId`, `facultyId`, `careerId`, `keyword`, `page`, `pageSize` y `sort` |
| Interacción | `GET /projects/:projectId/interaction`, `POST`/`DELETE /projects/:projectId/like`, `POST`/`DELETE /projects/:projectId/favorite`, `GET /projects/me/likes` y `GET /projects/me/favorites` |
| Detalle público | `GET /public/projects/:projectId` y descarga autenticada en `/public/projects/:projectId/files/:fileId/download` |
| Filtros del catálogo | `GET /public/projects/filters` devuelve opciones académicas con proyectos publicados |

Los roles, límites y estado de cada ruta se definen en los controladores y casos de uso; consultar el código antes de alterar este inventario. El frontend usa `VITE_API_URL` (por defecto `http://localhost:3000`) y cookies `HttpOnly` para refresh.

## 6. Autenticación, roles y datos

- Roles existentes: `ADMIN_GLOBAL`, `ADMIN_LOCAL`, `STUDENT`, `DIRECTOR`; estados de usuario: `PENDING_VERIFICATION`, `ACTIVE`, `SUSPENDED`.
- Registro público crea estudiantes pendientes de verificación. El rol de director y los roles administrativos no se escogen en el registro.
- Access token JWT en memoria en el frontend; refresh token en cookie `HttpOnly`, rotado y persistido como hash. Logout revoca el refresh token.
- El login presenta un error genérico; cinco intentos fallidos bloquean la cuenta por 15 minutos. El access token dura 15 minutos y el refresh token siete días (ver README y casos de uso).
- La universidad se determina por dominio institucional activo. La opción de sede restringe las facultades/carreras disponibles según las reglas existentes.
- Administradores locales quedan limitados a la universidad/sede asignada. La gestión global de universidades requiere `ADMIN_GLOBAL`.
- La suspensión/reacción administrativa requiere validación de contraseña, motivo y confirmación de nombre; revoca sesiones al suspender y registra auditoría.
- Documentos de la hoja de vida son PDF, hasta 10 MB por archivo, guardados fuera del acceso público y servidos mediante rutas protegidas.
- Proyectos: estudiantes y directores crean desde su universidad/sede activa. Si no se indican facultad/carrera, el backend usa las asignadas actualmente al usuario; si se indican, deben pertenecer a su ámbito académico. Estados: `DRAFT`, `IN_REVIEW`, `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`, `PUBLISHED` y `HIDDEN`.
- Colaboración: máximo 5 participantes activos incluyendo al dueño; el director asignado se cuenta aparte y solo puede existir uno. Las invitaciones son por correo y las responde la cuenta invitada.
- Permisos de proyecto: solo el dueño edita, elimina, envía a revisión, publica y oculta. Tras aceptar, colaboradores y director asignado ven el proyecto en `/projects` (`GET /projects`) y pueden abrir su espacio; dueño, colaboradores y director consultan y agregan retroalimentación. Solo el director asignado revisa y la revisión exige que el proyecto esté `IN_REVIEW`.
- Archivos de proyecto: PDF, DOCX, ZIP, JPG o PNG validados por firma real, máximo 10 MB por archivo y 5 archivos lógicos vigentes por proyecto. El historial agrupa versiones y solo los proyectos publicados exponen detalle público; la descarga pública requiere autenticación.
- Catálogo público: solo proyectos `PUBLISHED`, paginación con máximo 50 elementos, búsqueda por título/descripción y filtros por universidad, sede, facultad, carrera y palabra clave exacta. El detalle y el catálogo exponen conteos de likes y favoritos.
- Interacciones: likes y favoritos requieren autenticación de estudiante/director, son idempotentes por usuario y proyecto, solo aplican a proyectos publicados y quedan auditados. Los listados propios devuelven únicamente proyectos publicados.

El esquema Prisma vigente incluye universidades, sedes, dominios, facultades, carreras, usuarios, intereses, perfiles/documentos de directores, sesiones/tokens, suspensiones, auditoría y las tablas de proyectos, miembros, invitaciones, archivos, retroalimentación, revisiones, likes y favoritos. El cliente Prisma regenerado ya refleja estos modelos; no se creó una carpeta `prisma/migrations` en este cambio, por lo que aplicar el esquema a cada base requiere el flujo acordado (`prisma db push` o una migración versionada). Revisar `prisma/schema.prisma` antes de cambiar persistencia.

## 7. Frontend: rutas y responsabilidades

Las rutas activas se resuelven desde `src/App.tsx`:

| Ruta | Pantalla/permiso |
|---|---|
| `/` | bienvenida pública |
| `/login` | inicio de sesión; comparte el formulario con entradas bajo `/admin` |
| `/register` | registro público de estudiante |
| `/explorar` (`/projects`) | catálogo público con búsqueda, filtros académicos, orden, favoritos y likes |
| `/proyectos/:id` (`/projects/:id`) | detalle público, equipo, archivos y descarga protegida |
| `/mis-proyectos` | proyectos creados y participaciones aceptadas; edición y transiciones disponibles solo para el dueño |
| `/mis-proyectos/:id` | espacio privado: equipo, invitaciones, archivos, retroalimentación y revisión |
| `/favoritos` | proyectos publicados guardados por el usuario |
| `/invitaciones` | invitaciones propias con opción de aceptar o rechazar |
| `/home` | inicio de estudiante/director |
| `/admin/global` | gestión de universidades para admin global |
| `/admin/university` | estructura académica para admin local |
| `/admin/users` | administración de usuarios para roles admin |
| `/admin/director-reviews` | revisión de perfiles para admin local |
| `/director/profile` | hoja de vida para director |
| query `?verify=...` / `?admin-setup=...` | verificar correo / aceptar invitación de admin |

La app restaura la sesión al cargar, dirige por rol y mantiene el access token en memoria. Los formularios usan React Hook Form/Zod y llamadas Axios por API de feature. Los estilos viven en `App.css` e `index.css`; no añadir Tailwind ni un sistema de diseño paralelo como parte de una actualización de API.

Los documentos de interfaz en la raíz (`design-public.md`, `design-admin.md`) mantienen la propuesta visual y su paleta como dirección de diseño. Alinear funcionalidades con el backend no autoriza a cambiar esa dirección, tokens, colores ni disposición aprobada.

## 8. Roadmap, no capacidades presentes

Pendiente de implementar e integrar de extremo a extremo:

- Vista de historial de versiones de archivos en el espacio de proyecto (el backend ya ofrece listado y descarga de versiones).
- Denuncias, moderación de proyectos, notificaciones y analítica.
- Recuperación de contraseña, salvo que se añada expresamente al alcance.
- Router formal, separación FSD completa, suite de pruebas automatizadas del frontend y más pruebas e2e de API.

La búsqueda semántica/embeddings y pgvector son una posibilidad posterior; no hay puerto ni implementación activa que deba mantenerse como contrato hoy.

## 9. Verificación y comandos

Desde `ideagora-backend`:

```text
npm run build
npm run lint
npm test
npm run test:e2e
```

Desde `ideagora-frontend`:

```text
npm run build
npm run lint
```

No hay script de pruebas frontend definido actualmente. No declarar que una prueba de UI se ejecutó si no se ha incorporado una herramienta de pruebas.

## 10. Criterios de cambios

1. Antes de implementar, confirmar si la capacidad ya existe en módulo, API, interfaz y base de datos.
2. No realizar una reescritura general del backend ni migrar frameworks por iniciativa propia; refactorizar de forma incremental y dentro de la tarea.
3. Mantener contratos de API, permisos, validaciones y flujos existentes salvo cambio solicitado y coordinado en ambos clientes.
4. No añadir endpoints, tablas o estados hipotéticos a la documentación como si fueran actuales.
5. Si un requisito contradice comportamiento existente o requiere una decisión de producto, registrar la duda en `tasks.md` antes de inventar una regla.
