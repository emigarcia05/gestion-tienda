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

/** Texto secundario `text-sm` + `text-muted-foreground`. */
export const TEXT_SM_MUTED_CLASS = "text-sm text-muted-foreground";

/** Fila de acciones en línea. */
export const FLEX_GAP_2_CLASS = "flex gap-2";

/** Cascarón de página sobre lienzo `--gris`. */
export const AREA_PAGE_SHELL_GRIS_CLASS = "area-page-shell bg-gris";

/** Pie de acciones de modal, alineado a la derecha. */
export const MODAL_FOOTER_ACTIONS_CLASS = "flex w-full justify-end gap-2";

/** Columna etiqueta + campo. */
export const FLEX_COL_GAP_1_CLASS = "flex flex-col gap-1";

/** Fila centrada con separación `gap-2`. */
export const FLEX_ITEMS_CENTER_GAP_2_CLASS = "flex items-center gap-2";

/** Botón de toolbar con ícono (`h-10` + `gap-2`). */
export const BTN_H10_PX4_GAP_2_CLASS = "h-10 px-4 gap-2";

/** Botón de toolbar (`h-10` + `px-4`). */
export const BTN_H10_PX4_CLASS = "h-10 px-4";

/** Columna con separación `gap-2`. */
export const FLEX_COL_GAP_2_CLASS = "flex flex-col gap-2";

/** Columna con separación `gap-3`. */
export const FLEX_COL_GAP_3_CLASS = "flex flex-col gap-3";

/** Columna con separación `gap-4`. */
export const FLEX_COL_GAP_4_CLASS = "flex flex-col gap-4";

/** Fila que envuelve, centrada, con `gap-2`. */
export const FLEX_WRAP_ITEMS_CENTER_GAP_2_CLASS =
  "flex flex-wrap items-center gap-2";

/** Texto secundario `text-xs` + `text-muted-foreground`. */
export const TEXT_XS_MUTED_CLASS = "text-xs text-muted-foreground";

/** Alto mínimo de lista GESTIONAR. */
export const MIN_H_12REM_CLASS = "min-h-[12rem]";

/** Bloque que ocupa el resto del ancho. */
export const MIN_W_0_FLEX_1_CLASS = "min-w-0 flex-1";

/** Texto truncado en bloque. */
export const BLOCK_TRUNCATE_CLASS = "block truncate";

/** Acciones de fila, sin crecer. */
export const FLEX_SHRINK_0_ITEMS_CENTER_GAP_1_CLASS =
  "flex shrink-0 items-center gap-1";

/** Título de fila `text-sm` semibold. */
export const TEXT_SM_FONT_SEMIBOLD_CLASS =
  "text-sm font-semibold text-foreground";

/** Texto `text-sm` + `text-foreground`. */
export const TEXT_SM_FOREGROUND_CLASS = "text-sm text-foreground";

/** Texto secundario centrado. */
export const TEXT_CENTER_SM_MUTED_CLASS =
  "text-center text-sm text-muted-foreground";

/** Botón a ancho completo, alto `h-10`. */
export const BTN_H10_W_FULL_CLASS = "h-10 w-full";

/** Botón a ancho completo, alto `h-12` (Envios · Conductor). */
export const BTN_H12_W_FULL_CLASS = "h-12 w-full";

/** Fila centrada con separación `gap-1`. */
export const FLEX_ITEMS_CENTER_GAP_1_CLASS = "flex items-center gap-1";

/** Fila de búsqueda + tacho. */
export const FLEX_ITEMS_CENTER_GAP_3_CLASS = "flex items-center gap-3";

/** Alineación a la izquierda. */
export const FLEX_JUSTIFY_START_CLASS = "flex justify-start";

/** Pie de modal con una sola acción a la derecha. */
export const FLEX_W_FULL_JUSTIFY_END_CLASS = "flex w-full justify-end";

/** Fila que puede encogerse, centrada, `gap-2`. */
export const FLEX_MIN_W_0_ITEMS_CENTER_GAP_2_CLASS =
  "flex min-w-0 items-center gap-2";

/** Bloque que ocupa el resto y centra el contenido. */
export const FLEX_MIN_W_0_FLEX_1_ITEMS_CENTER_CLASS =
  "flex min-w-0 flex-1 items-center";

/** Centrado de ícono de acción (Maps, teléfono). */
export const INLINE_FLEX_CENTER_CLASS =
  "inline-flex items-center justify-center";

/** Encabezado de gráfico de Vtas por Prod. */
export const EST_VTAS_GRAFICO_HEADER_CLASS =
  "grid w-full shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-y-0.5";

/** Columna central del encabezado de gráfico. */
export const EST_VTAS_HEADER_TITULO_COL_CLASS =
  "flex min-w-0 flex-col items-center gap-0.5";

/** Leyenda de 9px bajo los gráficos. */
export const EST_VTAS_LEYENDA_CLASS =
  "text-[9px] font-medium uppercase tracking-wide text-muted-foreground";

/** Vacío del plot de barras. */
export const EST_VTAS_VACIO_PLOT_CLASS =
  "flex min-h-[14rem] flex-1 items-center justify-center border-l border-b border-border";

/** Card de gráfico horizontal o Top 10. */
export const EST_VTAS_CARD_CLASS =
  "flex min-h-0 min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-4 shadow-sm";

/** Etiqueta del eje Y. */
export const EST_VTAS_ETIQUETA_BARRA_CLASS =
  "min-w-0 truncate pr-0.5 text-right text-[11px] font-medium uppercase leading-tight text-foreground";

/** Botón de la barra (sin contorno de Button). */
export const EST_VTAS_BARRA_BTN_CLASS =
  "est-vtas-barra-btn flex min-w-0 flex-1 items-center border-0 bg-transparent p-0";

/** Mensaje vacío del plot de barras. */
export const EST_VTAS_VACIO_MSG_CLASS =
  "max-w-[16rem] px-2 text-center text-xs text-muted-foreground";

/** Columna 3 de Vtas por Prod. */
export const EST_VTAS_COLUMNA_RELATIVA_CLASS =
  "relative flex h-full max-h-full min-w-0 flex-1 self-start";

/** Gráfico a alto y ancho de su columna. */
export const EST_VTAS_GRAFICO_LLENO_CLASS =
  "h-full max-h-full w-full min-w-0";

/** Texto `xs` muted centrado. */
export const TEXT_CENTER_XS_MUTED_CLASS =
  "text-center text-xs text-muted-foreground";

/** Texto `sm` foreground centrado. */
export const TEXT_CENTER_SM_FOREGROUND_CLASS =
  "text-center text-sm text-foreground";

/** Columna etiqueta + campo que puede encogerse. */
export const FLEX_MIN_W_0_COL_GAP_1_CLASS =
  "flex min-w-0 flex-col gap-1";

/** Modal a alto fijo 85vh. */
export const MODAL_H_85VH_CLASS = "h-[85vh] max-h-[85vh]";

/** Celda o bloque centrado a ancho completo. */
export const FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_CENTER_CLASS =
  "flex w-full items-center justify-center";

/** Columna a ancho completo con `gap-2`. */
export const FLEX_W_FULL_COL_GAP_2_CLASS = "flex w-full flex-col gap-2";

/** Acción de menú a ancho completo, alineada a la izquierda. */
export const BTN_W_FULL_JUSTIFY_START_CLASS = "w-full justify-start";

/** Modal GESTIONAR con tope `max-w-xl`. */
export const MODAL_MAX_W_XL_CLASS = "max-w-xl";

/** Pie de modal con acciones centradas a la derecha. */
export const FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS =
  "flex w-full items-center justify-end gap-2";

/** Mensaje de lista typeahead. */
export const TEXT_PX3_PY3_SM_MUTED_CLASS =
  "px-3 py-3 text-sm text-muted-foreground";

/** Bloque de texto a la izquierda que puede encogerse. */
export const MIN_W_0_FLEX_1_TEXT_LEFT_CLASS = "min-w-0 flex-1 text-left";

/** Título truncado de fila GESTIONAR. */
export const TRUNCATE_FONT_MEDIUM_FOREGROUND_CLASS =
  "truncate font-medium text-foreground";

/** Énfasis semibold sobre `text-foreground`. */
export const FONT_SEMIBOLD_FOREGROUND_CLASS = "font-semibold text-foreground";

/** Columna que puede encogerse, `gap-3`. */
export const FLEX_MIN_H_0_COL_GAP_3_CLASS = "flex min-h-0 flex-col gap-3";

