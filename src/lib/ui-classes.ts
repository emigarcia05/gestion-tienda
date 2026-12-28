/**
 * Clases Tailwind reutilizables basadas en tokens del tema (shadcn / globals.css).
 * Evita repetir `emerald-*`, `amber-*`, `blue-*` en componentes.
 */

/** Badge o chip de estado positivo (mapeo OK, importación completada). */
export const BADGE_SUCCESS_TINT_CLASS =
  "bg-primary/10 text-primary border-primary/20";

/** Fila clickeable en columnas `catalogo-finder` (Categoría, Referencia competencia, etc.). */
export const CATALOGO_FINDER_ROW_INTERACTIVE_CLASS =
  "cursor-pointer transition-colors hover:bg-accent/50";

/** Fila seleccionada (una sola activa): azul claro de marca, igual que `CatalogoFinderRow`. */
export const CATALOGO_FINDER_ROW_SELECTED_CLASS =
  "bg-primary/10 hover:bg-primary/15";

/** Header de `CatalogoFinderColumn` con subtítulo (altura según contenido). */
export const CATALOGO_FINDER_COLUMN_HEADER_CLASS =
  "grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-border bg-primary px-3 py-2";

/** Header compacto de `CatalogoFinderColumn` (solo título): altura fija igual en todas las columnas. */
export const CATALOGO_FINDER_COLUMN_HEADER_COMPACT_CLASS =
  "grid h-8 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-border bg-primary px-3";

/** Título del header Finder: misma línea visual que `TableHead`. */
export const CATALOGO_FINDER_COLUMN_HEADER_TITLE_CLASS =
  "truncate text-center text-xs font-bold uppercase leading-none tracking-[0.08em] text-primary-foreground";

/** Subtítulo opcional del header Finder sobre fondo primary. */
export const CATALOGO_FINDER_COLUMN_HEADER_SUBTITLE_CLASS =
  "truncate text-center text-[11px] text-primary-foreground/75";

/**
 * Header Finder como título de paso (mismo grid: título centro, `+` a un lado).
 * Sin barra `bg-primary` (no se lee como botón).
 */
export const CATALOGO_FINDER_COLUMN_HEADER_TITULO_CLASS =
  "grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-1 py-1";

export const CATALOGO_FINDER_COLUMN_HEADER_TITULO_TITLE_CLASS =
  "truncate text-center text-sm font-semibold uppercase tracking-wide text-foreground";

export const CATALOGO_FINDER_COLUMN_HEADER_TITULO_SUBTITLE_CLASS =
  "truncate text-center text-[11px] text-muted-foreground";

/** Texto de mensaje de éxito con ícono (lista, modal). */
export const TEXT_SUCCESS_CLASS = "text-primary";

/** Advertencias no destructivas (lista de advertencias en importación). */
export const TEXT_WARNING_CLASS = "text-accent2";

/** Botón/ícono de alerta suave (p. ej. diferencia de cantidades en historial de pedidos). */
export const ICON_WARNING_INTERACTIVE_CLASS =
  "inline-flex items-center justify-center rounded-sm text-accent2 outline-offset-2 hover:text-accent2/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring";

/**
 * Callout/banner de advertencia no destructiva (p. ej. avisos de configuración faltante en Balance mensual).
 * Reusa la familia `accent2` (amarillo de marca) sin acoplarse a paletas genéricas como `amber-*`.
 */
export const CALLOUT_WARNING_CLASS =
  "rounded-md border border-accent2/40 bg-accent2/10 px-3 py-2 text-xs text-foreground";

/**
 * Botón de **solo ícono** (o texto mínimo tipo +/−) en **celdas de tabla de gestión**.
 * **Obligatorio:** `variant="ghost"` + `size="icon"` + esta clase (anula el hover ghost).
 * Ver **FRONTEND_GUIDELINES** §1 — prohibición de `variant="outline"` + `size="icon-xs"` con aspecto documento.
 */
