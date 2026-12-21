# IdeAgora — Diseño de interfaz: Panel de Administración

> **Dirección visual vigente:** azul marino para estructura, violeta/índigo para acciones principales y rojo para acentos; tipografía Nunito y sin fondo decorativo de líneas. Estos tokens sustituyen los colores y fuentes del mockup original. Este documento describe el diseño objetivo, no una lista de pantallas ya implementadas. Ver `ideagora-frontend/src/App.tsx`.
>
> Las rutas de este diseño (`/admin/...`) son referencias objetivo; las rutas reales actuales aparecen arriba. No rediseñar ni cambiar colores al conectar estas pantallas con el backend.

> **Fuente:** mockup de referencia con 4 pantallas (Panel de control, Universidades, Usuarios, Proyectos reportados).
> **Alcance de este archivo:** solo rol **administrador** (global y local). Pendientes de otro archivo: bienvenida/onboarding, login, vistas de estudiante y director.
> **Objetivo:** "igual o algo parecido". Se prioriza estructura, jerarquía y paleta; no es pixel-perfect.
> Los valores marcados con ⚠ son aproximaciones tomadas a ojo de la imagen.

---

## 1. Principios visuales

- Look sobrio y académico: fondo neutro casi blanco, estructura **azul**, marca **violeta/índigo** y acento **rojo**.
- Tarjetas blancas con borde fino y sombra muy suave; esquinas redondeadas.
- Botones principales en forma de píldora, color violeta/índigo, **planos y sin halo** (sin anillo, contorno extra ni brillo; ver `design-public.md` §2).
- Mucho aire; tablas limpias, sin cuadrícula pesada.
- Sin patrón de líneas topográficas ni adornos de fondo.
- Ignorar el marco de ventana (3 puntos) y el fondo de mármol del mockup: son solo presentación.

## 2. Tokens

| Token | Valor ⚠ | Uso |
|---|---|---|
| `brand-600` | `#4B51B5` | botón primario, ítem activo del sidebar, números de KPI, barras |
| `brand-700` | `#373F95` | hover / pressed |
| `brand-50` | `#F0EFFF` | fondos suaves, hover de filas |
| `accent-500` | `#B92B4B` | acentos rojos, gráficas y acciones secundarias |
| `accent-300` | `#FFD0DB` | fondos y detalles suaves |
| `navy-800` | `#29385F` | estructura azul y títulos |
| `canvas` | `#F5F7FB` | fondo de la app |
| `card` | `#FFFFFF` | tarjetas y tablas |
| `line` | `#E3E7EF` | bordes |
| `ink` | `#242A3B` | texto principal |
| `muted` | `#667085` | texto secundario, encabezados de tabla |
| `success` | `#23896C` | estado Activo |
| `danger` | `#B4233C` | estado Suspendido, alertas |

Paleta de gráficas (en orden): `#4B51B5`, `#29385F`, `#B92B4B`, `#8C55D9`.

**Tipografía:** Nunito para encabezados y cuerpo.
Escala: H1 28–30 px · H2 18 px · cuerpo 14 px · etiquetas 12 px · número KPI 32–36 px.

### Tokens CSS globales

```css
:root {
  --brand-600: #4b51b5;
  --brand-700: #373f95;
  --accent-500: #b92b4b;
  --navy-800: #29385f;
  --font-sans: "Nunito", sans-serif;
  --font-display: "Nunito", sans-serif;
}
```

> Si el proyecto usa Tailwind v3, estos mismos valores van en `theme.extend` de `tailwind.config`.

## 3. Layout general (shell de administración)

```
┌──────────┬───────────────────────────────────────────────┐
│ Logo     │  Topbar: [buscador]            [+] [🔔] [?] [👤 Admin] │
│ Sidebar  ├───────────────────────────────────────────────┤
│          │  Título de página              [acciones]     │
│ ítems    │  contenido (tarjetas / tablas / gráficas)     │
└──────────┴───────────────────────────────────────────────┘
```

- **Sidebar:** 220 px expandido / 64 px colapsado (solo íconos). El mockup muestra ambos estados; se implementa un botón para alternar. Colapsado por defecto en tablet.
- **Ítem activo:** fondo `brand-600`, texto blanco, esquinas redondeadas.
- **Topbar:** buscador (solo donde aplique), acciones rápidas, campana de notificaciones y avatar con nombre del rol.
- **Contenido:** ancho máximo ~1280 px, padding 24–32 px, separación entre tarjetas 16 px.

