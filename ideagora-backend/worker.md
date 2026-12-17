# worker.md — Instrucciones de implementación

> Implementa la tarea solicitada siguiendo `architect.md` y `tasks.md`. Antes de modificar, verifica el comportamiento actual en código. Conserva los flujos existentes y no conviertas propuestas visuales o de arquitectura futura en funcionalidades implementadas.

## 1. Lectura inicial

1. `architect.md`: stack, rutas activas, límites y roadmap.
2. `tasks.md`: trabajo vigente y dependencias.
3. La feature/casos de uso/controlador correspondiente y sus pruebas.
4. `prisma/schema.prisma` si se toca persistencia.
5. `design-public.md` y `design-admin.md` si se toca la interfaz. Son referencia de diseño; no cambies paleta, colores, tipografía ni composición al conectar la UI con la API.

## 2. Reglas para todos los cambios

- Trabaja sobre el patrón real del repositorio. Backend: módulos NestJS con `domain`, `application`, repositorios/infraestructura y `presentation`. Frontend: agrupación actual por `features/<área>` y `shared`; no asumas una arquitectura FSD completa.
- Mantén cambios acotados, integra trabajo local existente y no sobrescribas modificaciones ajenas.
- No crees capacidades ficticias en la documentación. Un flujo está disponible cuando está implementado en la capa necesaria y conectado al resto.
- Preserva contratos HTTP, roles y comportamiento actual; si hay que cambiarlos, actualiza backend, frontend y documentación en conjunto.
- Si una ambigüedad afecta permisos, persistencia, estado de cuenta o datos académicos, registra una pregunta concreta antes de inventar una decisión.
- No añadas librerías, endpoints ni abstracciones sin necesidad directa. Nunca almacenes secretos o tokens sin hash en código/logs.
- Mantén mensajes de UI en español e identificadores técnicos en inglés.

## 3. Flujo de trabajo

1. Identifica los archivos y consumidores afectados; comprueba el endpoint y la interfaz actuales.
2. Implementa la regla de negocio en el caso de uso y conserva las validaciones/guards pertinentes.
3. Actualiza la persistencia solo si el esquema actual lo requiere; genera Prisma según los scripts/configuración existentes y nunca inventes una fuente SQL que no esté en el repositorio.
4. Conecta la UI usando el cliente Axios compartido y el API del feature correspondiente; no hagas llamadas HTTP dentro de componentes presentacionales.
5. Añade o adapta pruebas enfocadas al comportamiento cambiado.
6. Ejecuta las validaciones más pequeñas que cubran el cambio.
7. Actualiza `tasks.md` solo cuando el cambio esté realmente implementado y validado; anota limitaciones de prueba.

## 4. Backend

- Sigue el módulo existente. Los controladores NestJS reciben la solicitud; los casos de uso concentran las reglas; los contratos de repositorio mantienen Prisma fuera de la lógica de aplicación.
- Usa DTOs y `class-validator`; el `ValidationPipe` global rechaza campos no permitidos y transforma entradas.
- Comprueba autenticación, rol y ámbito institucional. No confíes únicamente en el rol recibido por el cliente.
- Las acciones administrativas que modifican datos deben dejar la auditoría que corresponde en `audit_logs`.
- Conserva las transacciones, errores HTTP y políticas de sesión existentes. No agregues el prefijo `/api/v1`: no está configurado hoy.
- Respeta las convenciones del módulo, incluidos nombres históricos de carpetas. Refactorizaciones estructurales amplias van en una tarea aparte.
- Añade pruebas unitarias para reglas/casos de uso y pruebas del repositorio o e2e cuando la modificación impacte Prisma o los contratos HTTP. No imponer un número fijo de pruebas por componente.

Comandos disponibles desde `ideagora-backend`:

```text
npm run build
npm run lint
npm test
npm run test:e2e
```

## 5. Frontend

- Las rutas actuales y la restauración de sesión están en `src/App.tsx`; actualízalas ahí siguiendo el patrón existente, salvo que la tarea solicite una migración independiente.
- Coloca llamadas Axios en `features/<área>/api/` y reutiliza `shared/api/api-client.ts` (incluye la gestión de sesión).
- Reutiliza React Hook Form/Zod para los formularios y los componentes/clases CSS actuales.
- No añadas Tailwind, una nueva librería de router, un sistema de UI paralelo ni cambies la paleta/diseño sin solicitud explícita.
- Protege el flujo tanto en la UI como en backend; la autorización real pertenece al servidor.
- Para errores de autenticación, formularios y carga, presenta mensajes accionables en español. Evita ocultar fallos de red con datos inventados.
- El proyecto no tiene script ni framework de pruebas frontend definido. No afirmes que la UI tiene pruebas automatizadas; usa build/lint y documenta cualquier validación manual realmente hecha.

Comandos desde `ideagora-frontend`:

```text
npm run build
npm run lint
```

## 6. Revisión antes de entregar

- [ ] Se mantuvo la compatibilidad con los consumidores y permisos existentes.
- [ ] La lógica de dominio no se trasladó a un controlador ni a un componente.
- [ ] La UI mantiene la dirección visual y paleta definidas.
- [ ] Los cambios de esquema, API y UI están sincronizados si aplica.
- [ ] Las pruebas/build/lint ejecutados y sus resultados son reales y están reportados.
- [ ] `tasks.md` distingue lo terminado de lo pendiente.
- [ ] No se añadieron datos, secretos, dependencias o documentación de capacidades inexistentes.

## 7. Formato de entrega

```text
Tarea: <ID y nombre>
Hecho: <resumen breve>
Archivos clave: <lista>
Validación: <comandos ejecutados y resultado>
Pendientes: <bloqueos o "ninguno">
```