/** Botón #0072BB en fila de tabla: cuadrado (ancho = alto), encaja al alto útil del contenedor + `p-*` del wrapper. */
export const TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS =
  "tabla-row-btn-filled-brand aspect-square !h-full max-h-full !w-auto max-w-full min-h-0 min-w-0 self-center shrink-0 rounded-md border-0 bg-[#0072BB] text-white shadow-none hover:bg-[#0072BB]/90 hover:text-white focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:pointer-events-none disabled:opacity-50";

/** Lápiz / tacho de fila en listas GESTIONAR (`h-9`). */
export const LIST_ROW_ICON_BTN_CLASS = `${TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} h-9 w-9 min-h-9 max-h-9`;

/** Botón de fila `h-8`: subfila GESTIONAR y quitar / desvincular en tablas de producto. */
export const SUB_ROW_ICON_BTN_CLASS = `${TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} h-8 w-8 min-h-8 max-h-8`;

/** Botón al lado de un `.input-filtro-unificado` (alto 2.5rem): mismo alto que el select. */
export const SELECT_SIDE_ICON_BTN_CLASS = `${TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} h-10 w-10 min-h-10 max-h-10`;

/** Lista GESTIONAR: `ul` con scroll. */
export const GESTIONAR_LIST_UL_CLASS =
  "flex max-h-[50vh] flex-col gap-2 overflow-y-auto pr-1";

/** Fila de lista GESTIONAR (`border-border bg-card`). */
export const GESTIONAR_LIST_ROW_CLASS =
  "flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2";

/** Remito Crear · stock: la cantidad entra en la sucursal activa. */
export const FACTURA_LINEA_STOCK_BTN_ACTIVA_CLASS = TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS;

/** Remito Crear · stock: la cantidad entra sumando otras sucursales (`accent2`). */
export const FACTURA_LINEA_STOCK_BTN_OTRAS_CLASS =
  `${TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} !bg-accent2 !text-foreground hover:!bg-accent2/90 hover:!text-foreground`;

/** Remito Crear · stock: no alcanza entre todas las sucursales. */
export const FACTURA_LINEA_STOCK_BTN_INSUFICIENTE_CLASS =
  `${TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} !bg-destructive !text-white hover:!bg-destructive/90 hover:!text-white`;

/**
 * Contenedor flex en celdas con botones {@link TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}.
 * `p-1.5` + `items-center` dejan aire respecto del borde de la celda; el botón cuadrado usa el alto interno.
 */
export const TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS =
  "flex h-full min-h-0 w-full flex-wrap items-center justify-center gap-1.5 box-border p-1.5";

/** Tamaño uniforme del ícono dentro de botones de acción en tabla. */
export const TABLE_ROW_ACTION_ICON_CLASS = "h-4 w-4 shrink-0";

/** Cascarón del menú **ACCIONES** del header de página (`HeaderAccionesMenu`). */
export const HEADER_ACCIONES_MENU_CLASS = "header-acciones-menu relative shrink-0";

/** Eleva el cascarón cuando el panel está abierto (sobre filtros / tabla / typeahead). */
export const HEADER_ACCIONES_MENU_OPEN_CLASS = "z-[90]";

export const HEADER_ACCIONES_TRIGGER_CLASS = "header-acciones-trigger";

export const HEADER_ACCIONES_PANEL_CLASS = [
  "header-acciones-panel pointer-events-none invisible absolute right-0 top-full z-[90] pt-1",
  "opacity-0",
].join(" ");

export const HEADER_ACCIONES_PANEL_OPEN_CLASS =
  "header-acciones-panel--open pointer-events-auto visible opacity-100";

export const HEADER_ACCIONES_LIST_CLASS =
  "header-acciones-list flex max-h-[min(24rem,70vh)] min-w-[16rem] max-w-[24rem] flex-col overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-md divide-y divide-primary";

export const HEADER_ACCIONES_ITEM_CLASS = "header-acciones-item w-full min-w-0 py-1 first:pt-0 last:pb-0";

/**
 * Columna **Control de ítem** (`TablaControlItemHead` / `TablaControlItemCelda`):
 * checklist local en tablas tipo Recepción / Trans. Depósitos.
 */
export const TABLA_CONTROL_ITEM_HEAD_ICON_CLASS =
  "mx-auto my-0 block h-4 w-4 shrink-0 leading-none text-primary-foreground";