### Navegación por rol

| Ítem | Ruta | Global | Local |
|---|---|:-:|:-:|
| Panel de control | `/admin` | ✅ | ✅ (solo su universidad) |
| Universidades | `/admin/universidades` | ✅ | — |
| Estructura académica (facultades y carreras) | `/admin/estructura` | — | ✅ |
| Usuarios | `/admin/usuarios` | ✅ (admins locales) | ✅ (usuarios de su universidad) |
| Denuncias | `/admin/denuncias` | ✅ (escaladas) | ✅ |
| Estadísticas | `/admin/estadisticas` | ✅ | ✅ (su universidad) |

> ⚠ El mockup rotula "Reportes"; la tesis usa **denuncias**. Se propone "Denuncias" en la UI. En código: `report`.
> ⚠ El mockup no tiene "Estructura académica" (HU-003); se añade para el admin local.

## 4. Pantallas

### 4.1 Panel de control (`/admin`)

- **H1:** "Panel de Control". A la derecha: botones fantasma **Compartir**, **Exportar** y menú `⋯`.
- **Fila de 4 KPI** (tarjeta con ícono pequeño + etiqueta + número grande en violeta/índigo):

| KPI | Dato | Mockup |
|---|---|---|
| Total de universidades | universidades activas | 12 |
| Proyectos publicados | proyectos en estado publicado | 345 |
| Usuarios activos | usuarios con estado activo | 1.280 |
| Reportes pendientes | denuncias sin resolver | 5 |

- **Fila de 2 gráficas** (tarjetas):
  - **Proyectos por universidad** → barras verticales violetas (una por universidad, top N).
  - **Actividad y descubrimiento** → línea roja con área suave, eje X 1–12 (meses).
- Para el admin local: mismos bloques filtrados a su universidad; "Total de universidades" se reemplaza por "Carreras activas" ⚠.

### 4.2 Administración de universidades (`/admin/universidades`) — solo global

- **H1:** "Administración de Universidades". Botón primario píldora **+ Añadir Universidad**.
- **Tabla** (HU-001):

| Código RUC | Nombre oficial | Sigla | Dominio | Sedes | Acciones |
|---|---|---|---|---|---|
| 1790950348001 | Escuela Politécnica Nacional | EPN | @epn.edu.ec | Matriz, Sur | Editar · Baja |

- **Acciones:** `Editar` (texto violeta) y `Baja` (texto rojo, pide confirmación; la baja deja la universidad inactiva).
- **Formulario crear/editar** (drawer lateral o modal ancho): código de acreditación/RUC, nombre oficial, sigla, dirección (provincia, ciudad), dominio de correo, sitio web, sedes (lista dinámica: nombre, dirección, razón social). Tras crear: paso obligatorio de **asignar administrador** (sede, dominio si difiere, nombres y apellidos, correo, teléfono, cargo, foto).
- Validaciones visibles: RUC y dominio únicos.

### 4.3 Gestión de usuarios (`/admin/usuarios`)

- **H1:** "Gestión de Usuarios". Buscador + botón **+ Añadir Usuario** (⚠ en el alcance los usuarios se registran solos; este botón aplica solo al global para crear admins locales — confirmar).
- **Tabla:**

| Nombre (avatar + nombre) | Rol | Universidad | Estado | Acciones |
|---|---|---|---|---|
| Carlos Espinoza | Estudiante | EPN | Activo (verde) | `⋯` |
| Laura Benítez | Director | EPN | Suspendido (rojo) | `⋯` |

- **Menú `⋯`:** Ver perfil · Suspender / Activar.
- **Suspender/Activar (HU-004):** modal con motivo (obligatorio), duración (o permanente), contraseña del administrador y escribir el nombre del usuario tal como se muestra. El admin no puede suspenderse a sí mismo.
- Filtros sugeridos: rol, estado, universidad (solo global).

### 4.4 Proyectos reportados y estadísticas (`/admin/denuncias`)

Grilla de 2 columnas:

