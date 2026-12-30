# Guía Frontend — vigente

Stack: **Next.js 16.1.6 (App Router)**, **React 19.2.3**, **TypeScript 5.9.3**, **Tailwind CSS 4**, **shadcn/ui** (estilo **new-york**, RSC, tokens CSS, `baseColor: neutral`), **CVA** + `cn()` (`clsx` + `tailwind-merge`), **Geist** / Geist Mono, **lucide-react**, **sonner**, **Radix**, ESLint 9 + `eslint-config-next`. Desktop-only. Zod v4 en el borde de formularios.

**No leas este archivo entero.** Usá la tabla de abajo y saltá a la sección del patrón o módulo que estás tocando.

Lógica de negocio, persistencia y gates: `docs/BACKEND_GUIDELINES.md`. Contrato HTTP de ARCA, WhatsApp / Meta, `OPENIA_` y Mercado Pago: `docs/BACKEND_API_GUIDELINES.md`. IA Diseño / Asistente IA: `docs/AGENTEIA_GUIDELINES.md`.

| Qué estás haciendo | Leer |
|--------------------|------|
| Cualquier UI nueva o cambio visual | **Guía para IA** + **§4 Checklist** |
| Página con tabla/filtros | **§1.1–1.3** |
| Modal | **§1.4** + `AppModal` / `ModalTablaConFiltros` en **§2.3** |
| Lista desplegable (elegir una o varias) | **Guía para IA** punto 8 + `FiltroMultiSelect` en **§1.2** / **§2.3** |
| Boolean / SÍ/NO en modal | **Guía para IA** punto 10 + `ModalSiNoChoice` en **§1.4** |
| Checklist de ítem en tabla | **§1.3** Control de ítem |
| Finder (columnas de catálogo) | **§1.5** |
| Sidebar / áreas / URLs | **§1.6–1.7** |
| Typeahead / combobox listbox | **§1.8** + `TYPEAHEAD_LISTBOX_*` en **§2.2** |
| Contorno de Input / Select / textarea | **Guía para IA** punto 7 + **§2.1** |
| Clase CSS o constante de estilo | **§2** |
| Comportamiento de una pantalla concreta | **§3** (solo esa subsección) |
| Reposición Corp. / COMPRAS CORP. | **§3** Administrador · COMPRAS CORP. + Pedidos · Pedir Mercadería |
| Tablero de Ventas | **§3** Ventas · Tablero |
| Consulta Técnica | **§3** Ventas · Consulta Técnica |
| Lista Precios / Edición Masiva | **§3 Proveedores** |
| Ptos. Vtas. | **§3** Ptos. Vtas. |
| IA Diseño / Asistente IA | `docs/AGENTEIA_GUIDELINES.md` |
| Prohibido reintroducir | **§5** |

`/administrador`, `/finanzas` y `/marketing` son **hubs vacíos** (panel central sin datos). `/ventas` (`/` redirige acá) muestra el **tablero** (Ventas sucursal / Ventas globales). El resto del contenido aparece al elegir una **ruta hoja** en el sidenav. Al cambiar de área: **Ventas** → `/ventas`, **Administrador** → `/administrador`, **FIN & CONT.** → `/finanzas`, **Marketing** → `/marketing`.

---

## Guía para IA