/** Pista de la barra de estadísticas. */
export const EST_VTAS_PISTA_BARRA_CLASS =
  "min-w-0 flex-1 overflow-hidden rounded-full bg-muted/35";

/** Fila de leyenda bajo el gráfico de barras. */
export const EST_VTAS_LEYENDA_FILA_CLASS =
  "mt-1.5 flex shrink-0 items-center justify-center gap-1.5";

/** Marca de la leyenda de barras. */
export const EST_VTAS_LEYENDA_MARCA_CLASS = "h-0.5 w-5 rounded-full bg-primary";

/** Título de monto en modales de cobro. */
export const FACTURA_COBRO_TITULO_CLASS =
  "text-center text-xl font-bold uppercase tracking-wide tabular-nums text-foreground";

/** Tabla de cobro con tope de alto. */
export const FACTURA_COBRO_TABLA_SCROLL_CLASS =
  "contenedor-tabla-gestion min-h-0 max-h-[40vh] overflow-auto";

/** Fila de monto + acción de cobro. */
export const FLEX_ITEMS_END_JUSTIFY_CENTER_GAP_2_CLASS =
  "flex items-end justify-center gap-2";

/** Botón de alta de cobro `h-9`. */
export const BTN_H9_SHRINK_GAP_2_CLASS = "h-9 shrink-0 gap-2";

/** Campo de monto de cobro. */
export const LABEL_MONTO_COBRO_CLASS =
  "flex w-[8.5rem] shrink-0 flex-col gap-1";

/** Tabla fija a ancho completo. */
export const TABLE_W_FULL_FIXED_CLASS = "w-full table-fixed";

/** Tabla fija centrada. */
export const TABLE_W_FULL_FIXED_CENTER_CLASS = "w-full table-fixed text-center";

/** Celda centrada con números tabulares. */
export const CELDA_CENTRO_TABULAR_CLASS =
  "celda-datos text-center tabular-nums";

/** Scroll del plot de barras horizontales. */
export const EST_VTAS_PLOT_SCROLL_CLASS =
  "overflow-y-auto border-l border-b border-border pl-2 pr-1.5";

/** Encabezado sticky de columnas Un. / %. */
export const EST_VTAS_STICKY_HEAD_CLASS = "sticky top-0 z-10 h-5 bg-card";

/** Encabezado de columna de valor del gráfico. */
export const EST_VTAS_COL_HEAD_CLASS =
  "text-[9px] font-bold uppercase tracking-wide text-foreground";

/** Fila de los tres gráficos. */
export const EST_VTAS_FILA_GRAFICOS_CLASS =
  "relative flex min-h-0 flex-1 gap-4 overflow-hidden";

/** Overlay del gráfico de tiempo expandido. */
export const EST_VTAS_EXPANDIDO_OVERLAY_CLASS =
  "absolute inset-0 z-20 flex bg-background";

/** Gráfico expandido a pantalla. */
export const EST_VTAS_GRAFICO_EXPANDIDO_CLASS = "h-full min-h-0 w-full flex-1";

/** Columna que ocupa el alto restante. */
export const FLEX_MIN_H_0_FLEX_1_COL_CLASS = "flex min-h-0 flex-1 flex-col";

/** Columna simple. */
export const FLEX_COL_CLASS = "flex flex-col";

/** Texto `11px` foreground. */
export const TEXT_11_FOREGROUND_CLASS = "text-[11px] text-foreground";

/** Celda centrada que puede partir línea. */
export const CELDA_CENTRO_WRAP_CLASS =
  "celda-datos text-center whitespace-normal";

/** Nombre de fila GESTIONAR. */
export const GESTIONAR_FILA_TEXTO_CLASS =
  "min-w-0 flex-1 truncate text-left font-medium text-foreground";

/** Acciones centradas con `gap-1`. */
export const FLEX_ITEMS_CENTER_JUSTIFY_CENTER_GAP_1_CLASS =
  "flex items-center justify-center gap-1";

/** Bloque centrado. */
export const FLEX_ITEMS_CENTER_JUSTIFY_CENTER_CLASS =
  "flex items-center justify-center";

/** Filtro a ancho completo, sin crecer. */
export const W_FULL_FLEX_NONE_CLASS = "w-full flex-none";

/** Celda centrada. */
export const CELDA_CENTRO_CLASS = "celda-datos text-center";

/** Cuerpo de modal a alto completo, `gap-3`. */
export const FLEX_H_FULL_MIN_H_0_COL_GAP_3_CLASS =
  "flex h-full min-h-0 flex-col gap-3";

/** Desplegable de filtro con alto máximo. */
export const SELECT_CONTENT_FILTRO_MAX_H_60_CLASS =
  "select-content-filtro max-h-60";

/** Bloque que ocupa el alto restante. */
export const MIN_H_0_FLEX_1_CLASS = "min-h-0 flex-1";

/** Trigger de filtro a ancho completo. */
export const INPUT_FILTRO_W_FULL_CLASS = "input-filtro-unificado w-full";

/** Grilla de fila del gráfico de barras. */
export const EST_VTAS_FILA_GRID_CLASS =
  "grid grid-cols-[minmax(0,15%)_minmax(0,1fr)] items-center gap-x-2";

/** Valores a la derecha de la barra. */
export const EST_VTAS_VALORES_WRAP_CLASS =
  "flex shrink-0 items-center justify-end gap-1";

/** Columna de pesos del gráfico. */
export const EST_VTAS_COL_PESOS_CLASS =
  "w-[3.75rem] text-center leading-none tabular-nums";

/** Columna de porcentaje del gráfico. */
export const EST_VTAS_COL_PCT_CLASS =
  "w-9 text-center leading-none tabular-nums";

/** Cascarón de tabla a alto restante. */
export const CONTENEDOR_TABLA_FLEX_CLASS =
  "contenedor-tabla-gestion min-h-0 flex-1";

/** Tabla compacta a ancho completo. */
export const TABLA_GESTION_W_FULL_CLASS = "tabla-gestion-compacta w-full";

/** Celda de acciones con divisor. */
export const CELDA_ACCION_DIVIDER_CLASS =
  "celda-datos celda-datos--accion-relleno-fila tabla-bloque-secundario-cell-divider";

/** Celda de nombre en mayúsculas. */
export const CELDA_FONT_MEDIUM_UPPER_CLASS =
  "celda-datos font-medium uppercase";

/** Etiqueta de forma de pago en el resumen de cobro. */
export const FACTURA_COBRO_ETIQUETA_CLASS =
  "min-w-0 truncate text-center text-sm font-medium uppercase";

/** Monto del resumen de cobro. */
export const FACTURA_COBRO_MONTO_CLASS =
  "text-center text-sm font-medium tabular-nums";

/** Importe centrado tabular. */
export const TEXT_CENTER_SM_TABULAR_CLASS = "text-center text-sm tabular-nums";

/** Celda con números tabulares. */
export const CELDA_TABULAR_CLASS = "celda-datos tabular-nums";

/** Celda alineada a la izquierda. */
export const CELDA_TEXT_LEFT_CLASS = "celda-datos text-left";

/** Bloque a ancho completo que puede encogerse. */
export const W_FULL_MIN_W_0_CLASS = "w-full min-w-0";

/** Celda que puede truncar el contenido. */
export const CELDA_MAX_W_0_CLASS = "celda-datos max-w-0";

/** Alto forzado de campo `h-9`. */
export const H_9_MIN_MAX_CLASS = "!h-9 !min-h-9 !max-h-9";

/** Celda de acción que rellena la fila, sin padding. */
export const CELDA_ACCION_RELLENO_P0_CLASS =
  "celda-datos celda-datos--accion-relleno-fila p-0";

/** Celda centrada truncada con números tabulares. */
export const CELDA_MIN_TRUNCATE_CENTRO_TABULAR_CLASS =
  "celda-datos min-w-0 truncate text-center tabular-nums";

/** Cascarón de tabla con pie fijo. */
export const CONTENEDOR_TABLA_PIE_FIJO_FLEX_CLASS =
  "contenedor-tabla-gestion contenedor-tabla-gestion--pie-fijo min-h-0 flex-1";

/** Contenedor de filtro relativo que puede encogerse. */
export const FILTRO_INDIVIDUAL_RELATIVE_MIN_W_0_CLASS =
  "filtro-individual-container relative min-w-0";

/** Columna con `gap-0.5`. */
export const FLEX_COL_GAP_05_CLASS = "flex flex-col gap-0.5";

/** Columna con `gap-5`. */
export const FLEX_COL_GAP_5_CLASS = "flex flex-col gap-5";