- **Izquierda:** tarjeta **Proyectos reportados** (tabla compacta: Proyecto · Universidad · Motivo · Estado · Acciones → `Revisar`). Estado inicial: Pendiente.
- **Derecha (grilla 2×2):**
  - **Categorías de proyectos** → donut (4 colores de la paleta) con leyenda.
  - **Nivel de interacción semanal** → línea roja con área.
  - **Segunda gráfica de línea** → en el mockup repite "Categorías de proyectos"; se reemplaza por **Proyectos publicados por mes** ⚠.
  - **Acciones rápidas** → botón violeta **Revisar denuncias** y botón rojo **Generar informe global**.
- ⚠ La tesis eliminó "categoría" del proyecto; el donut debe agruparse por **carrera** (o facultad) hasta decidir. Ver `architect.md` → decisiones abiertas.
- Detalle de denuncia (al pulsar `Revisar`): datos del proyecto, motivo, historial; acciones **Descartar** (sin avisar a nadie) y **Suspender** (notifica al director y al dueño). Si es grave: **Escalar al global**.

## 5. Componentes base (en `shared/ui`)

| Componente | Notas de estilo |
|---|---|
| `Button` | variantes `primary` (violeta/índigo, píldora), `accent` (rojo), `ghost` (sin borde), `link` (texto violeta); **sin ring ni glow** — especificación completa en `design-public.md` §2 |
| `Card` | `bg-white rounded-xl border border-line shadow-card p-4` |
| `StatCard` | ícono 16 px muted + etiqueta 12 px + número `font-display text-3xl text-brand-600` |
| `DataTable` | encabezado `bg-canvas text-muted text-xs uppercase`, filas `divide-y divide-line`, hover `bg-brand-50/40` |
| `StatusBadge` | Activo → `text-success`; Suspendido → `text-danger`; Pendiente → `text-accent-500` |
| `Avatar` | 32 px redondo; iniciales si no hay foto |
| `SidebarItem` | ícono + etiqueta; activo en violeta/índigo |
| `SearchInput` | borde `line`, ícono lupa, `rounded-lg` |
| `Modal` / `Drawer` | para formularios y confirmaciones |
| `ChartCard` | contenedor de gráfica con título; librería de gráficas por decidir (⚠ sugerida: Recharts) |
| `EmptyState` / `Skeleton` / `ErrorState` | obligatorios en toda tabla y gráfica |

## 6. Estados, accesibilidad y responsive

- Toda tabla y gráfica tiene estado **cargando** (skeleton), **vacío** y **error**.
- Acciones destructivas (Baja, Suspender) siempre con confirmación.
- Contraste mínimo AA; los estados no dependen solo del color (texto + color).
- Foco visible en elementos interactivos; tablas con `scope` en encabezados.
- Textos de la UI en español, sin abreviaturas innecesarias.
- Responsive: ≥1280 sidebar expandido · 768–1279 sidebar colapsado · <768 sidebar como menú hamburguesa y tablas con scroll horizontal.

## 7. Mapa a Feature-Sliced Design

| Pantalla | `pages/` | `widgets/` | `features/` | `entities/` |
|---|---|---|---|---|
| Panel de control | `admin-dashboard` | `admin-shell`, `kpi-grid`, `projects-by-university-chart`, `activity-chart` | — | `university`, `project`, `user`, `report` |
| Universidades | `admin-universities` | `universities-table` | `university-create`, `university-edit`, `university-deactivate`, `admin-assign` | `university` |
| Usuarios | `admin-users` | `users-table` | `user-suspend`, `user-activate`, `user-search` | `user` |
| Denuncias | `admin-reports` | `reported-projects-table`, `category-donut`, `weekly-interaction-chart`, `quick-actions` | `report-review`, `report-dismiss`, `report-suspend-project`, `report-escalate` | `report`, `project` |

## 8. Correcciones al mockup (texto generado con errores)

| En la imagen | Usar |
|---|---|
| "Rerisar Reportes" | Revisar denuncias |
| "Lawa Benítez" (fila repetida) | dato de ejemplo; no replicar |
| "Teltal de Universidades", "Uuuarles Activos" | Total de universidades, Usuarios activos |
| Título "Proyectes Reportados" | Proyectos reportados |
| Dos tarjetas "Categorías de Proyectos" | una donut + una de línea con otro título (ver 4.4) |
| Estadísticas resaltado en "Panel de Control" | resaltar el ítem de la página actual |

## 9. Pendiente (próximos archivos)

- Bienvenida / onboarding (carrera, facultad, intereses omitibles).
- Login y registro.
- Vistas de estudiante y director (catálogo público, mis proyectos, revisión, favoritos).