1. **Tokens.** Nunca `bg-white`, `text-slate-*`, `bg-slate-*`, `border-slate-*`, ni paletas genéricas (`emerald-*`, `amber-*`, `blue-*`) para estados. Usar `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-muted`, `border-border`, `primary` / `accent` / `accent2`, o constantes de `@/lib/ui-classes` (`CALLOUT_WARNING_CLASS`, `TEXT_SUCCESS_CLASS`, `TEXT_WARNING_CLASS`, `TABLE_ROW_*`). Chrome de app (slidenav, `.section-header`, pies `.pie-pagina` / `tfoot` / `.finanzas-resumen-tarjeta` / footer de modal): `--sidebar` (azul oscuro).
2. **`cn()`.** Siempre. Prohibido `` className={`${a} ${b}`} ``. Una sola utilidad por eje (`px-8`, no `px-4 px-6 px-8`).
3. **Desktop-only.** Sin breakpoints Tailwind (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`, `max-*:`). Las keys CVA `sm`/`md`/`lg` de `Button`/`AppModal` no son breakpoints. **Excepciones vigentes:** Envios · **Conductor** (lienzo fijo `w-[24rem]`, sin media queries); Seguimiento Fiscal usa `grid-cols-1 gap-4 lg:grid-cols-2 lg:grid-rows-2`.
4. **Cascarón.** Páginas a pantalla completa: `.area-page-shell` (opcional `bg-gris`). No duplicar `flex h-screen min-h-0 flex-col overflow-hidden`.
5. **Página con tabla.** `ClassicFilteredTableLayout` → `filters` = `FilterBar` `filtros-contenedor-tienda bg-card` → `children` = `.contenedor-tabla-gestion` + `Table` de `@/components/ui/table`. Padding horizontal lo pone el layout (`density` default `px-8`, `compact` `px-6`); vertical = `--espacio-filtros-vertical` (`.contenedor-pagina-con-filtros`). No repetir `px-*` ni `py-*` extra en filtros/tabla/children.
6. **Búsqueda.** `useFiltrosConBusqueda` + `FiltroBusquedaInput`. No reimplementar debounce ni foco. `matchByMultiTerm` (default: dígitos = token entero). Lista Clientes: `{ numericAsContains: true }` (CEL/CUIT por substring).
7. **Contorno de campos.** Todos los `Input`, `SelectTrigger`, `textarea`, combobox de valor y filas TRUE/FALSE (`ModalSiNoChoice` / `MODAL_BOOLEAN_SWITCH_ROW_CLASS`) llevan **línea 1px `--primary`** (`border-input`; token `--input` = `--primary`). No `border-border` ni `--gris-inset` en el recuadro del campo. Filtros: `.input-filtro-unificado` (mismo color + altura/tipo de filtro). Buscador del desplegable: `.select-search-input`. Excepción: input **interno** de máscara/stepper (`border-0`) cuyo cascarón ya tiene el borde; igual el Select de catálogo de producto con **«+»** GESTIONAR (`ProductoTiendaCampos`: cascarón `border-input`, trigger `border-0`). Switch unchecked: `bg-gris-inset` (no `bg-input`).
8. **Selects / listas desplegables.** Prohibido `<select>` nativo y `<select multiple>`. Elegir **una**: `Select` shadcn (`SelectContent` con buscador **BUSCAR...**). Elegir **una o más**: `FiltroMultiSelect` (trigger `SELECT_TRIGGER_FILTER_CLASS` + panel portal `z-[90]` `role="listbox"` + `SelectSearchInput`; los checkboxes van **dentro** del panel; tildar no cierra el panel). No lista siempre visible de opciones (`<ul>` de recuadros con `<input type="checkbox">`). Valor vacío del Select: sentinel `"none"` / `"todos"` (Radix no admite `""`). Triggers de filtro: `SELECT_TRIGGER_FILTER_CLASS` + `className="select-content-filtro"` `position="popper"` `side="bottom"` `align="start"`. **Excepción:** botones cuadrados `Button` (`default`/`outline` + `border-primary`; clase `BOTON_FORMA_PAGO_CLASS`): cobro en pasos (`SelectorPasosFormaPagoCobro` en Generar Comprobante, Cobros de factura y Pago CC), `FacturaDescuentoModal` toggle **DESC. POR FORMA PAGO** / **PERSONALIZADO** (`role="radiogroup"`, primero en el modal) y botones cuadrados de **FORMA DE PAGO** debajo (solo en DESC. POR FORMA PAGO), y **Generar Pedido** (`GenerarPedidoToolbarButton`: PROVEEDORES una opción; TIPO DE PEDIDO una o más).
9. **Tablas.** Un solo look: `.tabla-gestion-compacta`. Encabezados **MAYÚSCULAS + negrita**. Celdas `.celda-datos`. Vacío = `""` (no `"-"`/`"—"`; `fmtCelda` / `fmtNumero` de `@/lib/format`). Flujo De Fondo y Venc. Gastos: `fmtMontoAr` (`$` + 2 decimales). Compras y recepción de pedido: `fmtPesos` (`$ ` + 2 decimales). Tablero de Ventas: `fmtPrecioPesos` (`$` + 0 decimales). Cotización USD de Lista Prod. Prov.: `fmtCotizacionUsd` (2 a 4 decimales, sin símbolo). Cantidad o stock: `fmtCantidad` (entero si no hay fracción; si no, un decimal `0,5`). No usar `fmtNumero` ahí (redondea y oculta 0,5). Scroll **solo** en `.contenedor-tabla-gestion` (el wrapper `data-slot="table-container"` **no** lleva `overflow-y-auto`). Sticky: `thead th`. 100 ítems/página (`PAGE_SIZE`). Botón solo ícono en fila: `variant="ghost"` `size="icon"` + `TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS` (no `outline` + `icon-xs`). Columna tilde: encabezado = ícono `Check`. **Control de ítem** (checklist local): `TablaControlItemHead` + `TablaControlItemCelda`; no duplicar el badge. Caja `.tabla-check-toggle`: rectángulo borde `#0072bb`, fondo `card`; tilde `#0072bb` si es verdadero (no rellenar con `bg-primary`). Cuadrado al 70 % del alto de la fila y borde `2px`: `.tabla-check-toggle--cuadrado`. Columna booleana **solo lectura sin caja** (p. ej. **IMP. CHEQUE** en Cobros & Cx Financiero): solo `Check` con `TABLE_ROW_ACTION_ICON_CLASS` + `text-[#0072bb]` si es verdadero; vacío si es falso.
10. **Modales.** `AppModal` (o `ModalTablaConFiltros` si hay tabla seleccionable). Botones: `Button` shadcn (`default` / `outline`). Configuración TRUE/FALSE o SÍ/NO: `ModalSiNoChoice` (etiqueta MAYÚSCULAS + `Switch`; **sin** texto de ayuda). No pares de botones SÍ/NO ni Select SI/NO si el valor ya es booleano. Excepción: tri-estado o “debe elegir” sin default (Select). Labels de campo: `text-foreground` (`ModalMicroLabel`). No `max-w-*` extra si coincide con `size`.
11. **Texto.** Títulos de modal: MAYÚSCULAS. Botones: Title Case. Sidebar: módulo MAYÚSCULAS, submódulo Title Case. **Alta de un elemento** (ítem de sidenav, botón de header o CTA): ícono `Plus` y etiqueta **Nuevo** / **Nueva** + el sustantivo, según el género (`+ Nuevo …`: **Nuevo Item**, **Nuevo Comprobante**). No usar **Crear** ni **Agregar** como etiqueta. Filtros, placeholders y `TableHead`: MAYÚSCULAS. La máscara (campo vacío) se fuerza en `globals.css` con `text-transform: uppercase` en `input`/`textarea` `::placeholder`, en `[data-slot="select-trigger"][data-placeholder]` y en `button[data-placeholder]` (multi-select vacío). El valor elegido no se transforma. Abreviaturas con punto (Px., Cx., Dto., Cant., Cod.).
12. **Fechas de negocio.** `@/lib/fechaArgentina`. `@db.Date` → `isoYmdFromPrismaDateOnly` (no `dateToIsoYmdArgentina` sobre ese `Date`). El rango del filtro FECHA se muestra con `etiquetaRangoFechasFiltro`. El calendario nativo de un `input type="date"` se abre con `abrirSelectorFechaNativo` (`@/lib/selectorFechaNativo`).
13. **Navegación interna.** `useRouter().push`, no `window.location.href`.
14. **Excepción hex (no copiar).** Solo **Balance mensual**: cabecera `#0072BB` + texto blanco; filas resultado `#a9d6f1` / `#063652`.
15. **Al cerrar.** Checklist **§4**. Clase global nueva → registrarla en **§2**.

---

## 1. Patrones

### 1.1 Página

```tsx
<div className="area-page-shell">
  <ClassicFilteredTableLayout
    title="Módulo"
    subtitle="Submódulo"
    actions={<>…</>}
    filters={<FilterBar className="filtros-contenedor-tienda bg-card">…</FilterBar>}
  >
    <div className="contenedor-tabla-gestion">
      <Table variant="compact">{/* … */}</Table>
    </div>
  </ClassicFilteredTableLayout>
</div>
```

- Header: `ClassicFilteredTableLayout` usa `ClassicPageHeader`. Núcleo: `PageSectionHeader`. Fondo `--sidebar`; título/subtítulo `--sidebar-foreground`. Visual: **MÓDULO** → **SUBMÓDULO 1** → **Submódulo 2**. Fila del header en 3 columnas: módulo (izquierda) | **NOTIFICACIONES** (centro) | **ACCIONES** (derecha).
- **`actions` del header:** `PageSectionHeader` las envuelve en `HeaderAccionesMenu`. En pantalla hay **un** botón **ACCIONES** alineado a la **derecha**; al hover (o foco) se despliega la lista de la ventana. No dejar una fila de botones sueltos en el header. Los call sites siguen pasando `Button` / `ToolbarActionButton` / triggers de modal como `actions`. Escape cierra el menú. La acción de alta se llama **Nuevo …** (title case: **Nuevo Usuario**, **Nueva Transferencia**), no **Crear …**.
- **NOTIFICACIONES del header:** `PageSectionHeader` renderiza `NotificacionesHeaderButton` **centrado** (ícono `Bell`, `Badge` `destructive` con no leídas, tope `99+`) mientras haya un aviso sin resolver, aunque ya esté leído. Sin pendientes, el botón no se renderiza. El `Badge` cuenta solo las no leídas. Destinatario = sucursal del usuario de pestaña (`leerUsuarioSesion`); sin usuario o con 401/403 no se muestra. Refresco: polling **60 s** (omite pestaña oculta) + cambio de ruta + `visibilitychange` + evento `EVENTO_NOTIFICACIONES_REFRESCAR` (`pedirRefrescoNotificaciones()` tras crear / resolver). Clic → `NotificacionesModal` (`AppModal` `xl` `h-[90vh]` `max-w-[min(49.152rem,calc(100%-2rem))]`; tabla **SUC. & USUARIO EMITE** | **NOTIFICACIÓN** (`TRANSFERENCIA` / `CONSULTA STOCK`) | **TAREA** (`EMITIÓ TRANS.` / `CORRIGIÓ TRANS.` / `ACEPTÓ TRANS.` / `ELIMINÓ TRANS.` / `PIDE CONFIRMAR STOCK` / `CONFIRMA STOCK` / `CORRIGE STOCK` / `PIDE RESERVAR`) | **SUC. & USUARIO** | **ACCIONES** (`ListTodo`); primera columna **FECHA** (`dd/mm hh:mm`). Filas de `.tabla-notificaciones`: alto fijo `2.75rem` y texto `.notificacion-dos-lineas`. **Urgente** (PIDE CONFIRMAR, CONFIRMA, CORRIGE): panel fijo (`z-[100]`, no es `Dialog`) hasta resolver, con **Resolver Ahora** y **Resolver En 1 Minuto** (`sessionStorage`, 60 s). **Importante** (EMITIÓ, CORRIGIÓ, ACEPTÓ, ELIMINÓ, PIDE RESERVAR): **Marcar Leída** y **Resolver Ahora**. **Acceder** abre `StockTransferenciaModal` o **Confirmar Stock** (`ConfirmarStockNotificacionModal`) tras **450 ms**, sin apilar `Dialog`. No agregar otro botón de notificaciones por pantalla. Prioridad y catálogo: BACKEND **§3.4**.
- `contentWidth`: `default` (`max-w-7xl`) | `wide150` (Comp. Para Vta. y Comp. Para Compra) | `full` (Balance, Gastos, Flujo, Calcular Lts, Px Tintométricos, Envios).
- El hueco encabezado → primer bloque lo pone `.contenedor-pagina-con-filtros` (`--espacio-filtros-vertical` = `1rem`). No añadir `py-4` en `children`.
- Card envolviendo tabla: `className={cn("card-tabla-envoltorio", "flex-1")}`.
- CFTL **sin** `filters`: Calcular Lts, Px Tintométricos (card de cálculo; acciones de editor en `actions`). Hubs vacíos: `return null`. Finder sin `FilterBar`: Gestionar Gastos (modal de Gastos), Ideas Marketing. Envios · Programados abre el wizard de alta desde el header (sin finder de página).

### 1.2 Filtros

- `FilterBar` > `FilaFiltrosDesplegables` (default **5** columnas; `columnas={6}` o `columnas={7}` solo con esa cantidad de Selects) + `FilterRowSearch` + `LimpiarFiltrosButton` (siempre visible).
- Si la pantalla usa **dos** `FilterBar` apilados, envolver ambos en `.filtros-doble-bloque-compacto`.
- Cada Select de página en `FiltroIndividualContainer`. En modal: `FiltroIndividualContainer` o `FiltroBusquedaInput` (X propia); no `LimpiarFiltrosButton`.
- Al limpiar un Select de filtros, el trigger vuelve a mostrar su placeholder. `Select` normaliza `value null/undefined` a `""`. Preferir `value={estado ?? ""}` cuando el estado representa “sin filtro”.
- Sin búsqueda: **una sola fila**. El tacho (`LimpiarFiltrosButton`) va en `FILTER_INLINE_ACTION_SLOT_CLASS` (a menudo `col-span-2` si hay ≤3 Selects). Con **5 Selects**, el slot va a la derecha del grid (`FilterRowSelection` `flex-nowrap` + `shrink-0`); **no** una segunda fila. No mostrar contador de resultados.
- Rango de fechas: `FilterRowDateRange` + `FiltroRangoFechasCalendarioModal`.
- Multi-select (página o modal): `FiltroMultiSelect`. Vacío = placeholder. Meses/años de Estadísticas y Gastos: `FiltroMultiCheckboxLista`. Etiquetas de mes en mayúsculas: `MESES_CALENDARIO_MAYUS` (`@/lib/estPorProdPeriodo`). Select MES de Balance IVA / IIBB y de Ajustar Saldo: `MESES_FILTRO_EST_POR_PROD`. El mismo patrón a mano solo si ya existe (`MktMultiSelectCatalogo`, tipo de pedido). No `<select multiple>`. No `<ul>` de checkboxes a la vista.
- Sucursal vacía en Vendedor (pedidos / stock): `useAplicarSucursalPreferidaSiVacia`. Opciones de sucursal de pedido: `sucursales` con `pedido = true`. **Excepción:** Pedir Mercadería y Control Stock / Movimientos = sucursal del usuario de pestaña (`leerUsuarioSesion`); **sin** Select SUCURSAL.

### 1.3 Tablas

- Altura fila datos: `--tabla-body-row-min-height` (**2rem**). Encabezado: `--tabla-thead-height` (mín. 2 líneas).
- Texto que no entra en la celda (`.tabla-gestion-compacta`): al pasar el mouse, `TablaCeldaTextoCompleto` superpone un cartel con el texto completo. Si entra entero, no aparece. No usa el `title` del navegador.
- Bloque secundario: `tabla-bloque-secundario-head*` / `*-cell*` (`*-divider` = inicio de sub-bloque). Segunda fila de encabezado: `tabla-thead-segunda-fila`. Tercera fila, solo Margen Contribución: `tabla-mc-resumen-subtitulos` bajo `.tabla-fin-ana-mc-resumen`.
- Subencabezado en `tbody`: `TablaSubencabezadoSeccionRow`.
- **Control de ítem:** primera columna de checklist local (`TablaControlItemHead` + `TablaControlItemCelda`). Encabezado = ícono `Check` (`sr-only` LISTA DE VERIFICACIÓN). En Recepción de Compra ese encabezado es un botón sin etiqueta: el primer click muestra solo ítems sin checklist confirmado y el segundo vuelve al listado completo. Celda: badge circular `bg-primary/20` si está marcado; hueco `h-7` si no. Las acciones (OK, etc.) van en **ACCIONES**. Fila: `recepcion-fila-verificada` / `recepcion-fila-pendiente` (`.tabla-recepcion-pedido`). Usos: Recepción de Compra, Nota de Crédito (Compras).
- Pie de totales: o `TableFooter` en la misma tabla, o bajo el scroll (`contenedor-tabla-gestion--pie-fijo`): tarjetas `.finanzas-resumen-tarjeta`, o una segunda `<Table>` solo con `<tfoot>` y el mismo colgroup (`.contenedor-tabla-gestion--pie-fijo-pie`; Balance IVA, Balance IIBB, Cx Fin Cobros).
- Paginación URL: `PaginacionTabla`. Cliente: `PaginacionClient`. Backend: `skip`/`take` + `total` / `totalPaginas`.
- `<table>` nativo: solo `TablaGastos`, `PrintStock` (impresión) y leyenda de `GraficoMcVsPorcUtilidad`.
- Anchos estáticos: `<col className="w-[20%]" />`. `style` solo si el ancho es dinámico.

### 1.4 Modales

| Caso | Componente |
|------|------------|
| Formulario / confirmación | `AppModal` dentro de `Dialog` |
| Tabla + filtros + selección | `ModalTablaConFiltros` (`single` / `singleConfirm` / `multi` / `multiQuantity`) |
| Tabla de selección “vieja” ya migrada | Preferir `ModalTablaConFiltros` o `AppModal`; `modal-app` BEM sigue en call sites existentes (`SeleccionarProductoModal`) |

`AppModal`: `size` `sm|md|lg|xl` (md = `max-w-lg`), `padding`, `scrollBody` (default true), `hideBodyScrollbars`, `bodyShellClassName`. Tabla + pie fijo: tabla `flex-1 min-h-0`; no `h-0`. Wizard Envios · Nuevo Envío: `size="xl"` `MODAL_H_85VH_CLASS` (`scrollBody={false}`). Factura · DESCUENTO (`FacturaDescuentoModal`): `size="xl"` `h-[calc(100dvh-2rem)] max-h-[calc(100dvh-2rem)]` `scrollBody={false}`; tabla `flex-1 overflow-auto`. Búsqueda avanzada y Px Sugeridos: `h-[85vh]`. No apilar dos `Dialog` a la vez. **Stacking:** overlay/contenido `z-[80]` (por encima del typeahead `z-[70]`); `SelectContent` y panel de `FiltroMultiSelect` en modal `z-[90]` (portal). **Boolean / SÍ/NO:** `ModalSiNoChoice`. **Formulario seccionado** (modelo: `CrearEditarClienteModal`): `<section className="modal-seccion-formulario">` con encabezado `MODAL_SECCION_TITULO_CLASS`; cada sección tiene contorno `1px` `--primary` y línea inferior `2px` `--primary`. **`FacturaGenerarComprobanteModal`:** un `Dialog` en dos pasos (no apilar). 1) **COBRO** (venta): `SelectorPasosFormaPagoCobro`; **Agregar** con saldo 0 pasa solo a 2; **Continuar Con Saldo Impago** si queda saldo. 2) **GENERAR COMPROBANTE** (pie **Volver**; botones **GENERAR** / imprimir / descargar: `outline` + `border-primary`). Cards `rounded-lg border border-border bg-muted/20 p-4`. Tri-estado o alta sin default (p. ej. Proveedor Mercadería, ¿discrimina IVA? con `SelectDiscriminaIva`) sigue en Select. **Catálogos «GESTIONAR…»** (modelo: Entidades): `AppModal` `size="lg"` título MAYÚSCULAS; `GestionarListaBusquedaBar`; lista `GESTIONAR_LIST_UL_CLASS` / fila `GESTIONAR_LIST_ROW_CLASS` con lápiz/tacho `GestionarListaFilaAcciones`; nombre en mayúsculas `InputNombreMayusculas`; alta/edición/baja en `Dialog` hijo `size="sm"`; el padre **permanece abierto** tras CRUD. No usar `key` en el page client que remonte al `router.refresh()` del catálogo. Si hay `Dialog` hijo, ignorar el `onOpenChange(false)` del padre al cerrar el hijo (`useIgnorarCierrePadreGestionar`). **Formas Pago** (`GestionarPagosFinAnaCosFinaModal`): mismo cascarón; **sin** arrastre. Alta/edición: **NOMBRE** → **ENTIDADES** (`FiltroMultiSelect`; opcional). **Cuotas** (`GestionarCuotasFinAnaCosFinaModal`): mismo cascarón; **NOMBRE** y **CANT. CUOTAS**. **Tipo Caja** (`GestionarTesoreriaTipoCajaModal`): mismo cascarón; alta/edición en `Dialog` hijo.