export const TABLA_CONTROL_ITEM_BADGE_CLASS =
  "mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-primary/20";

export const TABLA_CONTROL_ITEM_BADGE_ICON_CLASS =
  "h-3.5 w-3.5 shrink-0 text-primary";

export const TABLA_CONTROL_ITEM_PLACEHOLDER_CLASS = "inline-block h-7 w-full";

/** Botón + header Finder compacto (`h-8`): {@link TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} adaptado al alto del encabezado. */
export const CATALOGO_FINDER_COLUMN_NOVO_BUTTON_COMPACT_CLASS =
  `${TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} !size-6 max-h-6 min-h-6 min-w-6 shrink-0 !p-0`;

/** Botón + header Finder con subtítulo: mismo tamaño que acciones en `TableHead`. */
export const CATALOGO_FINDER_COLUMN_NOVO_BUTTON_CLASS =
  `${TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} !size-7 max-h-7 min-h-7 min-w-7 shrink-0 !p-0`;

/**
 * Columna **Hist.** en modales de drill-down del balance mensual (borde #0072BB + fondo suave).
 * Usar con {@link BALANCE_MODAL_TH_HISTORIAL_CLASS}, {@link BALANCE_MODAL_TD_HISTORIAL_CLASS} y
 * {@link BALANCE_MODAL_BOTON_HISTORIAL_CLASS}.
 */
const BALANCE_MODAL_COL_HISTORIAL_CLASS =
  "border-l-2 border-[#0072BB] bg-muted/35";

export const BALANCE_MODAL_TH_HISTORIAL_CLASS =
  `${BALANCE_MODAL_COL_HISTORIAL_CLASS} w-11 min-w-11 max-w-11 p-0 text-center align-middle text-[10px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground`;

export const BALANCE_MODAL_TD_HISTORIAL_CLASS =
  `${BALANCE_MODAL_COL_HISTORIAL_CLASS} w-11 min-w-11 max-w-11 p-0 align-middle`;

/** Botón ícono ChartNoAxesColumn en columna Hist. de modales balance (7×7 rem, #0072BB). */
export const BALANCE_MODAL_BOTON_HISTORIAL_CLASS =
  `${TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} !h-7 !w-7 min-h-7 min-w-7 shrink-0 !p-0 [&_svg]:size-3.5`;

/** Subtítulo de periodo en los drill-down del Balance mensual. */
export const BALANCE_MODAL_SUBTITULO_CLASS =
  "shrink-0 text-center text-xs font-medium uppercase tracking-wide text-black";

/** Encabezado numérico a la derecha en tablas de drill-down del Balance mensual. */
export const BALANCE_MODAL_TH_DERECHA_CLASS = "text-right whitespace-nowrap";

/** Celda numérica a la derecha en tablas de drill-down del Balance mensual. */
export const BALANCE_MODAL_TD_DERECHA_CLASS = "celda-datos text-right tabular-nums font-normal";

/** Celda que puede truncar en tablas de drill-down del Balance mensual. */
export const BALANCE_MODAL_CELL_MIN_CLASS = "min-w-0";

/** Recuadro de la tabla en los drill-down del Balance mensual. */
export const BALANCE_MODAL_TABLA_WRAP_CLASS =
  "contenedor-tabla-gestion flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border bg-card";

/** Scroll interno de esa tabla. */
export const BALANCE_MODAL_TABLA_SCROLL_CLASS =
  "min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto [scrollbar-gutter:stable]";

/** Importe a la derecha en libros y Cx (`celda-numero`). */
export const CELDA_NUMERO_DERECHA_CLASS = "celda-datos celda-numero tabular-nums text-right";

/** Número centrado (`celda-numero`). Pedido A Fáb., PDF lista, vínculos y compuestos. */
export const CELDA_NUMERO_CENTRO_CLASS = "celda-datos celda-numero tabular-nums text-center";

/** Encabezado numérico a la derecha (`TablaGastos`, Flujo, Cajas, Venc. Gastos). */
export const TH_NUM_DERECHA_CLASS = "text-right whitespace-nowrap";

/** Celda de importe a la derecha, sin `celda-numero`. */
export const TD_DATOS_DERECHA_CLASS = "celda-datos text-right tabular-nums";