/** Etiqueta de dos líneas en botón de PDF. */
export const FACTURA_PDF_ACCION_ETIQUETA_CLASS =
  "flex flex-col items-center justify-center gap-0.5 text-center text-[0.7rem] font-semibold uppercase leading-tight tracking-wide";

/** Columna a alto restante con `gap-4`. */
export const FLEX_MIN_H_0_FLEX_1_COL_GAP_4_CLASS =
  "flex min-h-0 flex-1 flex-col gap-4";

/** Grupo de botones de forma de pago. */
export const FLEX_MIN_W_0_FLEX_1_WRAP_CENTER_GAP_2_CLASS =
  "flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2";

/** Fila de acciones sin crecer, `gap-2`. */
export const FLEX_SHRINK_0_ITEMS_CENTER_GAP_2_CLASS =
  "flex shrink-0 items-center gap-2";

/** Hueco del botón Volver de forma de pago. */
export const FLEX_W_FIFTH_SHRINK_JUSTIFY_END_CLASS =
  "flex w-1/5 shrink-0 justify-end";

/** Fila a ancho completo, `gap-2`. */
export const FLEX_W_FULL_ITEMS_CENTER_GAP_2_CLASS =
  "flex w-full items-center gap-2";

/** Énfasis semibold con números tabulares. */
export const FONT_SEMIBOLD_TABULAR_CLASS = "font-semibold tabular-nums";

/** Grilla de cuatro columnas, `gap-2`. */
export const GRID_COLS_4_GAP_2_CLASS = "grid grid-cols-4 gap-2";

/** Spinner de botón `h-4`. */
export const LOADER_H4_SPIN_CLASS = "h-4 w-4 animate-spin";

/** Input de cantidad del remito. */
export const INPUT_CANTIDAD_REMITO_CLASS =
  "h-[1.75rem] w-[2.75rem] max-w-[2.75rem] shrink-0 px-0.5 text-center tabular-nums";

/** Etiqueta centrada truncada del resumen de cobro. */
export const FACTURA_COBRO_ETIQUETA_SALDO_CLASS =
  "min-w-0 truncate text-center text-sm uppercase";

/** Lista de cobros centrada. */
export const FACTURA_COBRO_LISTA_CLASS =
  "mx-auto flex w-full max-w-md flex-col px-4";

/** Ancla relativa a ancho completo. */
export const RELATIVE_W_FULL_CLASS = "relative w-full";

/** Recuadro de CAE. */
export const FACTURA_CAE_BOX_CLASS =
  "rounded-md border border-border bg-muted/40 p-3 text-sm";

/** Encabezado de bloque secundario centrado. */
export const TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS =
  "tabla-bloque-secundario-head-divider text-center";

/** Tabla compacta fija centrada. */
export const TABLA_GESTION_FIXED_CENTER_CLASS =
  "tabla-gestion-compacta w-full table-fixed text-center";

/** Input tabular con contorno primary. */
export const INPUT_TABULAR_PRIMARY_W_FULL_CLASS =
  "tabular-nums border-primary w-full min-w-0";

/** Encabezado de columna angosta centrada. */
export const W_45_TEXT_CENTER_CLASS = "w-[4.5rem] text-center";

/** Pie a ancho completo. */
export const PIE_W_FULL_SHRINK_PX2_PY2_CLASS = "w-full shrink-0 px-2 py-2";

/** Botón de calendario sobre el campo. */
export const BTN_CALENDARIO_CAMPO_CLASS =
  "absolute right-0 top-0 h-9 w-9 shrink-0 rounded-r-md text-muted-foreground hover:bg-muted hover:text-foreground";

/** Celda en mayúsculas. */
export const CELDA_UPPER_CLASS = "celda-datos uppercase";

/** Celda centrada que parte línea, sin `celda-datos`. */
export const TEXT_CENTER_WRAP_CLASS = "text-center whitespace-normal";

/** FilterBar de listados. */
export const FILTROS_CONTENEDOR_TIENDA_CARD_CLASS =
  "filtros-contenedor-tienda bg-card";

/** Celda de drill-down de Balance con padding horizontal. */
export const BALANCE_MODAL_ALIGN_MIDDLE_PX_2_CLASS = "align-middle px-2";

/** Celda de drill-down de Balance alineada a la izquierda. */
export const BALANCE_MODAL_CELDA_ALIGN_LEFT_CLASS = "celda-datos align-middle !text-left";

/** Tabla compacta de drill-down de Balance, mínimo 28rem. */
export const BALANCE_MODAL_TABLA_MIN_28_CLASS = "tabla-gestion-compacta table-fixed w-full min-w-[28rem]";

/** Cuerpo de modal de Balance mensual. */
export const BALANCE_MODAL_CUERPO_CLASS = "flex min-h-0 flex-1 flex-col gap-3 text-sm";

/** Celda de acción angosta centrada. */
export const CELDA_ACCION_RELLENO_W10_CENTRO_CLASS = "celda-datos celda-datos--accion-relleno-fila w-10 text-center";

/** Celda numérica de tabla. */
export const CELDA_NUMERO_CLASS = "celda-datos celda-numero";

/** Celda en negrita. */
export const CELDA_FONT_BOLD_CLASS = "celda-datos font-bold";

/** Celda de datos sin padding. */
export const CELDA_P0_CLASS = "celda-datos p-0";

/** Celda con divisor de bloque secundario. */
export const CELDA_BLOQUE_SECUNDARIO_DIVIDER_CLASS = "celda-datos tabla-bloque-secundario-cell-divider";

/** Celda de total a la derecha. */
export const CELDA_DERECHA_FONT_BOLD_TABULAR_CLASS = "celda-datos text-right font-bold tabular-nums";

/** Columna centrada con `gap-1`. */
export const FLEX_COL_GAP_1_TEXT_CENTER_CLASS = "flex flex-col gap-1 text-center";

/** Bloque con borde superior. */
export const FLEX_COL_GAP_2_BORDER_T_PT_4_CLASS = "flex flex-col gap-2 border-t border-border pt-4";

/** Fila wrap centrada con `gap-3`. */
export const FLEX_WRAP_ITEMS_CENTER_GAP_3_CLASS = "flex flex-wrap items-center gap-3";

/** Valor calculado de tintométrico. */
export const VALOR_CALCULADO_TINTOMETRICO_CLASS =
  "flex h-10 items-center justify-center rounded-md border border-border bg-background px-3 text-sm tabular-nums text-foreground";

/** Columna a alto completo. */
export const FLEX_H_FULL_MIN_H_0_COL_CLASS = "flex h-full min-h-0 flex-col";

/** Bloque centrado a alto y ancho completos. */
export const FLEX_H_FULL_W_FULL_CENTER_CLASS = "flex h-full w-full items-center justify-center";

/** Lista typeahead sin recorte. */
export const FLEX_NONE_OVERFLOW_VISIBLE_CLASS = "flex-none overflow-visible";

/** Acciones de fila sin wrap, centradas. */
export const FLEX_NOWRAP_JUSTIFY_CENTER_CLASS = "flex-nowrap justify-center";

/** Texto medium foreground. */
export const FONT_MEDIUM_FOREGROUND_CLASS = "font-medium text-foreground";

/** Texto semibold en mayúsculas. */
export const FONT_SEMIBOLD_UPPER_CLASS = "font-semibold uppercase";

/** Grilla de dos columnas alineada arriba. */
export const GRID_COLS_2_ITEMS_START_GAP_3_CLASS = "grid grid-cols-2 items-start gap-3";

/** Grilla de una columna que puede encogerse. */
export const GRID_MIN_H_0_COLS_1_GAP_3_CLASS = "grid min-h-0 grid-cols-1 gap-3";

/** Input de filtro con números tabulares. */
export const INPUT_FILTRO_TABULAR_CLASS = "input-filtro-unificado tabular-nums";

/** Modal ancho hasta 72rem. */
export const MODAL_MAX_W_MIN_72REM_CLASS = "max-w-[min(72rem,calc(100%-2rem))]";

/** Aclaración muted a la derecha. */
export const ML_2_TEXT_XS_MUTED_CLASS = "ml-2 text-xs text-muted-foreground";

/** Sección de modal con `gap-2`. */
export const MODAL_SECCION_FORM_GAP_2_CLASS = "modal-seccion-formulario flex flex-col gap-2";

/** Sección de modal con `gap-3`. */
export const MODAL_SECCION_FORM_GAP_3_CLASS = "modal-seccion-formulario flex flex-col gap-3";