### 1.5 Finder

`@/components/shared/catalogo-finder/` + `CATALOGO_FINDER_*` en `ui-classes`. Columnas con header `bg-primary` (`headerVariant="finder"` default), `+` (`nuevoLado`: `end` default, `start` en Ideas), `className?` para altura en modal. Wizard Envios: `headerVariant="titulo"` **en todos los pasos**. Paso CLIENTE / DIRECCIÓN: `mostrarNuevo={false}` y CTA **Nuevo Cliente** / **Nueva Dirección**. Filas: hover editar/eliminar por default; `eliminarSiempreVisible` deja el `Trash2` fijo. En Envios · CLIENTE y DIRECCIÓN, `accionesSiempreVisibles`. Selección `CATALOGO_FINDER_ROW_SELECTED_CLASS`. `nombreAccion` opcional (Envios · DIRECCIÓN: `MapPin`). `iconoIzquierda` opcional (Envios · PINTOR: `Users`). Envios · CLIENTE: `reservarEspacioIconoIzquierda`. Envios · DIRECCIÓN: `nombreContenido` + `EnviosProyectoListadoLineas` (3 líneas). `busqueda?` queda fijo bajo el encabezado. Usos: Gestionar Gastos (5 cols, modal de Gastos), Comp. Categorías (4), Ideas (2), Envios · Crear Envío. Columna **GASTO FINAL**: la fila muestra **SUCURSAL** y **PROVEEDOR**. Al hover, `Eye` **Ver** + `Pencil` / `Trash2` (editor). **Ver** abre `VerFinBalGastoFinalModal`.

### 1.6 Sidebar y áreas

SSOT: `src/lib/appRoutes.ts` (URLs), `src/lib/main-app-areas.ts`, `administracionNav.ts`, `Sidebar.tsx`. Sin módulos visibles: `SidebarNavVacio`.

| Área (UI) | id (`modulos_permitidos`) | Entrada (hub) |
|-----------|---------------------------|---------------|
| Ventas | `gestion-productos` | `/ventas` (`/` redirige acá) |
| Administrador | `finanzas` (habilitarlo da rol `editor`) | `/administrador` |
| FIN & CONT. | `area-finanzas` | `/finanzas` (`/area-finanzas` redirige) |
| Marketing | `marketing` | `/marketing` |

**Área por URL:** `getMainAppAreaIdFromPathname` usa solo el **primer segmento** (`/administrador` → `finanzas`, `/finanzas` → `area-finanzas`, `/marketing` → `marketing`, resto → `gestion-productos`).

El recuadro de **módulo general** (VENTAS / ADMINISTRADOR / FIN & CONT. / MARKETING) vive en un ancla fija al tope del slidenav. Orden SSOT: `MAIN_APP_AREAS`.

**Ventas:** hover en el recuadro lista todos los módulos; click carga las funciones **debajo**. Si no hay módulo de ruta ni elección, el recuadro queda en el **primer** módulo visible. Logo `fuentes_logos/logo_tiendacolor_letras_blancas.png` al pie (`w-[50%]`): enlace al hub `/ventas`. Orden: **VENTAS** (Nuevo Comprobante / Facturas / Presupuestos / Clientes / Envios / Px Tintométrico / Consulta Técnica) → **COMPRAS** (Pedir Mercadería / Recep. Pendientes / Recep. Confirmadas; Tintométrico sale del menú y la ruta se conserva) → **HERRAMIENTAS** (Calculadora de Lts / Buscar Cod. Imagen / Diseñar) → **STOCK** (Control Stock, Trans. Depósitos, Movimientos). URLs en `/ventas/{módulo}/{función}` (§1.7). Rol `simple` ve estos módulos; CRUD de prompts IA solo `editor`.

**FIN & CONT.** (`AdministracionAccordionNav pillars={FIN_PILLARS}`): TESORERIA → Cajas / Movimientos / Flujo De Fondos | BALANCE → Balance Mensual / Gastos / Cx Merc. Vend. / Cx Fin Cobros / Balance IVA / Balance IIBB | OPERACIONES → Comp. Compras / Venc. Gastos. Cada pilar tiene `basePath` (`/finanzas/{módulo}`).

**Administrador** (`AdministracionAccordionNav`): **PRODUCTOS** (Lista Productos / Px. Listas / Px. Competencia / Comp. Para Vta.) → **PROVEEDORES** (Lista Prod. Prov. / Proveedores / Comp. Para Compra; Reglas Descuentos activa este pilar) → **COBROS & DESC.** (Descuentos / Cobros & Cajas / Cobros & Cx Financiero / Seguimiento Fiscal / Margen Contribución / Ptos. Vtas.; Descuentos `PERMISOS.descPromos.acceso`, las de cobros `PERMISOS.finanzas.acceso`) → **COMPRAS CORP.** (Pedido Reposición / Conf. Reposición / Pedidos A Fábrica) → **ESTADÍSTICAS** (Vtas por Prod. / Vtas, Ptos y Cobros / Vtas & Proyecciones) → **USU. & SUC.** (Usuarios / Sucursales) → **WHATSAPP** (Prueba; solo editor).