/** Celda que puede truncar. */
export const CELDA_MIN_CLASS = "min-w-0";

/** Descripción en dos líneas (Base Multimedia y Colores Marca). */
export const TEXTO_LINEA_CLAMP_2_CLASS =
  "line-clamp-2 whitespace-pre-wrap break-words text-sm";

/** Textarea de modal con el mismo contorno que `Input`. */
export const TEXTAREA_CAMPO_CLASS =
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex w-full min-w-0 rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Micro-etiqueta MAYÚSCULAS en modales (misma tipografía que `ModalMicroLabel`).
 * Preferir el componente `ModalMicroLabel`; usar esta constante solo en `<label>` compuestos.
 */
export const MODAL_MICRO_LABEL_CLASS =
  "modal-micro-label modal-field-label text-[0.65rem] font-semibold uppercase tracking-[0.06em] text-foreground";

/** Título de una sección dentro de un modal. Centrado. */
export const MODAL_SECCION_TITULO_CLASS =
  "text-center text-sm font-semibold uppercase tracking-wide text-foreground";

/** Select píldora del título de gráficos de Estadísticas. Anula `main button`. */
export const EST_VTAS_SELECT_TITULO_CLASS =
  "est-vtas-select-titulo est-vtas-titulo-pildora h-auto max-w-none rounded-full border-0 bg-primary px-3 text-[11px] font-bold uppercase tracking-wide text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/40 [&_svg]:size-3 [&_svg]:opacity-100 [&_svg]:text-primary-foreground";

/** Select de desglose de gráficos de Estadísticas. */
export const EST_VTAS_SELECT_DESGLOSE_CLASS =
  "est-vtas-select-desglose h-auto w-auto max-w-full gap-1 rounded-md border border-primary/40 bg-transparent px-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground shadow-none hover:bg-primary/5 focus-visible:ring-1 focus-visible:ring-ring/40 [&_svg]:size-3 [&_svg]:opacity-70";

/** Píldora `.est-vtas-ordenar` (MAYOR / MENOR / ABC, o NO / SÍ del gráfico de tiempo). */
export const EST_VTAS_ORDENAR_CLASS = "est-vtas-ordenar gap-1 [&_svg]:size-3 [&_svg]:opacity-70";

/** Botón `h-8` de Cat. M.C., Cat. Montos, Gestionar Titulares y Objetivos de Marketing. */
export const CAT_RANGO_ICON_BTN_CLASS = `${TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS} !size-8 max-h-8 min-h-8 min-w-8 shrink-0 !p-0`;

/** Fila de configuración TRUE/FALSE (SÍ/NO) en modal: etiqueta + `Switch`. Ver `ModalSiNoChoice`. Contorno = campo (`border-input` / `--primary`). */
export const MODAL_BOOLEAN_SWITCH_ROW_CLASS =
  "flex items-center justify-between gap-3 rounded-md border border-input px-3 py-2";

export const MODAL_BOOLEAN_SWITCH_LABEL_CLASS =
  "min-w-0 truncate text-sm font-medium uppercase text-foreground";

/**
 * Typeahead / combobox listbox (Factura productos, clientes, …).
 * Panel flotante bajo el input; filas = `div role="button"` (no `<Button>` ni `<button>` de formulario).
 */
export const TYPEAHEAD_LISTBOX_PANEL_CLASS = [
  "absolute left-0 top-full z-[70] mt-1 flex flex-col overflow-hidden",
  "rounded-md border border-border bg-popover text-popover-foreground shadow-md",
].join(" ");

/**
 * Ancla del combobox cuando el listbox está abierto: debe superar bloques vecinos
 * (p. ej. remito Factura `z-30`) para que el panel quede por encima en el stacking.
 */
export const TYPEAHEAD_LISTBOX_ANCHOR_OPEN_CLASS = "relative z-[60]";

/** Ancla en reposo (por debajo de listboxes abiertos de otras zonas). */
export const TYPEAHEAD_LISTBOX_ANCHOR_CLASS = "relative z-20";
/** Altura fija del panel (scroll en la lista). */
export const TYPEAHEAD_LISTBOX_PANEL_HEIGHT_CLASS = "h-72";