/** Select de filtro en modal, alto máximo. */
export const SELECT_CONTENT_FILTRO_Z90_MAX_H_60_CLASS = "select-content-filtro z-[90] max-h-60";

/** Números tabulares foreground. */
export const TABULAR_FOREGROUND_CLASS = "tabular-nums text-foreground";

/** Importe centrado semibold. */
export const TEXT_CENTER_SM_FONT_SEMIBOLD_TABULAR_CLASS = "text-center text-sm font-semibold tabular-nums";

/** Texto primary sin cambio al hover. */
export const TEXT_PRIMARY_HOVER_CLASS = "text-primary hover:text-primary";

/** Texto `sm` medium foreground. */
export const TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS = "text-sm font-medium text-foreground";

/** Texto `sm` medium en mayúsculas. */
export const TEXT_SM_FONT_MEDIUM_UPPER_FOREGROUND_CLASS = "text-sm font-medium uppercase text-foreground";

/** Título `sm` semibold compacto. */
export const TEXT_SM_FONT_SEMIBOLD_UPPER_LEADING_SNUG_FOREGROUND_CLASS = "text-sm font-semibold uppercase leading-snug text-foreground";

/** Título `sm` semibold en mayúsculas. */
export const TEXT_SM_FONT_SEMIBOLD_UPPER_FOREGROUND_CLASS = "text-sm font-semibold uppercase text-foreground";

/** Texto `sm` con interlineado holgado. */
export const TEXT_SM_LEADING_RELAXED_FOREGROUND_CLASS = "text-sm leading-relaxed text-foreground";

/** Texto `sm` tabular foreground. */
export const TEXT_SM_TABULAR_FOREGROUND_CLASS = "text-sm tabular-nums text-foreground";

/** Columna angosta centrada. */
export const W_10_TEXT_CENTER_CLASS = "w-10 text-center";

/** Columna `w-12` centrada. */
export const W_12_TEXT_CENTER_CLASS = "w-12 text-center";

/** Columna de 8rem a la derecha. */
export const W_8REM_TEXT_RIGHT_CLASS = "w-[8rem] text-right";

/** Columna a alto restante, recortada. */
export const FLEX_MIN_H_0_FLEX_1_COL_OVERFLOW_HIDDEN_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden";

/** Columna a alto restante con `gap-3`. */
export const FLEX_MIN_H_0_FLEX_1_COL_GAP_3_CLASS =
  "flex min-h-0 flex-1 flex-col gap-3";

/** Fila wrap centrada a la derecha. */
export const FLEX_WRAP_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS =
  "flex flex-wrap items-center justify-end gap-2";

/** Columna que encoge con `gap-2`. */
export const FLEX_MIN_H_0_MIN_W_0_COL_GAP_2_CLASS =
  "flex min-h-0 min-w-0 flex-col gap-2";

/** Pie de paginación a la derecha. */
export const FLEX_SHRINK_0_JUSTIFY_END_PT_2_CLASS =
  "flex shrink-0 justify-end pt-2";

/** Grilla de dos columnas con `gap-3`. */
export const GRID_COLS_2_GAP_3_CLASS = "grid grid-cols-2 gap-3";

/** Texto `xs` destructive. */
export const TEXT_XS_DESTRUCTIVE_CLASS = "text-xs text-destructive";

/** Texto centrado tabular. */
export const TEXT_CENTER_TABULAR_CLASS = "text-center tabular-nums";

/** Texto a la derecha tabular. */
export const TEXT_RIGHT_TABULAR_CLASS = "text-right tabular-nums";

/** Texto normal foreground. */
export const FONT_NORMAL_FOREGROUND_CLASS = "font-normal text-foreground";

/** Hueco de acción que no encoge. */
export const SHRINK_0_GAP_2_CLASS = "shrink-0 gap-2";

/** Recuadro de lectura muted. */
export const CAMPO_LECTURA_MUTED_CLASS =
  "rounded-md border border-input bg-muted px-3 py-2 text-sm font-medium";

/** Texto `sm` semibold centrado. */
export const TEXT_CENTER_SM_FONT_SEMIBOLD_CLASS =
  "text-center text-sm font-semibold";

/** Campo deshabilitado sin puntero. */
export const DISABLED_POINTER_NONE_OPACITY_CLASS =
  "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50";

/** Cascarón de tabla con pie fijo, columna y recorte. */
export const CONTENEDOR_TABLA_PIE_FIJO_OVERFLOW_CLASS =
  "contenedor-tabla-gestion contenedor-tabla-gestion--pie-fijo flex min-h-0 flex-1 flex-col overflow-hidden";

/** Celda medium. */
export const CELDA_FONT_MEDIUM_CLASS = "celda-datos font-medium";

/** Celda de total en mayúsculas. */
export const CELDA_FONT_BOLD_UPPER_CLASS = "celda-datos font-bold uppercase";

/** Celda a la izquierda medium. */
export const CELDA_TEXT_LEFT_FONT_MEDIUM_CLASS = "celda-datos text-left font-medium";

/** Celda con padding `p-1`. */
export const CELDA_P1_CLASS = "celda-datos p-1";

/** Celda compacta con interlineado tight. */
export const CELDA_PX2_PY1_LEADING_TIGHT_CLASS = "celda-datos px-2 py-1 leading-tight";

/** Aclaración semibold muted. */
export const ML_2_TEXT_XS_FONT_SEMIBOLD_MUTED_CLASS =
  "ml-2 text-xs font-semibold text-muted-foreground";

/** Título truncado a la izquierda. */
export const TRUNCATE_TEXT_LEFT_FONT_MEDIUM_FOREGROUND_CLASS =
  "truncate text-left font-medium text-foreground";

/** Texto `xs` muted truncado. */
export const TRUNCATE_TEXT_XS_MUTED_CLASS = "truncate text-xs text-muted-foreground";

/** Texto `11px` muted truncado. */
export const TRUNCATE_TEXT_11_MUTED_CLASS = "truncate text-[11px] text-muted-foreground";

/** Etiqueta de acción en dos líneas. */
export const BLOCK_TEXT_065_FONT_SEMIBOLD_CLASS = "block text-[0.65rem] font-semibold";

/** Importe semibold tabular en bloque. */
export const BLOCK_FONT_SEMIBOLD_TABULAR_CLASS = "block font-semibold tabular-nums";

/** Scroll vertical a alto restante. */
export const MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_CLASS = "min-h-0 flex-1 overflow-y-auto";

/** Grilla de dos columnas con `gap-2`. */
export const GRID_COLS_2_GAP_2_CLASS = "grid grid-cols-2 gap-2";

/** Hueco de dos columnas en filtros. */
export const COL_SPAN_2_GAP_2_CLASS = "col-span-2 gap-2";

/** Input de búsqueda con lupa. */
export const H_10_PL_9_CLASS = "h-10 pl-9";

/** Acción centrada con `pt-1`. */
export const FLEX_JUSTIFY_CENTER_PT_1_CLASS = "flex justify-center pt-1";

/** Encabezado de dos columnas estirado. */
export const COL_SPAN_2_FLEX_COL_ITEMS_STRETCH_GAP_05_CLASS =
  "col-span-2 flex flex-col items-stretch gap-0.5";

/** Pie wrap a la derecha. */
export const FLEX_W_FULL_FLEX_WRAP_JUSTIFY_END_GAP_2_CLASS =
  "flex w-full flex-wrap justify-end gap-2";

/** Cascarón de máscara de porcentaje. */
export const INPUT_MASCARA_PCT_SHELL_CLASS =
  "flex h-9 w-full min-w-0 items-center rounded-md border border-primary bg-transparent";

/** Input interno de máscara de porcentaje. */
export const INPUT_MASCARA_PCT_INNER_CLASS =
  "min-h-0 min-w-0 flex-1 border-0 bg-transparent px-1 py-0";

/** Texto del input de máscara de porcentaje. */
export const INPUT_MASCARA_PCT_TEXT_CLASS =
  "text-center text-sm tabular-nums shadow-none outline-none";

/** Sufijo `%` de máscara. */
export const INPUT_MASCARA_SUFIJO_PCT_CLASS =
  "input-mascara-sufijo__pct pointer-events-none select-none px-1.5 text-xs text-muted-foreground tabular-nums";

/** Sin anillo de foco visible. */
export const FOCUS_VISIBLE_RING_0_OUTLINE_NONE_CLASS =
  "focus-visible:ring-0 focus-visible:outline-none";