**Marketing:** **PUBLICACIONES** (Calendario, Ideas Contenido, Objetivos) → **BASE MULTIMEDIA** (Base Multimedia, Colores Marca). Lectura libre; mutaciones `editor`.

**Dock** (abajo, `mt-auto`, `gap-2`): `ImportStatusIndicator` (sin caja si no hay importación) → separador → superficie sesión (`sidebar-user-switcher-surface`) → logo. El usuario del dock (ícono `User`, nombre y debajo la sucursal) viene de la sesión del servidor (`AppShell` → `Sidebar` → `SidebarAreaSwitcher usuario`); click abre **Cerrar Sesión** (`AppModal` sm → `cerrarSesionAction` → `/ingresar`). El recuadro de módulo general lista **solo** `modulos_permitidos` y cambia de área **sin clave**. Import Excel: `ImportStatusIndicator`.

**Excepción Envios · Conductor:** `AppShell` no monta el slidenav (`esRutaEnviosConductor`). El chofer usa el link público `/conductor/{token}`: misma `EnviosConductorPageClient` con `tokenPublico`. El middleware lo encierra en esa ruta.

**Ingreso (`/ingresar`, `IngresarPageClient`):** sin slidenav. Una sola vista (`h-screen` `overflow-hidden` `justify-start` `pt-16` `bg-primary`): logo y **un** bloque `bg-card` `w-[24rem]` con **SUCURSAL**, **USUARIO** y **CONTRASEÑA**. Si el usuario no tiene clave: NUEVA + REPETIR, mínimo 4. Al ingresar: `guardarUsuarioSesion` + `router.replace` al primer módulo permitido. Administrador · **USUARIOS:** `ModalSiNoChoice` **SUPER (TODOS LOS MÓDULOS)** dentro de **MÓDULOS PERMITIDOS**. Sin columna CONTRASEÑA. Botón `KeyRound` **Restablecer Contraseña**.

### 1.7 URLs

**Regla:** toda función vive en `/{área}/{módulo}/{función}`, con los mismos nombres que el sidenav (kebab-case). Las carpetas de `src/app/` siguen ese árbol. **SSOT:** `APP_ROUTES` en `src/lib/appRoutes.ts`. Las constantes por dominio (`GP_ROUTES`, `FACTURACION_ROUTES`, `VTAS_COBROS_ROUTES`, `MARKETING_ROUTES`, `ESTADISTICAS_PRODUCTOS_ROUTES`, `USUARIOS_PATH`, `SUCURSALES_CATALOGO_PATH`, `DESC_PROMOS_PATH`) **derivan** de `APP_ROUTES`; no escribir literales de ruta en `revalidatePath`, `router.push` ni `href`.

| Área | Módulo | Funciones |
|------|--------|-----------|
| `/ventas` | `ventas` | `crear` (alta, sin sidenav; `?clase=venta`\|`presupuesto`, `hrefFacturaCrear`), `comprobantes`, `presupuestos`, `px-sugeridos` (redirige al hub), `px-tintometrico`, `consulta-tecnica` |
| | `compras` | `pedir-mercaderia`, `compras-emitidas`, `compras-recepcionadas`, `tintometrico` (fuera del menú) |
| | `envios` | `programados`, `conductor` (sin slidenav) |
| | `clientes` | `cuentas-corrientes`, `lista-clientes` |
| | `herramientas` | `calculadora-lts`, `buscar-cod-imagen`, `disenar` |
| | `stock` | `control-stock`, `transf-depositos`, `movimientos` |
| `/administrador` | `productos` | `lista-productos`, `px-listas`, `px-competencia`, `analisis-cat`, `cx-compra` (fuera del menú; redirige) |
| | `cobros-desc` | `descuentos`, `formas-pago-presupuesto` (redirige a Descuentos), `cobros-cajas`, `cobros-cx-fina`, `seguimiento-fiscal`, `margen-contribucion`, `ptos-vtas` |
| | `proveedores` | `lista-prod-prov` (+ `/reglas-descuentos`), `proveedores`, `analisis-cat-compra` |
| | `pedidos-a-fabrica` | `pedido-reposicion`, `conf-reposicion`, `pedidos-a-fabrica` |
| | `estadisticas` | `ventas`, `vtas-ptos-cobros`, `proyecciones` |
| | `usuarios` | `usuarios`, `sucursales` |
| | `whatsapp` | `prueba` |
| `/finanzas` | `tesoreria` | `cajas`, `movimientos`, `flujo-de-fondos` |
| | `balance` | `balance-mensual`, `gastos`, `cx-merc-vend`, `cx-fin-cobros`, `balance-iva`, `balance-iibb` (`/finanzas/balance` redirige a Balance Mensual) |
| | `operaciones` | `comp-compras`, `venc-gastos` |
| `/marketing` | `publicaciones` | `calendario`, `ideas-contenido`, `objetivos` |
| | `base-multimedia` | `base-multimedia`, `colores-marca` |

Fuera del árbol: `/ingresar`, `/cc/{token}`, `/conductor/{token}`, `/api/...`.

**Redirects:** `LEGACY_ROUTE_REDIRECTS` → `redirects()` de `next.config.ts` (`permanent: true`, conserva query string). **No** crear páginas de redirect en `src/app/`; agregar la entrada en `LEGACY_ROUTE_REDIRECTS`.

**Nueva función:** (1) agregar la ruta en `APP_ROUTES`; (2) crear `src/app/{área}/{módulo}/{función}/page.tsx`; (3) agregarla al sidenav; (4) si reemplaza una URL, sumar el redirect.

### 1.8 Typeahead / combobox listbox

Patrón de lista de sugerencias bajo un input (`role="combobox"` + panel `role="listbox"`). Usado en Factura · Crear (productos y clientes).

- **Debounce:** `useFiltrosConBusqueda` (≥ 3 caracteres típico).
- **Typeahead de clientes reutilizable:** `FacturaClienteTypeahead`. El panel CLIENTE | PINTOR | SALDO es `FacturaClienteTypeaheadLista`. Crear usa el mismo panel con `onEditar`.
- **Texto fijado por código:** si el input **no tiene foco**, el hook repone `qActual`. Cuando el valor se carga desde el código, pasá ese mismo valor en `qActual` y vacialo cuando el usuario escribe.
- **Panel:** `TYPEAHEAD_LISTBOX_PANEL_CLASS` (`z-[70]`). Altura fija: `TYPEAHEAD_LISTBOX_PANEL_HEIGHT_CLASS` (`h-72`). **Estirar al bloque padre** (Factura · Crear productos): overlay `absolute inset-4` + `TYPEAHEAD_LISTBOX_PANEL_FILL_BLOCK_CLASS`. Ancla abierta: `TYPEAHEAD_LISTBOX_ANCHOR_OPEN_CLASS` (`z-[60]`). Más ancho que el input: `TYPEAHEAD_LISTBOX_PANEL_WIDER_THAN_INPUT_CLASS`.
- **Lista:** `ul` con `TYPEAHEAD_LISTBOX_UL_CLASS`. Cebra y hover en `.typeahead-listbox-filas`. Cuerpo con columnas: `TYPEAHEAD_LISTBOX_BODY_SCROLL_CLASS`.
- **Encabezado de columnas:** `TYPEAHEAD_LISTBOX_HEADER_CLASS` + grid del módulo. Celdas `TYPEAHEAD_LISTBOX_CELL_CLASS`. En productos, grilla `FILA_BUSQUEDA_PRODUCTOS_GRID`: **COD.** | **DESCRIPCIÓN** | **PX. LISTA** | **PX C/ DESC.** | **STOCK** | **RENTABILIDAD**. **STOCK**: cantidad de la sucursal activa (`fmtCantidad`); el número abre `FacturaProductoStockModal`. En clientes: grid `CLIENTE` / `PINTOR` / `SALDO`.
- **Fila:** `li role="option"` → **`div role="button" tabIndex={-1}`** con `TYPEAHEAD_LISTBOX_OPTION_ROW_CLASS` + activo `TYPEAHEAD_LISTBOX_OPTION_ACTIVE_CLASS`. En **clientes** sumar `TYPEAHEAD_LISTBOX_OPTION_ROW_CLIENTES_CLASS`. En DESCRIPCIÓN, si hay una opción de mejor prioridad, un ícono `Info` (`.busqueda-prioridad-info`) marca la fila. El clic abre `FacturaPrioridadOfertaModal` (`AppModal` `xl` `max-w-[72rem]`). Título **PROD. CON ALTERNATIVAS**. Columnas **PRIORIDAD** | **RENTABILIDAD** | **DESCRIPCIÓN** | **PX LISTA** | **PX COMP.** | **STOCK** | **ACC.** (`Plus`). La fila del ítem buscado dice **OPCION ACTUAL** y lleva `.fila-opcion-actual`. Si el buscado ya es la mejor prioridad, no hay ícono ni modal. **No** usar `<Button>` ni `<button>` para la fila completa.
- **Cierre:** click fuera del wrap; Escape; al elegir.
- **Búsqueda avanzada (Factura · Crear):** barra `h-10`: **Desc.** | buscador por descripción | lupa **Búsqueda avanzada** | **Px Sugeridos** (`ListChecks`; solo desde Crear). **Px Sugeridos** abre `FacturaPxSugeridosModal` (`AppModal` `xl` `h-[85vh]` `max-w-5xl`). Cada fila tiene un `Check`: carga el ítem `1503` (`COD_TIENDA_LINEA_PX_SUGERIDO`). La lupa abre `FacturaBusquedaAvanzadaModal` (`AppModal` `size="xl"` `h-[85vh]`). Fila 1: RUBRO, SUBRUBRO, MARCA. Fila 2: DESCRIPCIÓN. Clic en la fila agrega el ítem, cierra el modal y enfoca `CANT.`. El número de **STOCK** cierra este modal y abre el de sucursales (no se apilan).
- **Stacking:** si el listbox queda bajo otra zona, subir el **card de cabecera** al abrir (`TYPEAHEAD_LISTBOX_ANCHOR_OPEN_CLASS`).

