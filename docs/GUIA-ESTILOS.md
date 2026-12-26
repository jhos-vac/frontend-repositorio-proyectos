# Guía de estilos – RepoDigital / Semillero

Todos los colores salen de las variables de `src/index.css`. Ningún componente escribe un color a mano:
para cambiar la identidad basta con cambiar esas variables.

## Color de marca

El color corporativo es `#041517` (`brand-900`), un verde azulado muy oscuro. La escala `--brand-*`
deriva de él y es la misma en los dos modos.

| Token | Valor | Uso |
| --- | --- | --- |
| `brand-900` | `#041517` | Fondo del modo oscuro, menú lateral y panel de acceso |
| `brand-700` | `#144d52` | Botón principal y enlaces (modo claro), elemento activo |
| `brand-600` | `#1e666c` | Botón principal (modo oscuro), hover, foco, barras de progreso |
| `brand-300` | `#86bfc1` | Acentos y etiquetas sobre fondo oscuro |
| `brand-100` / `brand-50` | `#d7ecec` / `#eef7f7` | Fondos suaves y etiquetas (modo claro) |

La marca se reserva para acciones y navegación. Los estados de proyecto tienen sus propios colores
(`src/lib/status.ts`): en progreso (verde esmeralda) y completado (gris). El estado «por iniciar»
existe en el código por compatibilidad, pero el sistema solo usa los dos primeros (RN-06).

## Neutros

Los neutros (`--slate-*`) llevan el matiz de la marca y se **invierten** en modo oscuro: `slate-900` es
casi negro en modo claro y casi blanco en modo oscuro. Por eso las clases `text-slate-*` funcionan en
los dos modos sin escribir `dark:`.

| Uso | Clase | Modo claro | Modo oscuro |
| --- | --- | --- | --- |
| Títulos y texto principal | `text-slate-900` / `text-foreground` | `#0c1f22` | `#e9f3f3` |
| Texto de apoyo (fechas, correos, descripciones) | `text-slate-500` / `text-muted-foreground` | `#566b6f` | `#8fb0b3` |
| Bordes | `border-slate-200` / `border-border` | `#d5e1e2` | `#17393e` |
| Fondo de página | `bg-background` | `#f3f8f8` | `#041517` |
| Tarjetas | `bg-card` / `bg-white` | `#ffffff` | `#0a2226` |

## Modo claro y oscuro

- El tema lo decide la clase `dark` en `<html>`, que pone `src/store/themeStore.ts`. Mientras el usuario
  no elija un tema con `ThemeToggle`, se sigue la preferencia del sistema operativo; su elección se guarda
  en el navegador.
- La variante `dark:` de Tailwind está atada a esa clase (`@custom-variant dark` en `src/index.css`).
  Sin esa línea, Tailwind 4 aplica `dark:` según el sistema operativo y la interfaz mezcla los dos temas.
- Usa `dark:` solo para colores de la marca o de Tailwind que no se invierten (por ejemplo,
  `text-brand-700 dark:text-brand-300`).

## Contraste (WCAG 2.1 AA)

Mínimo **4,5:1** para texto normal y **3:1** para texto grande (24 px, o 18,66 px en negrita).
Medido en todas las pantallas, en los dos modos, el 16/12/2026 (FE-14).

| Modo | Combinación | Contraste |
| --- | --- | --- |
| Claro | Texto principal sobre el fondo | 15,9:1 |
| Claro | Texto de apoyo sobre tarjeta blanca | 5,6:1 |
| Claro | Texto de apoyo sobre `muted` | 4,9:1 |
| Claro | Botón principal (blanco sobre `brand-700`) | 9,5:1 |
| Claro | Enlace `brand-700` sobre el fondo | 8,9:1 |
| Oscuro | Texto principal sobre el fondo | 16,5:1 |
| Oscuro | Texto de apoyo sobre tarjeta | 7,1:1 |
| Oscuro | Texto de apoyo sobre `muted` | 6,4:1 |
| Oscuro | Botón principal (blanco sobre `brand-600`) | 6,6:1 |
| Oscuro | Acento `brand-300` sobre el fondo | 9,1:1 |

Reglas para no romperlo:

- No uses `text-slate-400` ni más claro para texto: no llega a 4,5:1 en modo claro. Queda para íconos
  decorativos, bordes y estados deshabilitados.
- El texto de apoyo es siempre `text-slate-500`.
- Texto blanco solo sobre fondos sólidos (`brand-600` o más oscuro). Sobre una imagen, ponle una capa
  oscura debajo (por ejemplo, `bg-black/55`).
- Al agregar un color nuevo, comprueba su contraste en los dos modos.

## Tipografía y tamaños

- Fuente: Public Sans (respaldo: Open Sans y la fuente del sistema).
- Tamaños: 12, 14, 16, 20 y 28–30 px. El texto de 10–11 px solo para etiquetas cortas.
- Títulos de sección (`<h1>`): `text-3xl font-semibold tracking-tight text-slate-900`. El peso del título es `font-semibold`, no `font-bold`.

## Dispositivos

- La interfaz se revisa a 375 px (móvil), 768 px (tableta) y 1440 px (escritorio).
- En ningún ancho debe haber desplazamiento horizontal de la página (las tablas anchas se desplazan
  dentro de su propio contenedor). Por debajo de 768 px las tablas pasan a tarjetas (FE-13).
- El menú lateral queda fijo desde 1024 px (`lg`). Por debajo, se oculta y se abre con el botón de menú
  de la barra superior; así la tableta usa todo el ancho para el contenido.
- En la barra superior, el texto «Registrar proyecto» y el atajo Ctrl K aparecen desde 1024 px; el
  selector de período se limita a 11 rem hasta 1280 px.

## Estructura

- `components/layout/`: `AppLayout` (menú + barra superior), `Topbar`, `GlobalSearch`, `NotificationBell`,
  `ProtectedRoute`, `RoleRoute`, `GuestRoute`, `AuthLayout`.
- `components/common/`: `StatCard`, `StatusBadge`, `InitialsAvatar`, `ProgressBar`, `EmptyState`,
  `LineageTree`, `ThemeToggle`.
- `components/projects/`: `ProjectFilesPanel`, `StudentPicker`, `SimilarProjectsHint`, `BulkProjectsDialog`.
- `components/ui/`: componentes base de shadcn (botón, tarjeta, diálogo, tabla, formulario…).
- `store/periodStore.ts`: período académico elegido en la barra superior (filtra Inicio y Proyectos).
- Las rutas internas cuelgan de `ProtectedRoute` + `AppLayout` en `App.tsx`; no incluyas el menú lateral
  en las páginas.