/** Botón de fila compacto `h-7`. */
export const BTN_H7_W7_P1_CLASS = "!h-7 !w-7 !p-1";

/** Recuadro muted de gasto. */
export const GASTO_RESUMEN_MUTED_CLASS =
  "rounded-md border border-border bg-muted/40 px-3 py-2 text-muted-foreground";

/** Botón absoluto de pago total. */
export const BTN_PAGO_TOTAL_ABS_CLASS =
  "absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 rounded-md";

/** Cascarón de tabla con pie fijo y card. */
export const CONTENEDOR_TABLA_PIE_FIJO_CARD_CLASS =
  "contenedor-tabla-gestion contenedor-tabla-gestion--pie-fijo flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border bg-card";

/** Celda sin salto de línea. */
export const CELDA_WHITESPACE_NOWRAP_CLASS = "celda-datos whitespace-nowrap";

/** Texto destacado truncado en bloque. */
export const CELDA_DESTACADO_BLOCK_TRUNCATE_CLASS = "celda-destacado block truncate";

/** Cascarón de tabla a ancho completo que encoge. */
export const CONTENEDOR_TABLA_MIN_W_0_W_FULL_CLASS = "contenedor-tabla-gestion min-w-0 w-full";

/** Columna a alto restante con `pb-4`. */
export const FLEX_FLEX_1_MIN_H_0_COL_PB_4_CLASS = "flex flex-1 min-h-0 flex-col pb-4";

/** Pie wrap estirado y centrado. */
export const FLEX_W_FULL_FLEX_WRAP_ITEMS_STRETCH_JUSTIFY_CENTER_GAP_2_CLASS = "flex w-full flex-wrap items-stretch justify-center gap-2";

/** Texto centrado con interlineado tight. */
export const TEXT_CENTER_LEADING_TIGHT_CLASS = "text-center leading-tight";

/** Celda de acción que rellena la fila. */
export const CELDA_ACCION_RELLENO_CLASS = "celda-datos celda-datos--accion-relleno-fila";

/** Celda centrada `xs`. */
export const CELDA_CENTRO_TEXT_XS_CLASS = "celda-datos text-center text-xs";

/** Celda centrada `xs` medium. */
export const CELDA_CENTRO_TEXT_XS_FONT_MEDIUM_CLASS = "celda-datos text-center text-xs font-medium";

/** Cascarón de tabla en columna recortada. */
export const CONTENEDOR_TABLA_FLEX_OVERFLOW_HIDDEN_CLASS = "contenedor-tabla-gestion flex min-h-0 flex-1 flex-col overflow-hidden";

/** Cascarón de tabla sin scroll horizontal. */
export const CONTENEDOR_TABLA_NO_SCROLL_X_MIN_H_0_FLEX_1_CLASS = "contenedor-tabla-gestion no-scroll-x min-h-0 flex-1";

/** Fila clicable sin selección de texto. */
export const CURSOR_POINTER_SELECT_NONE_HOVER_PRIMARY_5_CLASS = "cursor-pointer select-none hover:bg-primary/5";

/** Columna con `gap-1.5`. */
export const FLEX_COL_GAP_15_CLASS = "flex flex-col gap-1.5";

/** Columna centrada con `gap-1`. */
export const FLEX_COL_ITEMS_CENTER_GAP_1_CLASS = "flex flex-col items-center gap-1";

/** Fila wrap centrada. */
export const FLEX_WRAP_JUSTIFY_CENTER_GAP_2_CLASS = "flex flex-wrap justify-center gap-2";

/** Fila centrada en el eje principal. */
export const FLEX_JUSTIFY_CENTER_CLASS = "flex justify-center";

/** Semibold primary. */
export const FONT_SEMIBOLD_PRIMARY_CLASS = "font-semibold text-primary";

/** Grilla con `gap-3`. */
export const GRID_GAP_3_CLASS = "grid gap-3";

/** Checkbox `h-4` con acento primary. */
export const CHECKBOX_H4_ACCENT_PRIMARY_CLASS =
  "h-4 w-4 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-60";

/** Alto completo restante. */
export const H_FULL_MIN_H_0_FLEX_1_CLASS = "h-full min-h-0 flex-1";

/** Scroll vertical restante sin overflow horizontal. */
export const MIN_H_0_FLEX_1_OVERFLOW_X_HIDDEN_Y_AUTO_CLASS = "min-h-0 flex-1 overflow-x-hidden overflow-y-auto";

/** Recuadro muted `/30`. */
export const RECUADRO_MUTED_30_CLASS = "rounded-md border border-border bg-muted/30 px-3 py-2";

/** Tabla compacta fija a ancho completo. */
export const TABLA_GESTION_W_FULL_FIXED_CLASS = "tabla-gestion-compacta w-full table-fixed";

/** Texto `sm` destructive. */
export const TEXT_SM_DESTRUCTIVE_CLASS = "text-sm text-destructive";

/** Alto y ancho completos. */
export const H_FULL_W_FULL_CLASS = "h-full w-full";

/** Columna a alto restante con scroll vertical. */
export const FLEX_MIN_H_0_FLEX_1_COL_OVERFLOW_Y_AUTO_CLASS = "flex min-h-0 flex-1 flex-col overflow-y-auto";

/** Columna con divisores primary al 25 %. */
export const FLEX_COL_DIVIDE_Y_PRIMARY_25_CLASS = "flex flex-col divide-y divide-primary/25";

/** Fila de lista con divisor inferior. */
export const FLEX_ITEMS_CENTER_GAP_2_BORDER_B_PX_3_PY_2_LAST_CLASS = "flex items-center gap-2 border-b border-border px-3 py-2 last:border-b-0";

/** Bloque fijo de calendario Marketing. */
export const FLEX_SHRINK_0_COL_GAP_2_PX_8_PB_2_PT_2_CLASS = "flex shrink-0 flex-col gap-2 px-8 pb-2 pt-2";

/** Texto medium en mayúsculas. */
export const FONT_MEDIUM_UPPERCASE_CLASS = "font-medium uppercase";

/** Texto que encoge y trunca. */
export const MIN_W_0_TRUNCATE_CLASS = "min-w-0 truncate";

/** Nav del slidenav con scroll. */
export const SIDEBAR_NAV_SCROLL_COL_CLASS = "sidebar-nav-scroll flex min-h-0 flex-1 flex-col gap-0.5";

/** Título xs bold primary. */
export const TEXT_XS_FONT_BOLD_UPPER_TRACKING_PRIMARY_CLASS = "text-xs font-bold uppercase tracking-wide text-primary";

/** Título xs bold sobre primary. */
export const TEXT_XS_FONT_BOLD_UPPER_TRACKING_PRIMARY_FG_CLASS = "text-xs font-bold uppercase tracking-wide text-primary-foreground";

/** Texto sm foreground con saltos. */
export const WHITESPACE_PRE_WRAP_TEXT_SM_FOREGROUND_CLASS = "whitespace-pre-wrap text-sm text-foreground";

/** Columna que puede encoger. */
export const FLEX_MIN_H_0_COL_CLASS = "flex min-h-0 flex-col";

/** Fila de acciones gap-1.5. */
export const FLEX_SHRINK_0_ITEMS_CENTER_GAP_15_CLASS = "flex shrink-0 items-center gap-1.5";

/** Fila clicable de lista multi. */
export const FLEX_W_FULL_CURSOR_POINTER_ITEMS_CENTER_GAP_2_ROUNDED_PX_2_PY_15_CLASS = "flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm font-medium hover:bg-muted";

/** Anillo de foco visible. */
export const FOCUS_VISIBLE_BORDER_RING_CLASS = "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

/** Anillo de foco interno. */
export const FOCUS_WITHIN_BORDER_RING_CLASS = "focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]";

/** Lista con scroll y padding. */
export const MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_1_CLASS = "min-h-0 flex-1 overflow-y-auto p-1";

/** Columna restante gap-0.5. */
export const MIN_W_0_FLEX_1_FLEX_COL_GAP_05_CLASS = "min-w-0 flex-1 flex flex-col gap-0.5";

/** Texto restante truncado. */
export const MIN_W_0_FLEX_1_TRUNCATE_CLASS = "min-w-0 flex-1 truncate";

/** Bloque inactivo al 50 %. */
export const POINTER_EVENTS_NONE_OPACITY_50_CLASS = "pointer-events-none opacity-50";

/** Mensaje muted de lista. */
export const PX_2_PY_15_TEXT_SM_MUTED_CLASS = "px-2 py-1.5 text-sm text-muted-foreground";