Constantes: `@/lib/ui-classes` (`TYPEAHEAD_LISTBOX_*`).

---

## 2. Catálogo

### 2.1 Clases globales (`globals.css`)

| Clase | Uso |
|-------|-----|
| `.area-page-shell` | Cascarón de página |
| `.contenedor-pagina-con-filtros` | Gap header / filtros / tabla |
| `.section-header` + `__titulo` `__subtitulo-*` | Encabezado. Fondo `--sidebar`; texto `--sidebar-foreground`. `z-index: 50` |
| `.header-acciones-menu` `.header-acciones-trigger` `.header-acciones-panel` `.header-acciones-list` `.header-acciones-item` | Menú **ACCIONES**. Panel abierto `z-[90]` |
| `.filtros-contenedor-tienda` `.filtros-doble-bloque-compacto` `.input-filtro-unificado` `.select-content-filtro` `.select-search-input` `.fila-filtros-4\|5\|6` `.filtro-individual-*` | Filtros. Altura `2.5rem` de `.input-filtro-unificado`. Color `--primary`. Máscara vacía en MAYÚSCULAS |
| `.contenedor-tabla-gestion` (+ `--pie-fijo`, `--pie-fijo-scroll`, `--pie-fijo-pie`, `no-scroll-x`, `.reglas-descuentos-tabla`) | Scrollport de tabla. `.reglas-descuentos-tabla`: alto fijo `min(46.4vh, 25.6rem)` |
| `.card-tabla-envoltorio` | Card alrededor de tabla |
| `.tabla-gestion-compacta` `.celda-datos` `.tabla-check-toggle` `.tabla-row-btn-filled-brand` `.tabla-bloque-secundario-*` `.tabla-thead-segunda-fila` `.tabla-mc-resumen-subtitulos` `.tabla-orden-columna` `.tabla-fila-seccion-subencabezado*` `.tabla-desc-promo-grupos` `.tabla-grupo-fin` | Tablas |
| `.typeahead-listbox-filas` `.typeahead-listbox-fila-activa` `.busqueda-prioridad-info` | Cebra del listbox typeahead |
| `.modal-app` / `.app-modal` `.modal-micro-label` `.modal-field-label` `.modal-seccion-formulario` | Modales |
| `.sidebar-nav-*` `.sidebar-modulos-recuadro` `.sidebar-modulos-trigger` `.sidebar-modulos-panel` `.sidebar-modulos-lista` `.sidebar-user-switcher-surface` | Sidebar |
| `.pie-pagina` `.finanzas-resumen-tarjeta` | Pie de página / totales. Fondo `--sidebar` |
| `.no-scrollbar` | Oculta barra; mantiene scroll |
| `.btn-primario-gestion` | CTA toolbar legacy; nuevas toolbars → `ToolbarActionButton` |
| `.consulta-historial-item` `.consulta-opcion-item` `.consulta-composer` | Consulta Técnica |
| `.desc-aplicados-corte` `.desc-aplicados-subtotal` `.fila-opcion-actual` `.fila-combinacion-elegida` `.fila-presentacion-subtabla*` `.fila-px-referencia*` | Lista Prod. Prov. y Comp. Para Compra |
| `.tablero-grafico-filtro` | Filtros y enlaces de los gráficos del tablero |
| `.est-vtas-cambiar-grafico` `.est-vtas-ordenar` | Vtas por Prod. y Vtas, Ptos y Cobros |
| `--gris` `--gris-inset` `--primary` `--input` `--sidebar` `--sidebar-user-switcher-bg` | Lienzo / inset / marca. `--input` = contorno de campos. `--sidebar` = slidenav, header y pies |

Variantes de tabla: `tabla-flujo-de-fondo`, `tabla-recepcion-pedido`, `tabla-px-competencia-listado`, `tabla-px-listas-*`, `tabla-fin-ana-margen-contribucion`, `tabla-mc-grupo-btn`, `tabla-vinculos-modal`, `tabla-tienda-listado`, `tabla-notificaciones`.

### 2.2 `@/lib/ui-classes`

Usar las constantes del archivo; no copiar las clases Tailwind sueltas.

- Éxito/aviso: `BADGE_SUCCESS_TINT_CLASS`, `TEXT_SUCCESS_CLASS`, `TEXT_WARNING_CLASS`, `ICON_WARNING_INTERACTIVE_CLASS`, `CALLOUT_WARNING_CLASS`.
- Finder: `CATALOGO_FINDER_*`.
- Tabla: `TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS`, `LIST_ROW_ICON_BTN_CLASS`, `SELECT_SIDE_ICON_BTN_CLASS`, `GESTIONAR_LIST_UL_CLASS` / `GESTIONAR_LIST_ROW_CLASS`, `CAT_RANGO_ICON_BTN_CLASS`, `TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS`, `TABLE_ROW_ACTION_ICON_CLASS`, `TABLA_CONTROL_ITEM_*`.
- Header: `HEADER_ACCIONES_*`. Balance: `BALANCE_MODAL_*`. Labels: `MODAL_MICRO_LABEL_CLASS`. Boolean: `MODAL_BOOLEAN_SWITCH_ROW_CLASS` / `MODAL_BOOLEAN_SWITCH_LABEL_CLASS`.
- Estadísticas: `EST_VTAS_*`. Typeahead: `TYPEAHEAD_LISTBOX_*` (**§1.8**). Stock typeahead: `TYPEAHEAD_STOCK_CANT_BTN_CLASS`.
- Cobro: `BOTON_FORMA_PAGO_CLASS` / `BOTON_FORMA_PAGO_ETIQUETA_CLASS`, `FACTURA_COBRO_*`, `COMPROBANTE_LINK_CLASS`.
- Chat: `CHAT_DOS_COLUMNAS_GRID_CLASS` / `CHAT_PANEL_CLASS` / `CHAT_PANEL_TITULO_CLASS`.
- Modal 85vh: `MODAL_H_85VH_CLASS`. Cascarón sobre `--gris`: `AREA_PAGE_SHELL_GRIS_CLASS`.
- El resto de constantes de layout, celdas, filtros y máscaras vive en el mismo archivo (`FLEX_*`, `CELDA_*`, `TEXT_*`, `INPUT_MASCARA_*`, etc.). Antes de inventar una clase, buscar ahí.

Celda VER comprobante de Balance: `CeldaVerComprobante` (`@/components/finanzas`). Remito Crear · stock: `FACTURA_LINEA_STOCK_BTN_ACTIVA_CLASS` / `FACTURA_LINEA_STOCK_BTN_OTRAS_CLASS` / `FACTURA_LINEA_STOCK_BTN_INSUFICIENTE_CLASS`.

### 2.3 Shared (`src/components/shared/`)

Nuevo shared: CVA + tokens + `"use client"` solo si hay estado/hooks. Documentar aquí.

| Componente | Rol |
|------------|-----|
| `ClassicFilteredTableLayout` | Template página. Props: `title`, `subtitle?`, `subtitleSecondary?`, `actions?`, `filters?`, `children`, `overlay?`, `tone`, `contentWidth`, `density` |
| `ClassicPageHeader` | Header. Núcleo `PageSectionHeader`. `actions` → `HeaderAccionesMenu` |
| `NotificacionesHeaderButton` / `NotificacionesModal` | **NOTIFICACIONES** del header (lo monta `PageSectionHeader`) |
| `StockTransferenciaModal` | Transferencia interna. `soloLectura` en historial **Ver**. Sin rechazo |
| `CrearTransferenciaModal` | Catálogo de Trans. Depósitos |
| `HeaderAccionesMenu` | Botón **ACCIONES** + lista hover/foco. No usarlo a mano si ya pasa por el header |
| `AppModal` | Modal estándar |
| `ModalTablaConFiltros` | Modal tabla + filtros |
| `FiltroBusquedaInput` | Búsqueda con debounce |
| `SelectorProductosCheckboxModal` | Selección múltiple. Lo usa `SelectorProductosReposicionModal` |
| `ModalFormRow` | Fila de modal: etiqueta a la derecha y control |
| `PieMostrandoPaginacionClient` | Pie «Mostrando n de m» + `PaginacionClient` |
| `TablaListaPreciosVacioFila` | Vacío de Lista Prod. Prov. y Px Sugeridos |
| `TablaCargandoFila` | Fila de tabla con spinner |
| `FiltroCatalogo` | Select de catálogo con **SIN …** |
| `GestionarListaBusquedaBar` / `GestionarListaFilaAcciones` / `InputNombreMayusculas` | Catálogos GESTIONAR |
| `ColgroupAnchosPct` | `colgroup` con anchos en porcentaje |
| `TableEmptyState` | Vacío (`tableCell` \| `panel` \| `compact`) |
| `PaginacionTabla` / `PaginacionClient` | Paginación URL vs callback |
| `ToolbarActionButton` | Toolbar ícono + label + `loading` |
| `MensajeProceso` | “X de Y” / sidebar |
| `ModalMicroLabel` / `ModalSiNoChoice` / `ModalFeedbackRegion` | Labels; TRUE/FALSE; feedback |
| `LineaLecturaModal` / `ModalSeccionLectura` | Solo lectura |
| `MontoArInput` / `PorcentajeCentInput` / `PorcentajeEnteroMaskInput` / `PxListaEnteroInput` | Máscaras AR. Cobros y pagos: `MontoArInput` `soloPesosEnteros` |
| `SelectSearchInput` | Buscador de desplegables. El filtro **oculta** ítems (`hidden` + `aria-hidden`); **no los desmonta** |
| `FiltroMultiSelect` / `FiltroMultiCheckboxLista` / `FiltroRangoFechasCalendarioModal` | Multi y rango de fechas |
| `TablaSubencabezadoSeccionRow` / `TablaControlItemHead` / `TablaControlItemCelda` | Subencabezado y checklist |
| `CeldaDifPct` | Celda de variación |
| `EnteroStepperInput` | Entero − / número / +. `variante` `tabla` \| `formulario` |
| `fmtCantidad` / `parseCantidadUnDecimal` | Cantidad/stock |
| `catalogo-finder/*` | Finder |
| `ProcesoPaso` | Card de paso secuencial. Asistente IA (`AsistenteIaProcesoPaso` es alias) |
| `SidebarAreaSwitcher` / `SidebarMainAppArea` | Dock de sesión |
| `SidebarModulosRecuadro` / `SidebarNavVacio` (`src/components/layout/`) | Recuadro de módulos / aviso vacío |
| `ReposicionProveedorPrioritarioModal` / `SobreStockReposicionAdvertenciaModal` | Confirmaciones al generar pedido |
| `RouteErrorCard` / `RouteErrorSimple` | Error boundary de ruta |
| `LinkPublicoInvalido` | Links públicos de Cuenta Corriente y Conductor |
| `CodColorTintometricoInput` / `NumeroComprobanteBloquesInput` | Código tintométrico y N° de comprobante |