/**
 * Panel más ancho que el input (p. ej. clientes: nombre + saldo + pintor).
 * Combinar con `TYPEAHEAD_LISTBOX_PANEL_CLASS`.
 */
export const TYPEAHEAD_LISTBOX_PANEL_WIDER_THAN_INPUT_CLASS =
  "min-w-full w-[28rem] max-w-[min(28rem,calc(100vw-4rem))]";

/**
 * Panel de productos en Factura · Crear: ocupa desde debajo del input
 * hasta el margen inferior interior del bloque de líneas (`p-4`).
 * Posicionar el panel dentro de un overlay `absolute inset-4` del bloque
 * (coincide con el content box). `left-11` = lupa `size-9` + `gap-2`;
 * `top-10` = input `h-9` + `mt-1`.
 */
export const TYPEAHEAD_LISTBOX_PANEL_FILL_BLOCK_CLASS =
  "bottom-0 left-11 right-0 top-10 mt-0";

export const TYPEAHEAD_LISTBOX_UL_CLASS =
  "typeahead-listbox-filas min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]";

/**
 * Scroll único de listbox con encabezado de columnas: el header va sticky
 * dentro de este contenedor (mismo ancho que las filas; el scrollbar no desfasá).
 * Fondo sólido (`bg-popover`): el scrollport no hereda el lienzo del panel
 * (overflow + stacking) y sin esto se ve traslúcido.
 */
export const TYPEAHEAD_LISTBOX_BODY_SCROLL_CLASS =
  "min-h-0 flex-1 overflow-y-auto bg-popover [scrollbar-gutter:stable]";

/**
 * Encabezado de columnas opcional encima de la lista.
 * Misma superficie que thead de `.tabla-gestion-compacta` (`bg-primary`).
 * Altura = `--tabla-thead-height`. `sticky` cuando vive dentro de
 * `TYPEAHEAD_LISTBOX_BODY_SCROLL_CLASS`.
 */
export const TYPEAHEAD_LISTBOX_HEADER_CLASS = [
  "sticky top-0 z-10 box-border h-[var(--tabla-thead-height)] min-h-[var(--tabla-thead-height)] shrink-0",
  "border-b-0 bg-primary text-xs font-bold uppercase tracking-wide text-primary-foreground",
].join(" ");

/** Celda de encabezado/fila de typeahead con columnas (texto centrado, ellipsis). */
export const TYPEAHEAD_LISTBOX_CELL_CLASS =
  "min-w-0 w-full overflow-hidden text-center text-ellipsis whitespace-nowrap";

/**
 * Fila de opción: `div` con `role="button"` `tabIndex={-1}`.
 * Cebra, hover y activo: `.typeahead-listbox-filas` (en el `ul`).
 */
export const TYPEAHEAD_LISTBOX_OPTION_ROW_CLASS = [
  "w-full cursor-pointer py-0 text-sm leading-tight text-foreground transition-colors",
].join(" ");

/** Fila de typeahead de clientes: más aire entre ítems que el listado de productos. */
export const TYPEAHEAD_LISTBOX_OPTION_ROW_CLIENTES_CLASS = "min-h-7 py-1.5";

/**
 * Marca de fila activa (teclado). El fondo lo pinta `.typeahead-listbox-filas`
 * junto con `:hover`, igual que el hover de `.tabla-gestion-compacta`.
 */
export const TYPEAHEAD_LISTBOX_OPTION_ACTIVE_CLASS = "typeahead-listbox-fila-activa";

/** Cantidad de stock en buscador de Factura: el número abre STOCK POR SUCURSALES. */
export const TYPEAHEAD_STOCK_CANT_BTN_CLASS = [
  "!h-5 !min-h-0 !w-auto max-w-full px-1 py-0",
  "tabular-nums text-sm font-normal leading-none text-foreground",
  "rounded-sm border-0 bg-transparent shadow-none",
  "hover:bg-transparent hover:text-primary hover:underline underline-offset-2",
].join(" ");

/** Typeahead de clientes: CLIENTE | PINTOR | SALDO. */
export const FACTURA_CLIENTE_TYPEAHEAD_FILA_GRID_CLASS =
  "grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6.5rem] items-center justify-items-stretch gap-1.5 px-2";