/** Cabecera fija de lista. */
export const SHRINK_0_BORDER_B_P_1_CLASS = "shrink-0 border-b border-border p-1";

/** Checkbox size-4 con acento primary. */
export const SIZE_4_ACCENT_PRIMARY_CLASS = "size-4 accent-primary";

/** Celda que encoge. */
export const CELDA_DATOS_MIN_W_0_CLASS = "celda-datos min-w-0";

/** Celda truncada que encoge. */
export const CELDA_MIN_W_0_TRUNCATE_CLASS = "celda-datos min-w-0 truncate";

/** Columna a alto completo sin gap. */
export const FLEX_H_FULL_MIN_H_0_COL_GAP_0_CLASS = "flex h-full min-h-0 flex-col gap-0";

/** Cuerpo de card recortado. */
export const FLEX_1_MIN_H_0_COL_P_0_OVERFLOW_HIDDEN_CLASS = "flex-1 min-h-0 flex flex-col p-0 overflow-hidden";

/** Celda que encoge alineada al medio. */
export const MIN_W_0_ALIGN_MIDDLE_CLASS = "min-w-0 align-middle";

/** Celda de acción a la derecha. */
export const CELDA_ACCION_RELLENO_TEXT_RIGHT_CLASS = "celda-datos celda-datos--accion-relleno-fila text-right";

/** Celda de bloque secundario. */
export const CELDA_BLOQUE_SECUNDARIO_CELL_CLASS = "celda-datos tabla-bloque-secundario-cell";

/** Celda centrada muted. */
export const CELDA_CENTRO_MUTED_CLASS = "celda-datos text-center text-muted-foreground";

/** Columna gap-4 texto sm. */
export const FLEX_COL_GAP_4_TEXT_SM_FOREGROUND_CLASS = "flex flex-col gap-4 text-sm text-foreground";

/** Columna restante gap-2. */
export const FLEX_MIN_H_0_FLEX_1_COL_GAP_2_CLASS = "flex min-h-0 flex-1 flex-col gap-2";

/** Pie wrap a la derecha centrado. */
export const FLEX_W_FULL_FLEX_WRAP_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS = "flex w-full flex-wrap items-center justify-end gap-2";

/** Semibold con tracking wide. */
export const FONT_SEMIBOLD_TRACKING_WIDE_CLASS = "font-semibold tracking-wide";

/** Ancla relativa a ancho completo que encoge. */
export const RELATIVE_W_FULL_MIN_W_0_CLASS = "relative w-full min-w-0";

/** Encabezado de bloque centrado al medio. */
export const TEXT_CENTER_ALIGN_MIDDLE_TABLA_BLOQUE_HEAD_DIVIDER_CLASS = "text-center align-middle tabla-bloque-secundario-head-divider";

/** Encabezado de bloque centrado. */
export const TEXT_CENTER_TABLA_BLOQUE_HEAD_CLASS = "text-center tabla-bloque-secundario-head";

/** Texto sm compacto foreground. */
export const TEXT_SM_LEADING_SNUG_FOREGROUND_CLASS = "text-sm leading-snug text-foreground";

/** Columna 3.5rem centrada. */
export const W_35REM_TEXT_CENTER_CLASS = "w-[3.5rem] text-center";

/** Ancho completo con hueco de ícono. */
export const W_FULL_PR_10_CLASS = "w-full pr-10";

/** Botón de fila 7 forzado. */
export const BTN_H7_W7_MIN_P0_IMPORTANT_CLASS = "!h-7 !w-7 min-h-7 min-w-7 shrink-0 !p-0";

/** Línea xs muted truncada. */
export const BLOCK_TRUNCATE_TEXT_XS_MUTED_CLASS = "block truncate text-xs text-muted-foreground";

/** Divisor inferior. */
export const BORDER_B_BORDER_CLASS = "border-b border-border";

/** Celda 50 % truncada. */
export const CELDA_MIN_W_0_TRUNCATE_W_50_CLASS = "celda-datos min-w-0 truncate w-[50%]";

/** Celda tabular 10 %. */
export const CELDA_TABULAR_W_10_CLASS = "celda-datos tabular-nums w-[10%]";

/** Celda tabular 20 %. */
export const CELDA_TABULAR_W_20_CLASS = "celda-datos tabular-nums w-[20%]";

/** Celda 15 % con divisor de bloque. */
export const CELDA_W_15_BLOQUE_DIVIDER_CLASS = "celda-datos w-[15%] tabla-bloque-secundario-cell-divider";

/** Cascarón de tabla en columna recortada. */
export const CONTENEDOR_TABLA_NO_SCROLL_X_FLEX_COL_OVERFLOW_HIDDEN_CLASS = "contenedor-tabla-gestion no-scroll-x flex min-h-0 flex-1 flex-col overflow-hidden";

/** Cuerpo de modal de lista acotado. */
export const FLEX_COL_MIN_H_0_MAX_H_MIN_28REM_62VH_CLASS = "flex flex-col min-h-0 max-h-[min(28rem,62vh)]";

/** Columna a alto completo gap-0.5. */
export const FLEX_H_FULL_MIN_H_0_COL_GAP_05_CLASS = "flex h-full min-h-0 flex-col gap-0.5";

/** Fila centrada a los extremos. */
export const FLEX_ITEMS_CENTER_JUSTIFY_BETWEEN_GAP_2_CLASS = "flex items-center justify-between gap-2";

/** Columna restante sin gap. */
export const FLEX_MIN_H_0_FLEX_1_COL_GAP_0_CLASS = "flex min-h-0 flex-1 flex-col gap-0";

/** Columna restante gap-2 recortada. */
export const FLEX_MIN_H_0_FLEX_1_COL_GAP_2_OVERFLOW_HIDDEN_CLASS = "flex min-h-0 flex-1 flex-col gap-2 overflow-hidden";

/** Mono foreground. */
export const FONT_MONO_FOREGROUND_CLASS = "font-mono text-foreground";

/** Grilla de alta y tabla recortada. */
export const GRID_MIN_H_0_FLEX_1_ROWS_AUTO_OVERFLOW_HIDDEN_CLASS = "grid min-h-0 w-full flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-x-3 gap-y-0 overflow-hidden";

/** Alto 10 forzado. */
export const H_10_MIN_H_10_CLASS = "h-10 min-h-10";

/** Alto 9 sin padding vertical. */
export const H_9_PY_0_CLASS = "h-9 py-0";

/** Fila muted sin hover. */
export const HOVER_BG_TRANSPARENT_BG_MUTED_50_CLASS = "hover:bg-transparent bg-muted/50";

/** Acciones de lista a la derecha. */
export const ML_AUTO_FLEX_SHRINK_0_ITEMS_CENTER_JUSTIFY_END_GAP_15_CLASS = "ml-auto flex shrink-0 items-center justify-end gap-1.5";

/** Lupa absoluta del buscador. */
export const SEARCH_ICON_ABS_LEFT_3_CLASS = "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary";

/** Bloque inactivo al 50 % sin puntero. */
export const POINTER_EVENTS_NONE_CURSOR_NOT_ALLOWED_OPACITY_50_CLASS = "pointer-events-none cursor-not-allowed opacity-50";

/** Título centrado de lista de modal. */
export const PX_1_PB_2_TEXT_CENTER_SM_SEMIBOLD_UPPER_TRACKING_CLASS = "px-1 pb-2 text-center text-sm font-semibold uppercase tracking-wide text-foreground";

/** Mensaje muted de lista de modal. */
export const PX_1_PY_4_TEXT_SM_MUTED_CLASS = "px-1 py-4 text-sm text-muted-foreground";

/** Fila de recepción ya verificada. */
export const RECEPCION_FILA_VERIFICADA_CURSOR_CLASS = "recepcion-fila-verificada cursor-not-allowed";

/** Scroll vertical de tabla sin barra. */
export const RELATIVE_TABLA_SCROLL_Y_CLASS = "relative min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto no-scrollbar";

/** Ancla relativa restante que encoge. */
export const RELATIVE_MIN_W_0_FLEX_1_CLASS = "relative min-w-0 flex-1";

/** Bloque fijo con padding inferior. */
export const SHRINK_0_PB_2_CLASS = "shrink-0 pb-2";

/** Texto sm semibold centrado foreground. */
export const TEXT_CENTER_SM_FONT_SEMIBOLD_FOREGROUND_CLASS = "text-center text-sm font-semibold text-foreground";

/** Transición corta de color. */
export const TRANSITION_COLORS_DURATION_100_CLASS = "transition-colors duration-100";