Filtros: `@/components/FilterBar` (`FilaFiltrosDesplegables`, `LimpiarFiltrosButton`, `FILTER_*`).

---

## 3. Módulos (solo reglas únicas)

Patrón por defecto = **§1**. Acá solo lo que un agente rompería si copia el patrón ciego. Persistencia y reglas de negocio → `docs/BACKEND_GUIDELINES.md`.

### Pedidos

- **Pedir Mercadería** (`PedirMercaderiaPageClient` + `TablaPedirMercaderia` + `CantPedirMercaderiaModal`). **Sin** Select SUCURSAL: sucursal = usuario de pestaña. Hace falta un segundo filtro (PROVEEDOR, PEDIDO o búsqueda ≥ 3). PROVEEDOR: `pedido_urgente = true`. Sin usuario: «Seleccioná un usuario en el slidenav.» Select **PEDIDO**: **TODOS LOS PEDIDOS** · **TINTOMÉTRICO** · **URGENTE** · **REPOSICIÓN** · **REPOSICIÓN CONF.** Secciones **Productos Registrados en Tienda** / **Productos Sin Registrar en Tienda**. Encabezado de dos filas: **PROVEEDOR** | **DESCRIPCIÓN** | **REPOSICIÓN** | **CANT. A PEDIR** | **ACCIONES** (`PackagePlus` · `Trash2`; **sin doble clic**). **Borrar:** solo urgente → pone en 0; tintométrico → borra la fila; registrado con regla → `BorrarReposicionPedirModal` con **NO PEDIR EN ESTE PEDIDO** o **BORRAR CONFIGURACIÓN DE REPOSICIÓN** (oculto si `tienePisoCorp`). Con reposición omitida, la celda muestra **NO PEDIR**. Modal **Cant. a Pedir** (`max-w-[56rem]`, dos `modal-seccion-formulario`): **URGENTE** y **REPOSICIÓN**. Inputs numéricos: `EnteroStepperInput variante="formulario"`. Si hay regla corporativa, `ReposicionConfigCampos aplicarPisoCorp` es mínimo duro. Resumen **CORPORATIVA** en una línea de solo lectura. Header: **Agregar Tintométrico** + `GenerarPedidoToolbarButton`. Sección **Tintométricos** va primera si no hay filtro PEDIDO o PEDIDO = TINTOMÉTRICO. `PosicionIvaComparacionAutoRefresh` sigue montado en esta página. Reglas de cantidad, piso y sobrestock: BACKEND **§3.7**.
- **Tintométrico:** alta en `AgregarTintometricoModal`. **COD. COLOR (MARCA)** | **COD. COLOR** (`CodColorTintometricoInput`). Descripción = `descripcionConCodColor(base, cod)` → `BASE (COD)`. Sin recuadro **FORMATO DEL CÓDIGO**.
- **Reposición (campos del modal):** `ConfigurarReposicionModal` + `ReposicionConfigForm.tsx`. FORMA PEDIR: **UN. MÁXIMAS** / **BULTO**. Modal `max-w-[56rem]`. Campos en `grid-cols-5`; columnas que no aplican van `invisible`. **UN. TOTALES** = `BULTOS × UN. POR BULTO`. Botón `+` abre productos adicionales.
- **Generar Pedido** (`GenerarPedidoToolbarButton`): `AppModal` `lg`. Sin Select SUCURSAL. Dos filas de cuadrados: **PROVEEDORES** y **TIPO DE PEDIDO**. Confirmaciones: `ReposicionProveedorPrioritarioModal` luego `SobreStockReposicionAdvertenciaModal`.
- **Recep. Pendientes** (`/ventas/compras/compras-emitidas`; CFTL Compras / Recepciones Pendientes). Listado default **EMITIDO**. Header **Nueva Recepción**. Modal de recepción: `PedidoHistoriaDetalleModal` (`xl` `max-w-[66rem] h-[95vh]`). Checklist local hasta **Confirmar Recepción**. **Agregar Producto** puede sumar **ITEM VARIO**. N° COMPROBANTE = `NumeroComprobanteBloquesInput` (`0000-00000000`). IVA CREDITO según `proveedores.iva`.
- **Recep. Confirmadas** (`/ventas/compras/compras-recepcionadas`; CFTL Compras / Recepciones Confirmadas). Tabla FECHA · PROVEEDOR · SUCURSAL · N° COMPROBANTE · FISCAL · TOTAL · SALDO · ACCIONES (**Editar Recepción** · **Ver Compra** · NC `Undo2`). Nota de crédito se hace desde esta pantalla, no desde Recep. Pendientes.

### Tienda / precios

- **Lista Productos** (`/administrador/productos/lista-productos`). Filtros **RUBRO | SUB-RUBRO | MARCA | LÍNEA | COLOR | PRESENTACIÓN | VINCULADO** (`columnas={7}`; cada catálogo abre con **SIN …**). Tabla COD. · DESCRIPCIÓN · RUBRO · SUB-RUBRO · MARCA · LÍNEA · COLOR · PRESENTACIÓN · **ACC.** (`Eye`; editor además `Pencil` y `Trash2`). **Ver** / **Editar** / **Nuevo Item**: secciones DATOS · Tipo & Costo · Px Venta. Familia se asigna al guardar (rubro + sub-rubro + marca + línea). **Gestionar Familias:** lápiz abre **FICHA TECNICA** (URL). No hay alta, borrado ni **Gestionar Items**. **Edicion Masiva:** un campo en **SIN CAMBIO** no se escribe. Persistencia y costo: BACKEND **§3.3**.
- **Producto compuesto:** `ModalSiNoChoice` **PROD. COMPUESTO** al lado de PROD. PROPIO. Tabla `TablaComponentesCompuesto`. CANT. hasta 4 decimales.
- **Px Listas** (`/administrador/productos/px-listas`). Header **Exportar Excel**. Filtros **MARCA | RUBRO | SUB-RUBRO | CATEGORÍA M.C | PX VINCULADO**. **Sin filtro no lista productos**. Editar PX o **% MARCACION** no escribe la BD hasta **Guardar Cambios (n)**. Pendiente pinta `.fila-px-listas-pendiente`. Con pendientes, `beforeunload` pide confirmación. BACKEND **§3.5**.
- **Px Competencia** (`/administrador/productos/px-competencia`). Solo `comparar_competencia = true`. **Relevar URL** se habilita al completar el input. **Agregar Proveedor:** `Select` con buscador. Descarga de URL de tercero: BACKEND_API **§6**.
- **Px Sugeridos:** `/ventas/ventas/px-sugeridos` redirige al hub. Se consulta solo con el botón de Nuevo Comprobante.
- **Comp. Para Vta.** (`/administrador/productos/analisis-cat`): CFTL `wide150`, sin FilterBar. Arriba **COMPARACIONES**, abajo **FAMILIAS**. BACKEND **§3.6**.
- **Comp. Para Compra** (`/administrador/proveedores/analisis-cat-compra`): mismas comparaciones, `modo="compra"`. **EDITAR COMBINACIÓN** suma **PRESENTACIÓN**. El **+** de **ITEMS** abre **NUEVO ÍTEM**. **PX COMPETENCIA** usa `ModalTablaConFiltros` `max-w-[126rem]`.

### Proveedores

- **Proveedores** (`/administrador/proveedores/proveedores`). Columnas **PROVEEDOR** | **PREFIJO** | **CANT. PRODUCTOS** | **CANT. VINCULADOS** | **ACCIONES**. El nombre **no** es clicable. Modal: **NOMBRE**, **PREFIJO**, **IVA**, **PROVEEDOR DE MERCADERÍA**. Con SI: **ES FÁBRICA**, **PEDIDO URGENTE**, plazos, coeficiente tintométrico y WhatsApp. Sin campo ID DUX. BACKEND **§3.1**.
- **Lista Prod. Prov.** (`/administrador/proveedores/lista-prod-prov`). **US$=** va último en ACCIONES. **Nuevo Producto:** **PX. LISTA** solo enteros. **Imp. Lista** = `Download`. **Imp. Lista PDF:** único campo **LOS DATOS COMIENZAN EN LA PÁGINA**. **Descuentos Aplicados:** `.desc-aplicados-corte` y `.desc-aplicados-subtotal`. Match y persistencia: BACKEND **§3.2**.
- **Reglas Descuentos** (`/administrador/proveedores/lista-prod-prov/reglas-descuentos`). Grilla etiqueta 40 % / campo 60 %. **VALOR** `h-9`. Tabla `.reglas-descuentos-tabla`.