/** Typeahead de clientes de Crear: CLIENTE | PINTOR | SALDO | Editar. */
export const FACTURA_CLIENTE_TYPEAHEAD_FILA_GRID_EDITAR_CLASS =
  "grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6.5rem_2.25rem] items-center justify-items-stretch gap-1.5 px-2";

/** Subfila de detalle (competencia, asociados, proyectos). */
export const TABLA_FILA_DETALLE_COMPETENCIA_CLASS = "tabla-fila-detalle-competencia";
export const TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS =
  "tabla-fila-detalle-competencia-celda";
export const TABLA_FILA_DETALLE_COMPETENCIA_HUECA_CLASS =
  "tabla-fila-detalle-competencia-hueca";

/** Etiqueta de tarjeta de pie (`.finanzas-resumen-tarjeta`). */
export const PIE_RESUMEN_ETIQUETA_CLASS =
  "w-full text-[10px] font-semibold uppercase leading-none tracking-wide text-muted-foreground";

/** Valor de tarjeta de pie del remito / detalle de comprobante. */
export const PIE_RESUMEN_VALOR_CLASS =
  "celda-destacado w-full text-sm font-medium tabular-nums leading-tight";

/** Link de n° de comprobante en tablas de cobro. */
export const COMPROBANTE_LINK_CLASS =
  "h-auto min-h-0 px-0 py-0 font-semibold tabular-nums underline !h-auto !min-h-0 !p-0";

/** Card de sección en modal de cobro / generar. */
export const FACTURA_COBRO_SECCION_MODAL_CLASS =
  "flex flex-col gap-3 rounded-lg border border-border bg-muted/20 p-4";

export const FACTURA_COBRO_RESUMEN_LINEA_SUAVE_CLASS = "border-b border-primary/40";
export const FACTURA_COBRO_RESUMEN_LINEA_GRUESA_CLASS = "border-b-2 border-primary";

/** Botón cuadrado de FORMA DE PAGO / Generar Pedido. */
export const BOTON_FORMA_PAGO_CLASS =
  "h-16 w-[6.5rem] shrink-0 flex-col gap-1 whitespace-normal border border-primary px-2 py-1.5";

/** Etiqueta de botón cuadrado de forma de pago. */
export const BOTON_FORMA_PAGO_ETIQUETA_CLASS =
  "line-clamp-2 text-center text-[0.65rem] font-semibold uppercase leading-tight tracking-wide";

/** Pila de dos líneas centrada en celda (FECHA, forma de pago). */
export const CELDA_PILA_FECHA_CLASS =
  "flex w-full flex-col items-center justify-center text-center leading-tight";

/** Valor de tarjeta de pie de listado (Comprobantes / Cuenta Corriente). */
export const PIE_INDICADOR_VALOR_CLASS =
  "w-full text-sm font-medium tabular-nums leading-tight";

/** Borde de marca en inputs de cantidad (Confirmar / Reservar Stock y similares). */
export const INPUT_CANTIDAD_BORDE_MARCA_CLASS =
  "border-[#0072bb] focus-visible:ring-[#0072bb]";

/** Título de bloque del Tablero y de Seguimiento Fiscal. */
export const TITULO_SECCION_CLASS =
  "rounded-md bg-sidebar px-3 py-2 text-center text-xs font-bold uppercase tracking-wide text-sidebar-foreground";

/** Grilla de dos columnas de Consulta Técnica y WhatsApp Prueba. */
export const CHAT_DOS_COLUMNAS_GRID_CLASS =
  "grid min-h-0 flex-1 grid-cols-[20rem_minmax(0,1fr)] gap-4";

/** Panel de lista o hilo de Consulta Técnica y WhatsApp Prueba. */
export const CHAT_PANEL_CLASS =
  "flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card";

/** Título de panel de Consulta Técnica y WhatsApp Prueba. */
export const CHAT_PANEL_TITULO_CLASS =
  "shrink-0 bg-sidebar px-4 py-3 text-sm font-semibold uppercase tracking-tight text-sidebar-foreground";