/** Ancho completo con hueco de lupa. */
export const W_FULL_PL_9_CLASS = "w-full pl-9";

/** Botón primario de gestión con ícono, sin encoger. */
export const BTN_PRIMARIO_GESTION_GAP_2_SHRINK_0_CLASS = "btn-primario-gestion gap-2 shrink-0";

/** Línea xs truncada. */
export const BLOCK_TRUNCATE_TEXT_XS_CLASS = "block truncate text-xs";

/** Padding vertical de cabecera compacta. */
export const PT_4_PB_3_CLASS = "pt-4 pb-3";

/** Trigger de filtro a ancho completo que encoge. */
export const INPUT_FILTRO_W_FULL_MIN_W_0_CLASS = "input-filtro-unificado w-full min-w-0";

/** Tabla de vínculos de modal a ancho completo. */
export const TABLA_VINCULOS_MODAL_W_FULL_MIN_W_0_CLASS = "tabla-vinculos-modal w-full min-w-0";

/** Texto muted tachado. */
export const TEXT_MUTED_LINE_THROUGH_CLASS = "text-muted-foreground line-through";

/** Columna w-20 centrada. */
export const W_20_TEXT_CENTER_CLASS = "w-20 text-center";

/** Campo a ancho completo con contorno primary. */
export const BORDER_PRIMARY_W_FULL_MIN_W_0_CLASS = "border-primary w-full min-w-0";

/** Botón primario de gestión con ícono. */
export const BTN_PRIMARIO_GESTION_GAP_2_CLASS = "btn-primario-gestion gap-2";

/** Celda numérica centrada. */
export const CELDA_NUMERO_TEXT_CENTER_CLASS = "celda-datos celda-numero text-center";

/** Fila que encoge, centrada a la derecha. */
export const FLEX_MIN_W_0_ITEMS_CENTER_JUSTIFY_END_CLASS = "flex min-w-0 items-center justify-end";

/** Fila fija centrada a los extremos. */
export const FLEX_SHRINK_0_ITEMS_CENTER_JUSTIFY_BETWEEN_GAP_2_CLASS = "flex shrink-0 items-center justify-between gap-2";

/** Hueco y ancho mínimo de acción. */
export const GAP_2_MIN_W_75_CLASS = "gap-2 min-w-[7.5rem]";

/** Grupo inline centrado a la derecha. */
export const INLINE_FLEX_ITEMS_CENTER_JUSTIFY_END_GAP_1_CLASS = "inline-flex items-center justify-end gap-1";

/** Ancho máximo completo que encoge. */
export const MAX_W_FULL_MIN_W_0_CLASS = "max-w-full min-w-0";

/** Recuadro recortado con borde. */
export const OVERFLOW_HIDDEN_ROUNDED_MD_BORDER_BORDER_CLASS = "overflow-hidden rounded-md border border-border";

/** Cuerpo de modal con hueco vertical recortado. */
export const SPACE_Y_3_PT_2_MIN_W_0_OVERFLOW_HIDDEN_CLASS = "space-y-3 pt-2 min-w-0 overflow-hidden";

/** Etiqueta medium a la derecha. */
export const TEXT_RIGHT_FONT_MEDIUM_SM_CLASS = "text-right font-medium text-sm";

/** Texto sm tabular. */
export const TEXT_SM_TABULAR_CLASS = "text-sm tabular-nums";

/** Variación neutra xs. */
export const VARIACION_COSTO_NEUTRA_TEXT_XS_CLASS = "variacion-costo--neutra text-xs";

/** Columna con hueco 1.5. */
export const SPACE_Y_15_CLASS = "space-y-1.5";

/** Columna con hueco 4. */
export const SPACE_Y_4_CLASS = "space-y-4";

/** Divisor izquierdo de borde. */
export const BORDER_L_BORDER_CLASS = "border-l border-border";

/** Divisor izquierdo sobre primary. */
export const BORDER_L_PRIMARY_FOREGROUND_25_CLASS = "border-l border-primary-foreground/25";

/** Celda mono sin salto. */
export const CELDA_MONO_NOWRAP_CLASS = "celda-datos celda-mono whitespace-nowrap";

/** Celda que encoge y recorta. */
export const CELDA_MIN_W_0_OVERFLOW_HIDDEN_CLASS = "celda-datos min-w-0 overflow-hidden";

/** Celda tabular centrada con divisor de bloque. */
export const CELDA_TABULAR_CENTRO_BLOQUE_DIVIDER_CLASS = "celda-datos tabular-nums text-center tabla-bloque-secundario-cell-divider";

/** Celda centrada de bloque secundario. */
export const CELDA_CENTRO_BLOQUE_SECUNDARIO_CELL_CLASS = "celda-datos text-center tabla-bloque-secundario-cell";

/** Celda que parte palabras. */
export const CELDA_WHITESPACE_NORMAL_BREAK_WORDS_CLASS = "celda-datos whitespace-normal break-words";

/** Cascarón de tabla sin scroll horizontal. */
export const CONTENEDOR_TABLA_NO_SCROLL_X_CLASS = "contenedor-tabla-gestion no-scroll-x";

/** Centrado con hueco 0.5. */
export const JUSTIFY_CENTER_GAP_05_CLASS = "justify-center gap-0.5";

/** Celda compacta xs. */
export const PY_2_PX_3_TEXT_XS_CLASS = "py-2 px-3 text-xs";

/** Ancho completo con contorno primary. */
export const W_FULL_BORDER_PRIMARY_CLASS = "w-full border-primary";

/** Texto sm muted tabular. */
export const TEXT_SM_MUTED_TABULAR_CLASS = "text-sm text-muted-foreground tabular-nums";

/** Trigger ancho completo centrado a los extremos. */
export const FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_BETWEEN_GAP_2_TEXT_LEFT_SEMIBOLD_CLASS = "flex w-full items-center justify-between gap-2 text-left font-semibold";

/** Botón cuadrado h-9 sin encoger. */
export const H_9_W_9_SHRINK_0_CLASS = "h-9 w-9 shrink-0";

/** Control cuadrado h-7. */
export const H_7_W_7_CLASS = "h-7 w-7";

/** Campo deshabilitado al 50 %. */
export const CURSOR_NOT_ALLOWED_OPACITY_50_CLASS = "cursor-not-allowed opacity-50";

/** Input tabular con contorno primary. */
export const TABULAR_NUMS_BORDER_PRIMARY_CLASS = "tabular-nums border-primary";

/** Spinner h-6. */
export const LOADER_H6_SPIN_CLASS = "h-6 w-6 animate-spin";

/** Cabecera de modal-app sin encoger. */
export const MODAL_APP_HEADER_SHRINK_0_CLASS = "modal-app__header shrink-0";

/** Cuerpo restante con scroll y divisor inferior. */
export const FLEX_1_MIN_H_0_OVERFLOW_Y_AUTO_BORDER_B_CLASS = "flex-1 min-h-0 overflow-y-auto border-b border-border";

/** Checkbox h-4 sin encoger. */
export const CHECKBOX_H4_SHRINK_0_CURSOR_ACCENT_PRIMARY_CLASS = "h-4 w-4 shrink-0 cursor-pointer accent-primary";

/** Fila sin hover ni borde inferior. */
export const HOVER_BG_TRANSPARENT_BORDER_B_0_CLASS = "hover:bg-transparent border-b-0";

/** Input interno de máscara. */
export const INPUT_MASCARA_INNER_CLASS = "min-h-0 min-w-0 flex-1 border-0 bg-transparent px-1 py-0 text-center text-sm tabular-nums shadow-none outline-none";

/** Cascarón modal-app hasta 84 rem. */
export const MODAL_APP_MAX_W_84REM_CLASS = "modal-app max-w-[84rem] w-[calc(100%-2rem)] max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden";

/** Cuerpo de modal-app con filtros. */
export const MODAL_APP_BODY_PX6_PT4_PB0_CLASS = "modal-app__body flex flex-col flex-1 min-h-0 overflow-hidden px-6 pt-4 pb-0";

/** Pie de modal-app a los extremos. */
export const MODAL_APP_FOOTER_SHRINK_JUSTIFY_BETWEEN_CLASS = "modal-app__footer shrink-0 justify-between";

/** Bloque fijo de filtros con divisor. */
export const SHRINK_0_W_FULL_FLEX_COL_GAP_2_PB_3_BORDER_B_CLASS = "shrink-0 w-full flex flex-col gap-2 pb-3 border-b border-border";