### Stock / ayuda vendedor

- **Control Stock:** ACCIONES = **Confirmar Ajuste** + **Imprimir**. Solo la sucursal del usuario. Filtros `columnas={6}`: RUBRO / SUB-RUBRO / MARCA / LÍNEA / COLOR / STOCK. Columnas DESCRIPCIÓN | STOCK | VARIACIÓN. Ledger: BACKEND **§3.4**.
- **Movimientos:** solo la sucursal del usuario. Columnas FECHA | CATEGORÍA | USUARIO | CLIENTE/PROVEEDOR | ITEM | CANT. | ACCIONES. Listado vía `GET /api/stock/movimientos`. **Ver:** comprobante de venta → `FacturaComprobanteDetalleModal`; si no → `StockComprobanteDetalleModal`.
- **Trans. Depósitos:** la página es el **historial**. Header **Nueva Transferencia** abre `CrearTransferenciaModal`. Origen ≠ destino y **una punta = sucursal del usuario**. Borrador `localStorage` `transf-depositos-borrador-v1:{origen}:{destino}`. BACKEND **§3.4**.
- **Px Tintométrico / Calc. Litros:** CFTL `contentWidth="full"` sin FilterBar. Coeficientes / rendimientos solo `editor`. Calc. Litros vive en **HERRAMIENTAS**.
- **Envios · Programados:** header **Nuevo Envío** · **COMPARTIR MÓDULO CONDUCTOR**. Filtro **ENTREGADO** default **NO**. Tabla SUCURSAL | CLIENTE | PINTOR | FECHA | HORARIO | ENTREGADO | ACCIONES. Filas entregadas atenuadas. Al abrir se purgan envíos de 7 días o más. Wizard: default **09:00–19:00**. Desde factura, **Siguiente** salta **1 → 4 → 5**. BACKEND **§3.14**.
- **Envios · Conductor:** lienzo `w-[24rem]`. Pendiente atrasado arriba, `border-destructive`, línea **ATRASADO**. Destinatario sin nombre: `SIN NOMBRE (CEL)`. Con pintor: `NOMBRE_CLIENTE - Cliente de NOMBRE_PINTOR`.
- **Cliente Cons. Final:** `CrearEditarClienteModal` en 5 secciones. **CUIT** con `RefreshCw` dentro del input consulta `GET /api/arca/constancia`. Contrato ARCA: BACKEND_API **§2**. Persistencia de cliente: BACKEND **§3.14** / **§3.15**.

### Finanzas

- **Balance mensual:** CSS Grid (concepto + Global + sucursales). Filas `h-10`. Hex de informe (**Guía para IA** punto 14). `contentWidth="full"`. Drill-down: `BalanceMensualDetalleModalCascaron`. Cálculo de ventas, costos variables e IIBB/IVA: BACKEND **§3.8**.
- **Gastos:** fila 1 SUCURSAL | TIPO | ESTADO | AÑO | MES; fila 2 búsqueda. `TablaGastos` usa `<table>` nativo. Header **Nuevo Gasto Fijo**, **Nuevo Gasto Eventual**, **Gestionar Gastos**. **MONTO** y **PAGADO:** `MontoArInput` `soloPesosEnteros`.
- **Cx Merc. Vend.:** 3 vistas por `?vista=` (**Vtas Por Suc** / **Vtas Por Rubro** / **Vtas Por Detalle**). `contentWidth="full"`. VER = `CeldaVerComprobante`.
- **Cx Fin Cobros:** una sola vista detalle. Pie fijo. VER abre detalle de pagos, no el comprobante.
- **Componentes compartidos Cx:** `TablaResumenCxMercVend` y `FiltrosFinBalCx`.
- **Balance IVA:** vista por defecto **Saldo Mensuales**. ACCIONES: Ver Detalle / Relación Objetivo / Ajustar Saldo / Pago IVA. Encabezado y pie fijos. Fila AJUSTE: `Trash2` para editor.
- **Balance IIBB:** mismo patrón, **solo débito**.
- **Cajas** (`/finanzas/tesoreria/cajas`; sidenav **Cajas**): 4 filtros TIPO CAJA / ENTIDAD / SUCURSAL / TITULAR. TIPO CAJA en pantalla: `EFECTIVO` → **CAJA LOCAL**; `TARJETAS_A_COBRAR` → **TERMINAL DE PAGO**. Sección **CHEQUES:** RECIBE / DEPOSITA / EMITE. **ECHEQS EMITIDOS** y **MONTO A ACREDITAR** siempre en la fila.
- **Movimientos tesorería:** grilla FECHA | SUCURSAL | TIPO | CATEGORÍA | USUARIO | MONTO | ACCIONES (Ver/Borrar). **Ver** abre `DetalleMovimientoTesoreriaCuerpo`.
- **Flujo De Fondo:** columnas FECHA | VENCIMIENTOS | INGRESOS | SALDO | ACCIONES. Modal del día en dos columnas. No usar `/finanzas/flujo-de-fondo`.
- **Venc. Gastos:** doble clic → detalle de flujo filtrado por proveedor.
- **Comp. Compras:** filtros + rango fechas. Header **Pago Cuenta Corriente** (exige PROVEEDOR) y **Gestionar Venc.** Pie: TOTAL | VENC. A 15/30/60/90/120.
- **Ptos. Vtas.** (`/administrador/cobros-desc/ptos-vtas`). Header **Reglas Ptos. Vtas.** Editor: **Gestionar Titulares**, **Nuevo Punto De Venta**.
- **Cobros & Cx Financiero:** filtros FORMA PAGO · ENTIDAD · CUOTAS · MÉTODO en una fila. Matriz forma × entidad × cuota. ACCIONES: Cálculo Cx. Total / Gestionar Formas / Entidades / Cuotas / Métodos. BACKEND **§3.8**.
- **Cobros & Cajas:** header **Nuevo Cobro**. Campos FORMA · ENTIDAD · SUCURSAL · CAJA · ALIAS · ES CHEQUE · IVA CRED. · SEGUIMIENTO FISCAL · TITULAR. Cada fila = un `cobros_vinc_cajas`.
- **Gestionar Gastos:** finder de 5 columnas en el modal de Gastos. **SIN SUCURSAL** (`none`). CORPORATIVO no se elige.
- **Margen Contribución:** `contentWidth="full"`. Grilla fija; gráfico desde el pie **VER GRÁFICO**. Filtros FORMA PAGO · ENTIDAD · CUOTAS. **% VTA. (CON IVA)** + **% VTA. (SIN IVA)** suman 100. **Actualizar** reescribe `fin_ana_mc_marcacion`. BACKEND **§3.8**.
- **Usuarios:** tabla NOMBRE / SUCURSAL / MÓDULOS / TABLERO CONTROL / TITULAR FINANCIERO. **TABLERO DE CONTROL:** GERENTE o VENDEDOR. SUPER dentro de MÓDULOS PERMITIDOS.
- **Sucursales:** NOMBRE | DIRECCIÓN | MAPS | TELÉFONO | HORARIO | ACCIONES. Sin alta. Horario LUN A VIE / SÁBADO / DOMINGO.

### Estadísticas

- **Vtas por Prod.** (`/administrador/estadisticas/ventas`): dos FilterBar + tres columnas `.est-vtas-*`. TIPO UNIDADES / UN. MEDIDA; PESOS $, INGRESOS TOTAL y M.C NETO muestran «En construcción». Gráfico 1 abre en RUBRO. Columna 3: gráfico de tiempo o Top 10. BACKEND **§3.9**.
- **Vtas & Proyecciones:** misma grilla, `modo="proyecciones"`. TIPO: UNIDADES, LITROS, INGRESOS, M.C. EN % y M.C. EN $. Histórico `fill-primary`; proyectado = contorno punteado. **Gestionar Días Feriados**. Corte de datos válidos y ritmo hábil: BACKEND **§3.9**.
- **Vtas, Ptos y Cobros:** dos FilterBar. Fila 1 VTAS. EN $ / VTAS. CANT. COMPR. | SUCURSAL | AÑO | MES. Fila 2 FORMA PAGO · CUOTA · CAT. MONTO · IVA · FORM. PAGO HAB. Tres gráficos. **Gestionar Categorias Montos**. Formato de millones: `fmtIngresosEstadistica`.
- **Pedidos A Fábrica:** dos FilterBar. Secciones STOCK y COMPRA. Header `GenerarPedidoToolbarButton` `modulo="a-fabrica"`. BACKEND **§3.7**.

### Administrador · COMPRAS CORP.

- **Pedido Reposición:** función vacía. CFTL COMPRAS CORP. / Pedido Reposición.
- **Conf. Reposición:** filtros MARCA / RUBRO / CONFIGURADO + búsqueda. Tabla DESCRIPCIÓN | FORMA | PTO. | CANT. | ACCIONES. **Editar** abre `ConfigurarReposicionModal` `modo="corp"`. BACKEND **§3.7**.

### Administrador · Cobros % Desc.

- **Descuentos:** header **Nuevo Descuento**. Filtros DURACIÓN · TIPO · ALCANCE · MUESTRA PRESP. + búsqueda. Tabla PRIORIDAD (gana el número menor) | NOMBRE | DURACIÓN | TIPO | ALCANCE | DESC. | VÍNCULOS | ACCIONES. **Ver** = `VerDescPromoModal` (único Ver; también lo abre Factura · DESCUENTO). `/administrador/cobros-desc/formas-pago-presupuesto` redirige a Descuentos. El PDF de presupuesto lee las líneas de formas de pago de esta pantalla. BACKEND **§3.8**.
- **Seguimiento Fiscal:** matriz 2×2 (`grid grid-cols-1 gap-4 lg:grid-cols-2 lg:grid-rows-2`). Cuadrantes: BALANCE COBROS / FACTURAS · BALANCE IVA · FACTURA FISCAL OBLIGATORIA · PTOS VTAS SEGÚN TIPO FAC. & SUC. Filtro único **FECHA**. BACKEND **§3.8**.
- **Factura · DESCUENTO** (`FacturaDescuentoModal`): toggle **DESC. POR FORMA PAGO** / **PERSONALIZADO**. En forma de pago, el clic en forma o cuota aplica y cierra. Pie **Cancelar**; PERSONALIZADO también **Aplicar**. Alto `h-[calc(100dvh-2rem)]`. Tabla compacta ACCIONES (`Eye`) | NOMBRE | DESC. | FORMA PAGO | ALCANCE. PERSONALIZADO: DESC. % y DESC. TOTAL (`soloPesosEnteros`).