/** Padding vertical compacto de cabecera de modal. */
export const PT_3_PB_3_CLASS = "pt-3 pb-3";

/** Scroll vertical a alto completo sin barra. */
export const H_FULL_MIN_H_0_OVERFLOW_Y_AUTO_NO_SCROLLBAR_CLASS = "h-full min-h-0 overflow-y-auto no-scrollbar";

/** Cascarón de tabla recortado con borde. */
export const MIN_H_0_OVERFLOW_HIDDEN_ROUNDED_LG_BORDER_BG_CLASS = "min-h-0 overflow-hidden rounded-lg border border-border bg-background";

/** Mensaje centrado de carga o vacío. */
export const PY_6_TEXT_CENTER_SM_FOREGROUND_CLASS = "py-6 text-center text-sm text-foreground";

/** Texto sm sin interlineado extra. */
export const TEXT_SM_LEADING_NONE_CLASS = "text-sm leading-none";

/** Encabezado de bloque secundario al 15 %. */
export const W_15_TABLA_BLOQUE_HEAD_DIVIDER_CLASS = "w-[15%] tabla-bloque-secundario-head-divider";

/** Columna con hueco 4 que puede encoger. */
export const FLEX_MIN_H_0_COL_GAP_4_CLASS = "flex min-h-0 flex-col gap-4";

/** Título sm semibold en mayúsculas con tracking. */
export const TEXT_SM_FONT_SEMIBOLD_UPPER_TRACKING_FOREGROUND_CLASS = "text-sm font-semibold uppercase tracking-wide text-foreground";

/** Lista GESTIONAR con alto 55vh. */
export const GESTIONAR_LIST_UL_55VH_CLASS = "flex max-h-[55vh] flex-col gap-2 overflow-y-auto pr-1";

/** Texto sm foreground truncado que encoge. */
export const MIN_W_0_FLEX_1_TRUNCATE_SM_FOREGROUND_CLASS = "min-w-0 flex-1 truncate text-sm text-foreground";

/** Celda centrada sm muted. */
export const CELDA_CENTRO_SM_MUTED_CLASS = "celda-datos text-center text-sm text-muted-foreground";

/** Sublista con divisor superior y sangría. */
export const FLEX_COL_GAP_15_BORDER_T_PX_3_PY_2_PL_12_CLASS = "flex flex-col gap-1.5 border-t border-border px-3 py-2 pl-12";

/** Fila centrada con padding de lista. */
export const FLEX_ITEMS_CENTER_GAP_2_PX_3_PY_2_CLASS = "flex items-center gap-2 px-3 py-2";

/** Control cuadrado h-10. */
export const H_10_W_10_CLASS = "h-10 w-10";

/** Chevron h-7 primary que no encoge. */
export const H_7_W_7_SHRINK_0_TEXT_PRIMARY_CLASS = "h-7 w-7 shrink-0 text-primary";

/** Input xs tabular del alto de fila de tabla. */
export const INPUT_TABLA_ROW_MIN_H_XS_TABULAR_CLASS = "h-[calc(var(--tabla-body-row-min-height)-0.5rem)] min-w-0 max-h-full text-xs tabular-nums";

/** Título medium truncado que encoge. */
export const MIN_W_0_FLEX_1_TRUNCATE_FONT_MEDIUM_FOREGROUND_CLASS = "min-w-0 flex-1 truncate font-medium text-foreground";

/** Acciones de fila con margen izquierdo. */
export const ML_2_FLEX_SHRINK_0_ITEMS_CENTER_GAP_15_CLASS = "ml-2 flex shrink-0 items-center gap-1.5";

/** Aclaración xs muted normal. */
export const ML_2_TEXT_XS_FONT_NORMAL_MUTED_CLASS = "ml-2 text-xs font-normal text-muted-foreground";

/** Botón de ancho justo con margen superior. */
export const MT_1_W_FIT_GAP_15_CLASS = "mt-1 w-fit gap-1.5";

/** Botón size-7 centrado sobre primary. */
export const MX_AUTO_SIZE_7_PRIMARY_FG_HOVER_CLASS = "mx-auto size-7 text-primary-foreground hover:bg-primary/80 hover:text-primary-foreground";

/** Card con borde y radio md. */
export const ROUNDED_MD_BORDER_BORDER_BG_CARD_CLASS = "rounded-md border border-border bg-card";

/** Bloque invisible que no recibe puntero. */
export const INVISIBLE_POINTER_EVENTS_NONE_CLASS = "invisible pointer-events-none";

/** Cascaron restante recortado con borde. */
export const MIN_H_0_FLEX_1_OVERFLOW_HIDDEN_ROUNDED_LG_BORDER_BG_CLASS = "min-h-0 flex-1 overflow-hidden rounded-lg border border-border bg-background";

/** Columna w-28 centrada. */
export const W_28_TEXT_CENTER_CLASS = "w-28 text-center";

/** Columna w-14 centrada. */
export const W_14_TEXT_CENTER_CLASS = "w-14 text-center";

/** Card a alto completo con borde y padding. */
export const FLEX_H_FULL_MIN_H_0_COL_ROUNDED_LG_BORDER_BG_CARD_P_4_CLASS = "flex h-full min-h-0 flex-col rounded-lg border border-border bg-card p-4";

/** Título sm semibold centrado en mayúsculas. */
export const TEXT_CENTER_SM_FONT_SEMIBOLD_UPPER_FOREGROUND_CLASS = "text-center text-sm font-semibold uppercase text-foreground";

/** Subrayado primary al 70 % del ancho. */
export const H_05_W_70_ROUNDED_FULL_BG_PRIMARY_CLASS = "h-0.5 w-[70%] rounded-full bg-primary";

/** Fila de carga centrada xs muted. */
export const FLEX_ITEMS_CENTER_JUSTIFY_CENTER_GAP_2_PY_3_XS_MUTED_CLASS = "flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground";

/** Input h-8 centrado tabular. */
export const H_8_TEXT_CENTER_TABULAR_CLASS = "h-8 text-center tabular-nums";

/** Caja de tilde al alto de la fila. */
export const TABLA_CHECK_TOGGLE_ALTO_FILA_SHRINK_0_CLASS = "tabla-check-toggle tabla-check-toggle--alto-fila shrink-0";

/** Cuerpo restante de modal-app. */
export const MODAL_APP_CONTENT_FLEX_1_MIN_H_0_CLASS = "modal-app__content flex-1 min-h-0";

/** Scroll vertical restante con padding 2. */
export const MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_2_CLASS = "min-h-0 flex-1 overflow-y-auto p-2";

/** Mensaje muted centrado con padding. */
export const PX_2_PY_6_TEXT_CENTER_SM_MUTED_CLASS = "px-2 py-6 text-center text-sm text-muted-foreground";

/** Columna restante con scroll y padding 4. */
export const FLEX_MIN_H_0_FLEX_1_COL_GAP_2_OVERFLOW_Y_AUTO_P_4_CLASS = "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4";

/** Mensaje muted centrado en el hilo. */
export const M_AUTO_TEXT_SM_MUTED_CLASS = "m-auto text-sm text-muted-foreground";

/** Burbuja propia del chat. */
export const SELF_END_BG_SIDEBAR_TEXT_SIDEBAR_FOREGROUND_CLASS = "self-end bg-sidebar text-sidebar-foreground";

/** Burbuja ajena del chat. */
export const SELF_START_BORDER_BG_MUTED_TEXT_FOREGROUND_CLASS = "self-start border border-border bg-muted text-foreground";

/** Texto sm con saltos. */
export const WHITESPACE_PRE_WRAP_TEXT_SM_CLASS = "whitespace-pre-wrap text-sm";

/** Texto xs tabular. */
export const TEXT_XS_TABULAR_CLASS = "text-xs tabular-nums";

/** Contorno de campo con placeholder muted. */
export const BORDER_INPUT_PLACEHOLDER_MUTED_FOCUS_VISIBLE_CLASS = "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50";

/** Anillo de foco y estado deshabilitado. */
export const FOCUS_VISIBLE_RING_3_DISABLED_OPACITY_50_CLASS = "focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

/** Leyenda xs del tablero. */
export const INLINE_FLEX_ITEMS_CENTER_GAP_1_TEXT_10_FONT_SEMIBOLD_UPPER_TRACKING_CLASS = "inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide";

/** Filtro del grafico a ancho justo. */
export const TABLERO_GRAFICO_FILTRO_W_FIT_MIN_W_0_CLASS = "tablero-grafico-filtro w-fit min-w-0";