### Marketing

SSOT `MARKETING_ROUTES`. Calendario: grilla mes + Cuadro De Mando; ícono `MktRedSocialIcon`. Ideas: Finder 2 columnas. Objetivos: 3 ejes × semanal/mensual. Base Multimedia / Colores Marca: tablas CFTL. BACKEND **§3.10**.

### Ventas · Consulta Técnica

`/ventas/ventas/consulta-tecnica`. CFTL Ventas / Consulta Técnica, `contentWidth="full"`. Sidenav **VENTAS**. Sin filtros. Dos columnas (`CHAT_DOS_COLUMNAS_GRID_CLASS`). Izquierda **CONSULTAS**: `Plus` **Nueva Consulta** + historial `.consulta-historial-item`. Derecha: hilo + `.consulta-composer` (**Adjuntar** / **Enviar**). **Nueva Consulta:** paso 1 **VAS A EMPEZAR CONSULTANDO SOBRE**; paso 2 busca ítem (mín. 3 letras). Vacío = `ELEGÍ NUEVA CONSULTA.` Pantalla y gates: BACKEND **§3.17**. Cliente de texto y descarga de ficha: BACKEND_API **§4** y **§6**.

### Ventas · Tablero

Hub `/ventas` (`TableroVentas`). Vista `usuarios.vista_tablero`: **GERENTE** ve los dos bloques; **VENDEDOR** solo **VENTAS SUCURSAL**. Tarjetas **DÍA** | **MES**. Saldos vencidos a la derecha de la sucursal. **ENVIOS PENDIENTES** y **PEDIDOS PENDIENTES** con enlace `.tablero-grafico-filtro`. Gráficos globales: participación y 12 meses (`GraficoMesesTablero`; DIA / SEM / MES). Datos: BACKEND **§3.15**.

### Facturación

SSOT `FACTURACION_ROUTES`. Sidenav **VENTAS**: Facturas / Presupuestos / Clientes. **Cuenta Corriente** se entra desde `Wallet` de Clientes. Persistencia, emisión, cobros y stock: BACKEND **§3.15**. Contrato ARCA: BACKEND_API **§2**.

- **Clientes:** filtros SALDO · TIPO + búsqueda (`numericAsContains`). Tabla CLIENTE | CUIT | COND. IVA | CEL | PINTOR | SALDO | ACCIONES. ACCIONES siempre 5 botones: Paintbrush | chevron | Wallet | Editar | Borrar; los que no aplican quedan `disabled`.
- **Cuenta Corriente:** dos vistas (comprobantes / productos). Visor `/cc/{token}` sin slidenav. Pago CC solo interno. Compartir copia `/cc/{token}`.
- **Crear** (`hrefFacturaCrear`, no sidenav): header **Generar Comprobante**. Al confirmar venta o presupuesto vuelve al tablero `/ventas`. La NC vuelve a Facturas. Cabecera editor en 2 filas fijas. CLIENTE typeahead; **CONSUMIDOR FINAL**; vacío no emite. Generar abre el modal **sin persistir**. Venta: paso COBRO (`SelectorPasosFormaPagoCobro`) y GENERAR COMPROBANTE. No hay forma de pago NOTA DE CRÉDITO al emitir. Tintométrico del remito: `FacturaTintometricoModal`. Tras emitir, si falta stock, `FacturaMovimientosVentaModal`.
- **Facturas / Presupuestos:** header **Nuevo Comprobante** / **Nuevo Presupuesto**. Filtros PERIODO · SUCURSAL · TIPO · SALDO · FISCAL. Facturas: typeahead de cliente + PROYECTO; búsqueda por N°. FECHA y TOTAL ordenan (`.tabla-orden-columna`). ACCIONES: Ver · PDF · Duplicar · Cobro · Envío · Borrar · NC · Convertir en fiscal. Pie de Facturas: CANT. COMPROBANTES · TOTAL VENDIDO · PENDIENTE DE COBRO.
- **PDF:** jsPDF `generarPdfFacturaComprobante`. Presupuesto **CLÁSICO** u **OPCIONES** (máx. 5 ítems). Interruptor **MOSTRAR FORMAS DE PAGO**. Recuadro Instagram / WhatsApp al pie.
- **Cobro en pasos:** `SelectorPasosFormaPagoCobro`. Forma → alias / entidad / cuota / método. **FECHA ACREDITACIÓN** si la forma la pide.

### Asistente IA

UI en `src/components/asistente-ia/`. Pasos: `ProcesoPaso`. Contratos, prompts y scraper: `docs/AGENTEIA_GUIDELINES.md`. BACKEND **§3.11**.

### WhatsApp · Prueba

`/administrador/whatsapp/prueba`. CFTL Administrador / Prueba, `contentWidth="full"`. Solo editor. Dos columnas. Izquierda **CHATS**: TELÉFONO + **Abrir**. Derecha: hilo + **MENSAJE** + **Enviar Prueba**. Si el último mensaje es recibido, **Respuesta de Sugerencia** entra en MENSAJE y un `CALLOUT_WARNING_CLASS` pide revisarlo. No se envía solo. Recarga cada 15 s. Vacío = `NO HAY CHATS.` / `ELEGÍ UN CHAT.` / `NO HAY MENSAJES.` Pantalla y gates: BACKEND **§3.16**. Contrato Meta y `OPENIA_`: BACKEND_API **§3** y **§4**.

---

## 4. Checklist de PR

- [ ] Tokens + `cn()`; sin paletas genéricas; banners con `CALLOUT_WARNING_CLASS`.
- [ ] `.area-page-shell`; sin `px-*` duplicado; sin breakpoints `sm:`/`md:`/`lg:`.
- [ ] Página con tabla: CFTL + `FilterBar` `filtros-contenedor-tienda bg-card` + `Table` compacta + sticky thead + vacío `TableEmptyState`.
- [ ] Búsqueda: `useFiltrosConBusqueda` + `FiltroBusquedaInput`. Selects shadcn con buscador. Fila desplegables: 5 cols (6 solo si hay 6). Sin búsqueda: tacho en la **misma** fila.
- [ ] Contorno de campos: `Input` / `Select` / `textarea` / combobox / `ModalSiNoChoice` = `1px` `--primary` (`border-input`).
- [ ] Header: un botón **ACCIONES** (`HeaderAccionesMenu`).
- [ ] Íconos de fila: `TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS`. Toolbar ícono+label: `ToolbarActionButton`.
- [ ] MAYÚSCULAS / Title Case / abreviaturas con punto según **Guía para IA** punto 11. Alta: `Plus` + **Nuevo** / **Nueva** + sustantivo.
- [ ] Labels de modal en `text-foreground`. Boolean: `ModalSiNoChoice`. Elegir una o más: `Select` / `FiltroMultiSelect`. Excepción: cuadrados `Button` en cobro, descuento y Generar Pedido.
- [ ] lucide-react + sonner + Geist. Sin `any`. Zod en el borde si hay input.
- [ ] Clase global o shared nuevo → **§2**. Comportamiento único de pantalla → **§3**.

---

## 5. Anti-patrones

- Paletas genéricas, breakpoints responsive, `<select>` nativo, `<select multiple>`, lista siempre visible de checkboxes, `window.location.href`, template literals en `className`, cascarón `h-screen flex…`, sombra mágica en Card de tabla.
- Recuadro gris (`border-border` / `--gris-inset`) en `Input`, `SelectTrigger`, `textarea`, combobox o `ModalSiNoChoice`. El contorno de campo es `--primary`.
- `<button>` suelto en páginas/modales (usar `Button`). Excepciones: celdas de calendario, checkbox de tabla, `TooltipTrigger`, barras de gráfico, dock/sidebar, trigger de multi-select.
- `Button` que abre un selector disfrazado de campo: si es una acción, va como botón principal. En Nuevo Item: **VINCULAR PROD. PROVEEDOR** y **Agregar Componente**.
- Botones o consultas de sync con DUX. No reintroducir `DuxSyncStyleButton`, `CeldaCxProdTienda`, `GET /api/indicador-slidenav` ni el dock **Pendientes**.
- Inventar layout “dashboard” o segunda variante de tabla.
- Fila de botones sueltos en el header de página.
- Etiqueta **Crear** o **Agregar** para dar de alta un elemento.
- Recrear páginas en URLs redirigidas (`/proveedores`, `/finanzas/flujo-de-fondo`, `/ventas/ventas/px-sugeridos`, `/administrador/cobros-desc/formas-pago-presupuesto`, …).
- Copiar el hex de Balance mensual a otras pantallas.
- Lógica de negocio, auth o persistencia en el cliente.
- Array u objeto (prop con default `= []`, `.map(...)` inline) en las dependencias de un `useEffect` que hace `setState`. Derivar una clave primitiva y no reasignar `[]` si ya está vacío.
- Forma de pago **NOTA DE CRÉDITO** al emitir o al cobrar una venta. La NC se imputa desde el modal de cobros de la NC.
- Pie **Aceptar** o alto `85vh` en `FacturaDescuentoModal`. El pie es **Cancelar**; PERSONALIZADO también **Aplicar**. El alto es `h-[calc(100dvh-2rem)]`.

**Para IA:** leer solo la sección relevante + checklist **§4**.
