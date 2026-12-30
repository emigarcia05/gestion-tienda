# Auditoría de estilos — estado

Plan de recorrido. No es un agente: no va en la tabla de `docs/Agentes/README.md`.

- Siguiente: ninguno
- Total de pasos: 21
- Hechos: 21
- Archivos en el plan: 488
- Líneas en el plan: 108766

Cada paso queda en pendiente hasta ejecutarse. Al cerrar un paso: estado `hecho`, líneas revisadas, estilos unificados, clases o constantes borradas y dudosos.

Una tanda junta pasos pendientes seguidos hasta la capacidad de `docs/Agentes/auditor-estilos.md` (no achicarla). `src/app`: 8.000 líneas o 60 archivos. `src/components`: 6.000 líneas o 40 archivos. `globals.css` y `ui-classes.ts` van juntos, en su propia tanda, al final. Un archivo de más de 2.500 líneas va solo. No mezclar zonas. No abrir un paso si al sumarlo se pasa el tope. El cierre suma la tanda; el estado sigue por paso. Los pasos ya armados no se reagrupan.

Fuera del plan, contado y sin paso porque no es código de estilos: `src/app/favicon.ico`. `src/app/globals.css` no entra en los pasos de `src/app`: va en el paso final con `src/lib/ui-classes.ts`.

## Índice

1. src/app/administrador a api (1/2) — hecho — 2361 líneas revisadas, 3 estilos unificados, 0 clases o constantes borradas. Dudosos: varias páginas delegan `.area-page-shell` al PageClient; `RouteErrorSimple` y `RouteErrorCard` conviven en error.tsx; Pedido Reposición es placeholder; Cx Compra y reglas-descuentos redirigen; las copias restantes de `TEXT_SM_MUTED_CLASS`, `FLEX_GAP_2_CLASS` y `AREA_PAGE_SHELL_GRIS_CLASS` siguen en pasos posteriores; las rutas API de este paso no tienen estilos
2. src/app/api a ventas (2/2) — hecho — 2156 líneas revisadas, 3 estilos unificados, 0 clases o constantes borradas. Dudosos: compras-emitidas pone `.area-page-shell` solo si falla el listado; varias páginas delegan el cascarón al PageClient; el error de CC pública es UI propia; `global-error` repite el bloque de `RouteErrorCard` (`mt-2` + texto muted y `mt-4 flex-wrap` + `flex gap-2`), que queda para el paso de components; `clientes/error` reexporta `ventas/error`; hubs vacíos y redirects; el webhook de WhatsApp no tiene estilos
3. src/components/asistente-ia a envios (1/18) — hecho — 5925 líneas revisadas, 18 estilos unificados, 0 clases o constantes borradas. Dudosos: Diseñar Colores repite listas radio/check en el mismo archivo; el textarea de Asistente IA no coincide con `TEXTAREA_CAMPO_CLASS`; `h-4 w-4` en íconos lucide; `Button` ya trae `h-10 px-4`; las copias restantes de las constantes nuevas siguen en pasos posteriores
4. src/components/envios a estadisticas-productos (2/18) — hecho — 5964 líneas revisadas, 37 estilos unificados, 0 clases o constantes borradas. Dudosos: el botón Entregado de Envios Programados usa `bg-emerald-600` y pasarlo a `primary` cambiaría el verde; `h-4 w-4` / `h-4 w-4 shrink-0` en íconos lucide; `h-full max-h-full min-w-0 flex-1 self-start` solo en EstVtasPageClient; la card de BarrasMensual suma `relative min-h-[22rem]`; Envios · Conductor usa el lienzo fijo `w-[24rem]`; EstVtasPageClient usa `FiltroMultiCheckboxLista`; las copias restantes de las constantes nuevas siguen en pasos posteriores
5. src/components/estadisticas-productos a facturacion (3/18) — hecho — 5736 líneas revisadas, 77 estilos unificados, 0 clases o constantes borradas. Dudosos: `FacturaBusquedaAvanzadaModal` usa `h-[85vh]` sin `max-h-[85vh]`; la card de `EstVtasPtosCobrosGrafico` no coincide con `EST_VTAS_CARD_CLASS`; Vtas Ptos Cobros usa `FiltroMultiCheckboxLista`; `size-4` / `h-4 w-4` / `size-4 shrink-0` en íconos lucide; las copias locales de VarianteBarras y las copias restantes de las constantes nuevas siguen en pasos posteriores
6. src/components/facturacion (4/18) — hecho — 5877 líneas revisadas, 57 estilos unificados, 0 clases o constantes borradas. Dudosos: `size-4` / `h-4 w-4` / `size-4 shrink-0` / `h-4 w-4 shrink-0` / `size-5 shrink-0` / `h-3 w-3 shrink-0` en íconos lucide; `BOTON_ACCION_CLASS` y `BOTON_GENERAR_CLASS` se parecen pero no son iguales; `FacturaDescuentoModal` usa `h-[calc(100dvh-2rem)]` y la guía describe `h-[85vh]`; el botón de calendario de Crear no coincide con `BTN_CALENDARIO_CAMPO_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores
7. src/components/facturacion a finanzas (5/18) — hecho — 5909 líneas revisadas, 83 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `size-3.5` / `size-3.5 shrink-0` / `size-5 shrink-0` / `h-3.5 w-3.5 shrink-0` / `mx-auto h-4 w-4 shrink-0 text-primary-foreground` en íconos lucide; `FacturaPxSugeridosModal` usa `h-[85vh] max-w-5xl` y `MODAL_H_85VH_CLASS` es `h-[85vh] max-h-[85vh]`; el recuadro de valor calculado tintométrico usa `border-border`; el historial de Balance usa `text-black`; el hex `#0072BB` queda en Balance mensual; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` es utilidad suelta; el título de pago CC suma `shrink-0` respecto de `FACTURA_COBRO_TITULO_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores
8. src/components/finanzas (6/18) — hecho — 5833 líneas revisadas, 39 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `size-4 shrink-0` / `h-4 w-4 shrink-0 animate-spin` en íconos lucide; `max-w-md` / `max-w-lg` / `truncate` / `flex-1` / `select-content-filtro` / `area-page-shell` / `input-filtro-unificado` / `celda-datos` son utilidades o clases globales sueltas; Flujo De Fondo usa `h-[85vh] max-w-[min(72rem,calc(100%-2rem))]` y `MODAL_H_85VH_CLASS` suma `max-h-[85vh]`; el hex `#0072BB` / `#a9d6f1` / `#063652` queda en Balance mensual; Gastos usa `FiltroMultiCheckboxLista`; el título de Editar Caja suma `text-center` respecto de `TEXT_SM_FONT_SEMIBOLD_UPPER_LEADING_SNUG_FOREGROUND_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores
9. src/components/finanzas (7/18) — hecho — 5953 líneas revisadas, 64 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `size-4` / `size-4 shrink-0` / `h-4 w-4 shrink-0` / `h-5 w-5 animate-spin shrink-0` / `h-4 w-4 shrink-0 text-primary` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `input-filtro-unificado` / `celda-datos` / `contenedor-tabla-gestion--pie-fijo-scroll` / `contenedor-tabla-gestion--pie-fijo-pie` son utilidades o clases globales sueltas; el total de Cx Merc. Vend. suma `celda-numero` respecto de `CELDA_DERECHA_FONT_BOLD_TABULAR_CLASS`; Gestionar Venc. y Tipo Caja dejan Select sin `select-content-filtro`; el hex de Balance mensual no aparece en IVA / IIBB; `flex w-full flex-col gap-1` solo en Gasto Eventual; las copias restantes de las constantes nuevas siguen en pasos posteriores
10. src/components/finanzas a import (8/18) — hecho — 5748 líneas revisadas, 81 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `size-3.5` / `size-5 shrink-0` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `input-filtro-unificado` / `celda-datos` / `contenedor-tabla-gestion--pie-fijo-scroll` son utilidades o clases globales sueltas; `max-w-md` / `max-w-lg` / `truncate` / `text-muted-foreground` / `font-medium` son utilidades sueltas; Pago CC usa `sm:grid-cols-4` (quitarlo cambiaría el layout bajo `sm`); el textarea de Transferencia no coincide con `TEXTAREA_CAMPO_CLASS`; Transferencia deja Select destino sin `select-content-filtro`; Comp. Compras deja Selects de plazo sin `select-content-filtro`; Gastos usa `<table>` nativo (excepción documentada); el hex `#0072bb` del Check de IMP. CHEQUE está documentado; `celda-datos celda-mono` solo en Control Comprobantes; las copias restantes de las constantes nuevas siguen en pasos posteriores
11. src/components/ingreso a marketing (9/18) — hecho — 5833 líneas revisadas, 57 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-5 w-5 shrink-0` / `size-4` / `size-4 shrink-0` / `size-3.5` / `size-3.5 shrink-0` / `size-5 shrink-0` / `size-3` en íconos lucide; `max-w-lg` / `max-w-2xl` / `w-full` / `text-center` / `shrink-0` / `select-content-filtro` son utilidades o clases globales sueltas; Ingreso conserva el look documentado (`bg-primary`, `w-[24rem]`, tarjeta local); AppShell usa `flex h-screen overflow-hidden`, distinto de `.area-page-shell`; Sidebar y AppShell tienen cascarones `sidebar-container` distintos entre sí; Ideas Marketing es finder sin FilterBar (documentado); `h-9` en Idea Detalle no coincide con `H_9_MIN_MAX_CLASS`; `h-10 w-full gap-2` en Publicaciones Del Día no coincide con `BTN_H10_W_FULL_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores
12. src/components/pedido-a-fabrica a pedidos (10/18) — hecho — 5031 líneas revisadas, 59 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-4 w-4 animate-spin` / `h-5 w-5 shrink-0 animate-spin text-muted-foreground` / `h-5 w-5 shrink-0 text-destructive` / `h-10 w-10 shrink-0 text-destructive` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `min-w-0` / `w-full` / `text-center` / `shrink-0` / `card-tabla-envoltorio` son utilidades o clases globales sueltas; `AgregarTintometricoModal` usa `h-[85vh]` sin `max-h-[85vh]`; Detalle Sucursales usa `contenedor-tabla-gestion no-scroll-x min-h-0` sin `flex-1`; el hex `#0072BB` de Configurar Reposición pasó a `bg-primary`; las copias restantes de las constantes nuevas siguen en pasos posteriores
13. src/components/pedidos a proveedores (11/18) — hecho — 5765 líneas revisadas, 78 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-4 w-4 shrink-0 animate-spin` / `h-4 w-4 shrink-0 animate-spin text-primary` / `h-4 w-4 mr-1` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `min-w-0` / `w-full` / `text-center` / `shrink-0` son utilidades o clases globales sueltas; Pedido Historia Lectura usa `sm:grid-cols-6` (quitarlo cambiaría el layout bajo `sm`); `ConfiguracionCompetidorModal` usa `flex flex-col gap-4 max-h-[70vh] overflow-y-auto pr-1`, distinto de `GESTIONAR_LIST_UL_CLASS`; el hex `#0072bb` del alias local de Pedido Historia Detalle pasó a `INPUT_CANTIDAD_BORDE_MARCA_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores
14. src/components/proveedores (12/18) — hecho — 5939 líneas revisadas, 56 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-4 w-4 animate-spin shrink-0` / `h-3 w-3 text-primary` / `size-3.5 shrink-0 text-primary` / `size-3.5 shrink-0 text-destructive` / `!size-6 !p-0 text-primary` en íconos lucide; anchos `w-[n%]` / `w-24` / `w-32` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` son utilidades o clases globales sueltas; Nuevo Ítem Compra usa `h-12 w-full border-primary` una sola vez; `FORM_GRID_*` son alias locales de un archivo; Detalle Cálculo usa `flex flex-col gap-3 text-sm text-foreground`, distinto de `FLEX_COL_GAP_3_CLASS`; Convertir PDF usa `h-4 w-4 animate-spin shrink-0`, distinto de `LOADER_H4_SPIN_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores
15. src/components/proveedores a reposicion-corp (13/18) — hecho — 5881 líneas revisadas, 63 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `mx-auto h-4 w-4` / `h-3 w-3 mr-1` / `h-3.5 w-3.5 shrink-0 opacity-80` / `h-4 w-4 text-muted-foreground shrink-0` en íconos lucide; anchos `w-[n%]` / `w-24` / `w-28` / `w-36` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` son utilidades o clases globales sueltas; `TooltipProvider` no tiene estilos; ProveedorForm usa `flex justify-end gap-2 pt-2` una sola vez; Importar Lista usa `flex flex-wrap gap-2` una sola vez en este paso; Agregar productos de regla usa `input-filtro-unificado w-full uppercase` una sola vez; Reglas Descuentos usa `filtros-contenedor-tienda shrink-0 bg-card`, distinto de `FILTROS_CONTENEDOR_TIENDA_CARD_CLASS`; Px Competencia usa `flex w-full min-w-0 flex-col gap-0.5`, distinto de `FLEX_H_FULL_MIN_H_0_COL_GAP_05_CLASS`; Lista Precios usa `celda-datos min-w-0 overflow-hidden text-left`, distinto de `CELDA_MIN_W_0_OVERFLOW_HIDDEN_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores
16. src/components/reposicion-corp a shared (14/18) — hecho — 4949 líneas revisadas, 63 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-4 w-4 shrink-0 opacity-50` / `h-5 w-5` / `mx-auto h-4 w-4 text-primary-foreground` / `h-3.5 w-3.5` / `size-4` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` son utilidades o clases globales sueltas; AppModal usa keys CVA `sm`/`md`/`lg` que no son breakpoints; `flex justify-end gap-2` solo en NotificacionUrgenteCartel; `area-page-shell flex items-center justify-center` solo en LinkPublicoInvalido; `h-7 w-7 text-xs` es distinto de `H_7_W_7_CLASS`; el hex `#0072BB` de EnteroStepperInput pasó a `bg-primary`; las copias restantes de las constantes nuevas siguen en pasos posteriores
17. src/components/shared a stock (15/18) — hecho — 5895 líneas revisadas, 80 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-5 w-5` / `h-5 w-5 shrink-0` / `h-3 w-3` / `size-3.5` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` / `py-3` / `max-w-[56rem]` son utilidades o clases globales sueltas; TableEmptyState usa key CVA `sm` que no es breakpoint; PrintStock deja `--primary: #0072BB` en CSS de impresión; `celda-datos min-w-0 text-left` solo en ReposicionProveedorPrioritario; `pl-9 input-filtro-unificado w-full` solo en SelectorProductosCheckboxModal; `inline-flex items-center gap-2` solo en TablaCargandoFila; el hex `#0072bb` del alias local de SobreStock pasó a `INPUT_CANTIDAD_BORDE_MARCA_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores
18. src/components/stock a tienda (16/18) — hecho — 5479 líneas revisadas, 67 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-3.5 w-3.5` / `h-3.5 w-3.5 text-primary` / `h-3.5 w-3.5 text-destructive` en íconos lucide; el `ArrowRightLeft` de toolbar de Trans. Depósitos deja `h-4 w-4 shrink-0`; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` / `max-w-[56rem]` / `max-w-4xl` / `py-3` son utilidades o clases globales sueltas; Gestionar Catalogos no tiene classNames; `PRODUCTO_TIENDA_CAMPOS_GRID_CLASS` (`grid grid-cols-3 gap-3`) solo en ProductoTiendaCampos; `text-center align-middle` solo en TablaTransfDepositos; `align-middle text-center` solo en PxListasItemEnProducto; Agregar / Editar / Edicion Masiva / ProductoTiendaCampos / Gestionar Familias dejan Select sin `select-content-filtro`; `GESTIONAR_LIST_UL_CLASS` sigue en 50vh; las copias restantes de las constantes nuevas siguen en pasos posteriores
19. src/components/tienda a ventas (17/18) — hecho — 5308 líneas revisadas, 83 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-3.5 w-3.5` / `mx-auto h-4 w-4 text-primary-foreground` / `size-4` / `size-4 animate-spin` en íconos lucide; el `Tag` de Producto Propio deja `h-4 w-4 shrink-0`; Plus / Paperclip / Trash2 de Consulta Técnica dejan `h-4 w-4`; anchos `w-[n%]` / `w-16` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` / `max-w-md` son utilidades o clases globales sueltas; los primitivos `src/components/ui/*` conservan sus strings CVA; `button.tsx` usa la key CVA `sm` que no es breakpoint; Consulta Técnica conserva `.consulta-historial-item` / `.consulta-opcion-item` / `.consulta-composer`; `CALC_LITROS_FOOTER_*` solo en Calcular Lts; `w-16 text-center` solo en Vinculos Costo; `text-xs font-semibold uppercase text-foreground` solo en Px Tintométrico; `h-auto w-full justify-start whitespace-normal…` solo en Consulta Técnica; las copias restantes de las constantes nuevas siguen en pasos posteriores
20. src/components/ventas a whatsapp (18/18) — hecho — 3778 líneas revisadas, 56 estilos unificados, 0 clases o constantes borradas. Dudosos: `h-2.5 w-2.5` / `h-2.5 w-2.5 shrink-0` / `size-3.5` / `size-1.5` / `size-4 shrink-0` en íconos lucide; el `Plus` de Gestionar Titulares deja `size-4 shrink-0`; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` / `max-w-md` son utilidades o clases globales sueltas; el Tablero conserva `.finanzas-resumen-tarjeta` / `.tablero-grafico-filtro` y las barras `bg-primary` / `bg-accent2`; WhatsApp Prueba conserva el look documentado del chat; Seguimiento Fiscal usa `lg:grid-cols-2 lg:grid-rows-2` (quitarlo cambiaría el layout); `TH_CLASS`, `RECUADRO_PENDIENTE_CLASS` y `SELECT_TRIGGER_CELDA_CLASS` son alias locales de un archivo; `tablero-grafico-filtro w-full` solo en Participación; `tablero-grafico-filtro w-fit min-w-0 shrink-0` solo en pendientes del Tablero; Crear Editar Cobro deja Selects sin `select-content-filtro`; las copias restantes de las constantes nuevas siguen en el paso de `ui-classes.ts`
21. src/app/globals.css + src/lib/ui-classes.ts — hecho — 4735 líneas revisadas, 0 estilos unificados, 5 clases o constantes borradas. Dudosos: `.input-filtro-unificado` está definido dos veces; `--brand` / `--accent2` / `--action` se redefinen al final; el hex `#0072bb` / `#0072BB` de tokens, tablas y Balance queda como SSOT; `TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS` conserva `bg-[#0072BB]`; `BALANCE_MODAL_CELL_MIN_CLASS` y `CELDA_MIN_CLASS` valen `min-w-0`; `BALANCE_MODAL_TH_DERECHA_CLASS` y `TH_NUM_DERECHA_CLASS` valen `text-right whitespace-nowrap`; las copias literales restantes de constantes viven en pantallas de pasos ya cerrados

### 1. src/app/administrador a api (1/2)

- Estado: hecho
- Archivos: 60
- Líneas: 2361
- Líneas revisadas: 2361
- Estilos unificados: 3
- Clases o constantes borradas: 0
- Dudosos: varias páginas delegan `.area-page-shell` al PageClient; `RouteErrorSimple` y `RouteErrorCard` conviven en error.tsx; Pedido Reposición es placeholder; Cx Compra y reglas-descuentos redirigen; las copias restantes de `TEXT_SM_MUTED_CLASS`, `FLEX_GAP_2_CLASS` y `AREA_PAGE_SHELL_GRIS_CLASS` siguen en pasos posteriores; las rutas API de este paso no tienen estilos

Archivos:

- src/app/administrador/cobros-desc/cobros-cajas/error.tsx (19 líneas)
- src/app/administrador/cobros-desc/cobros-cajas/page.tsx (30 líneas)
- src/app/administrador/cobros-desc/cobros-cx-fina/error.tsx (23 líneas)
- src/app/administrador/cobros-desc/cobros-cx-fina/page.tsx (36 líneas)
- src/app/administrador/cobros-desc/descuentos/page.tsx (53 líneas)
- src/app/administrador/cobros-desc/formas-pago-presupuesto/page.tsx (6 líneas)
- src/app/administrador/cobros-desc/margen-contribucion/page.tsx (37 líneas)
- src/app/administrador/cobros-desc/ptos-vtas/error.tsx (23 líneas)
- src/app/administrador/cobros-desc/ptos-vtas/page.tsx (39 líneas)
- src/app/administrador/cobros-desc/seguimiento-fiscal/error.tsx (19 líneas)
- src/app/administrador/cobros-desc/seguimiento-fiscal/page.tsx (36 líneas)
- src/app/administrador/estadisticas/error.tsx (26 líneas)
- src/app/administrador/estadisticas/proyecciones/page.tsx (45 líneas)
- src/app/administrador/estadisticas/ventas/error.tsx (25 líneas)
- src/app/administrador/estadisticas/ventas/page.tsx (31 líneas)
- src/app/administrador/estadisticas/vtas-ptos-cobros/page.tsx (39 líneas)
- src/app/administrador/page.tsx (7 líneas)
- src/app/administrador/pedidos-a-fabrica/conf-reposicion/page.tsx (54 líneas)
- src/app/administrador/pedidos-a-fabrica/pedido-reposicion/page.tsx (24 líneas)
- src/app/administrador/pedidos-a-fabrica/pedidos-a-fabrica/page.tsx (39 líneas)
- src/app/administrador/productos/analisis-cat/page.tsx (29 líneas)
- src/app/administrador/productos/cx-compra/page.tsx (18 líneas)
- src/app/administrador/productos/lista-productos/page.tsx (74 líneas)
- src/app/administrador/productos/px-competencia/page.tsx (69 líneas)
- src/app/administrador/productos/px-listas/page.tsx (86 líneas)
- src/app/administrador/proveedores/analisis-cat-compra/page.tsx (47 líneas)
- src/app/administrador/proveedores/lista-prod-prov/page.tsx (35 líneas)
- src/app/administrador/proveedores/lista-prod-prov/reglas-descuentos/page.tsx (7 líneas)
- src/app/administrador/proveedores/proveedores/page.tsx (33 líneas)
- src/app/administrador/usuarios/sucursales/page.tsx (23 líneas)
- src/app/administrador/usuarios/usuarios/page.tsx (23 líneas)
- src/app/administrador/whatsapp/prueba/page.tsx (20 líneas)
- src/app/api/arca/constancia/route.ts (40 líneas)
- src/app/api/arca/health/route.ts (20 líneas)
- src/app/api/consulta-tecnica/adjuntos/route.ts (43 líneas)
- src/app/api/consulta-tecnica/mensajes/[id]/imagen/route.ts (28 líneas)
- src/app/api/envios/[id]/comprobante/route.ts (52 líneas)
- src/app/api/facturacion/comprobantes/[id]/detalle/route.ts (37 líneas)
- src/app/api/import-lista-precios/resumen-pdf/route.ts (40 líneas)
- src/app/api/import-lista-precios/route.ts (91 líneas)
- src/app/api/import-lista-precios/status/route.ts (17 líneas)
- src/app/api/mercadopago/webhook/route.ts (49 líneas)
- src/app/api/notificaciones/[id]/confirmar-stock/route.ts (71 líneas)
- src/app/api/notificaciones/[id]/leida/route.ts (34 líneas)
- src/app/api/notificaciones/[id]/reservar-stock/route.ts (71 líneas)
- src/app/api/notificaciones/route.ts (26 líneas)
- src/app/api/parse-lista-precios-pdf/route.ts (72 líneas)
- src/app/api/pedidos-historia/[pedidoHistoriaId]/detalle/route.ts (62 líneas)
- src/app/api/px-listas/exportar/route.ts (28 líneas)
- src/app/api/stock/ajustes/route.ts (27 líneas)
- src/app/api/stock/comprobantes/[id]/route.ts (36 líneas)
- src/app/api/stock/movimientos/route.ts (37 líneas)
- src/app/api/stock/transf-depositos/route.ts (45 líneas)
- src/app/api/stock/transf-depositos/saldos/route.ts (39 líneas)
- src/app/api/stock/transferencias/[id]/[accion]/route.ts (55 líneas)
- src/app/api/stock/transferencias/[id]/route.ts (56 líneas)
- src/app/api/stock/transferencias/route.ts (46 líneas)
- src/app/api/sync-competencia-precios/cancel/route.ts (14 líneas)
- src/app/api/sync-competencia-precios/route.ts (140 líneas)
- src/app/api/sync-competencia-precios/status/route.ts (10 líneas)

### 2. src/app/api a ventas (2/2)

- Estado: hecho
- Archivos: 53
- Líneas: 2156
- Líneas revisadas: 2156
- Estilos unificados: 3
- Clases o constantes borradas: 0
- Dudosos: compras-emitidas pone `.area-page-shell` solo si falla el listado; varias páginas delegan el cascarón al PageClient; el error de CC pública es UI propia; `global-error` repite el bloque de `RouteErrorCard` (`mt-2` + texto muted y `mt-4 flex-wrap` + `flex gap-2`), que queda para el paso de components; `clientes/error` reexporta `ventas/error`; hubs vacíos y redirects; el webhook de WhatsApp no tiene estilos

Archivos:

- src/app/api/whatsapp/webhook/route.ts (60 líneas)
- src/app/cc/[token]/error.tsx (25 líneas)
- src/app/cc/[token]/page.tsx (38 líneas)
- src/app/conductor/[token]/page.tsx (33 líneas)
- src/app/finanzas/balance/balance-iibb/page.tsx (29 líneas)
- src/app/finanzas/balance/balance-iva/page.tsx (39 líneas)
- src/app/finanzas/balance/balance-mensual/page.tsx (70 líneas)
- src/app/finanzas/balance/cx-fin-cobros/page.tsx (29 líneas)
- src/app/finanzas/balance/cx-merc-vend/page.tsx (30 líneas)
- src/app/finanzas/balance/gastos/page.tsx (98 líneas)
- src/app/finanzas/balance/page.tsx (19 líneas)
- src/app/finanzas/operaciones/comp-compras/page.tsx (53 líneas)
- src/app/finanzas/operaciones/venc-gastos/page.tsx (24 líneas)
- src/app/finanzas/page.tsx (7 líneas)
- src/app/finanzas/tesoreria/cajas/page.tsx (37 líneas)
- src/app/finanzas/tesoreria/flujo-de-fondos/page.tsx (201 líneas)
- src/app/finanzas/tesoreria/movimientos/page.tsx (18 líneas)
- src/app/global-error.tsx (79 líneas)
- src/app/ingresar/page.tsx (26 líneas)
- src/app/layout.tsx (65 líneas)
- src/app/marketing/base-multimedia/base-multimedia/page.tsx (31 líneas)
- src/app/marketing/base-multimedia/colores-marca/page.tsx (23 líneas)
- src/app/marketing/page.tsx (7 líneas)
- src/app/marketing/publicaciones/calendario/page.tsx (35 líneas)
- src/app/marketing/publicaciones/ideas-contenido/page.tsx (26 líneas)
- src/app/marketing/publicaciones/objetivos/page.tsx (35 líneas)
- src/app/page.tsx (7 líneas)
- src/app/ventas/clientes/cuentas-corrientes/page.tsx (39 líneas)
- src/app/ventas/clientes/error.tsx (3 líneas)
- src/app/ventas/clientes/lista-clientes/page.tsx (27 líneas)
- src/app/ventas/compras/compras-emitidas/error.tsx (25 líneas)
- src/app/ventas/compras/compras-emitidas/page.tsx (123 líneas)
- src/app/ventas/compras/compras-recepcionadas/page.tsx (71 líneas)
- src/app/ventas/compras/pedir-mercaderia/page.tsx (115 líneas)
- src/app/ventas/compras/tintometrico/page.tsx (24 líneas)
- src/app/ventas/envios/conductor/page.tsx (29 líneas)
- src/app/ventas/envios/error.tsx (25 líneas)
- src/app/ventas/envios/programados/page.tsx (41 líneas)
- src/app/ventas/herramientas/buscar-cod-imagen/page.tsx (28 líneas)
- src/app/ventas/herramientas/calculadora-lts/page.tsx (18 líneas)
- src/app/ventas/herramientas/disenar/page.tsx (28 líneas)
- src/app/ventas/page.tsx (32 líneas)
- src/app/ventas/stock/control-stock/page.tsx (97 líneas)
- src/app/ventas/stock/movimientos/error.tsx (26 líneas)
- src/app/ventas/stock/movimientos/page.tsx (15 líneas)
- src/app/ventas/stock/transf-depositos/page.tsx (20 líneas)
- src/app/ventas/ventas/comprobantes/page.tsx (36 líneas)
- src/app/ventas/ventas/consulta-tecnica/page.tsx (32 líneas)
- src/app/ventas/ventas/crear/page.tsx (72 líneas)
- src/app/ventas/ventas/error.tsx (26 líneas)
- src/app/ventas/ventas/presupuestos/page.tsx (35 líneas)
- src/app/ventas/ventas/px-sugeridos/page.tsx (7 líneas)
- src/app/ventas/ventas/px-tintometrico/page.tsx (18 líneas)

### 3. src/components/asistente-ia a envios (1/18)

- Estado: hecho
- Archivos: 16
- Líneas: 5925
- Líneas revisadas: 5925
- Estilos unificados: 18
- Clases o constantes borradas: 0
- Dudosos: Diseñar Colores repite listas radio/check en el mismo archivo; el textarea de Asistente IA no coincide con `TEXTAREA_CAMPO_CLASS`; `h-4 w-4` en íconos lucide; `Button` ya trae `h-10 px-4`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/asistente-ia/AsistenteIaBuscarColorImagenPageClient.tsx (370 líneas)
- src/components/asistente-ia/AsistenteIaDisenarColoresVista.tsx (694 líneas)
- src/components/asistente-ia/AsistenteIaFuncionTile.tsx (47 líneas)
- src/components/asistente-ia/AsistenteIaProcesoPaso.tsx (12 líneas)
- src/components/asistente-ia/CuentagotasImagenMuestra.tsx (323 líneas)
- src/components/asistente-ia/GestionarProdIaDisenoCatalogoNombreModal.tsx (474 líneas)
- src/components/asistente-ia/GestionarProdIaDisenoHubModal.tsx (128 líneas)
- src/components/asistente-ia/GestionarProdIaDisenoPrompModal.tsx (624 líneas)
- src/components/asistente-ia/GestionarProdIaDisenoPrompVarsModal.tsx (256 líneas)
- src/components/desc-promos/CrearEditarDescPromoModal.tsx (1114 líneas)
- src/components/desc-promos/DescPromoAgregarProductosModal.tsx (100 líneas)
- src/components/desc-promos/DescPromosPageClient.tsx (545 líneas)
- src/components/desc-promos/EliminarDescPromoModal.tsx (81 líneas)
- src/components/desc-promos/VerDescPromoModal.tsx (208 líneas)
- src/components/envios/CrearEditarClienteModal.tsx (749 líneas)
- src/components/envios/CrearEditarEnviosDireccionModal.tsx (200 líneas)

### 4. src/components/envios a estadisticas-productos (2/18)

- Estado: hecho
- Archivos: 21
- Líneas: 5964
- Líneas revisadas: 5964
- Estilos unificados: 37
- Clases o constantes borradas: 0
- Dudosos: el botón Entregado de Envios Programados usa `bg-emerald-600` y pasarlo a `primary` cambiaría el verde; `h-4 w-4` / `h-4 w-4 shrink-0` en íconos lucide; `h-full max-h-full min-w-0 flex-1 self-start` solo en EstVtasPageClient; la card de BarrasMensual suma `relative min-h-[22rem]`; Envios · Conductor usa el lienzo fijo `w-[24rem]`; EstVtasPageClient usa `FiltroMultiCheckboxLista`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/envios/CrearEnvioWizardModal.tsx (846 líneas)
- src/components/envios/EnviosConductorDireccionesModal.tsx (219 líneas)
- src/components/envios/EnviosConductorMapsButton.tsx (25 líneas)
- src/components/envios/EnviosConductorPageClient.tsx (347 líneas)
- src/components/envios/EnviosFechaHorarioCampos.tsx (187 líneas)
- src/components/envios/EnviosMapsLink.tsx (41 líneas)
- src/components/envios/EnviosPageClient.tsx (525 líneas)
- src/components/envios/EnviosPintorConsumidoresButton.tsx (36 líneas)
- src/components/envios/EnviosProyectoListadoLineas.tsx (30 líneas)
- src/components/envios/EnviosTelLink.tsx (26 líneas)
- src/components/envios/EnviosWizardPasos.tsx (56 líneas)
- src/components/envios/leerPdfComprobante.ts (25 líneas)
- src/components/envios/SeleccionarPintorModal.tsx (101 líneas)
- src/components/envios/VerEnvioModal.tsx (131 líneas)
- src/components/estadisticas-productos/EstVtasDesgloseClearBtn.tsx (21 líneas)
- src/components/estadisticas-productos/EstVtasFiltroTiempoSelect.tsx (35 líneas)
- src/components/estadisticas-productos/EstVtasGraficoBarrasMensual.tsx (605 líneas)
- src/components/estadisticas-productos/EstVtasGraficoTopProductos.tsx (195 líneas)
- src/components/estadisticas-productos/EstVtasGraficoVarianteBarras.tsx (678 líneas)
- src/components/estadisticas-productos/EstVtasOrdenBarrasSelect.tsx (44 líneas)
- src/components/estadisticas-productos/EstVtasPageClient.tsx (1791 líneas)

### 5. src/components/estadisticas-productos a facturacion (3/18)

- Estado: hecho
- Archivos: 15
- Líneas: 5736
- Líneas revisadas: 5736
- Estilos unificados: 77
- Clases o constantes borradas: 0
- Dudosos: `FacturaBusquedaAvanzadaModal` usa `h-[85vh]` sin `max-h-[85vh]`; la card de `EstVtasPtosCobrosGrafico` no coincide con `EST_VTAS_CARD_CLASS`; Vtas Ptos Cobros usa `FiltroMultiCheckboxLista`; `size-4` / `h-4 w-4` / `size-4 shrink-0` en íconos lucide; las copias locales de VarianteBarras y las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/estadisticas-productos/EstVtasPtosCobrosGrafico.tsx (412 líneas)
- src/components/estadisticas-productos/EstVtasPtosCobrosPageClient.tsx (870 líneas)
- src/components/estadisticas-productos/GestionarCatMontoVtasModal.tsx (308 líneas)
- src/components/estadisticas-productos/GestionarDiasFeriadosProyeccionModal.tsx (310 líneas)
- src/components/estadisticas-productos/GestionarEstPorProdColoresModal.tsx (316 líneas)
- src/components/estadisticas-productos/GestionarEstPorProdPresentacionModal.tsx (664 líneas)
- src/components/estadisticas-productos/GestionarEstPorProdUnPresentacionModal.tsx (380 líneas)
- src/components/facturacion/FacturaBusquedaAvanzadaModal.tsx (324 líneas)
- src/components/facturacion/FacturaClienteAsociadosDetalle.tsx (65 líneas)
- src/components/facturacion/FacturaClienteProyectosDetalle.tsx (117 líneas)
- src/components/facturacion/FacturaClientesListaPageClient.tsx (531 líneas)
- src/components/facturacion/FacturaClienteTypeahead.tsx (195 líneas)
- src/components/facturacion/FacturaClienteTypeaheadLista.tsx (151 líneas)
- src/components/facturacion/FacturaCobroDetalleModal.tsx (288 líneas)
- src/components/facturacion/FacturaComprobanteCobrosModal.tsx (805 líneas)

### 6. src/components/facturacion (4/18)

- Estado: hecho
- Archivos: 10
- Líneas: 5877
- Líneas revisadas: 5877
- Estilos unificados: 57
- Clases o constantes borradas: 0
- Dudosos: `size-4` / `h-4 w-4` / `size-4 shrink-0` / `h-4 w-4 shrink-0` / `size-5 shrink-0` / `h-3 w-3 shrink-0` en íconos lucide; `BOTON_ACCION_CLASS` y `BOTON_GENERAR_CLASS` se parecen pero no son iguales; `FacturaDescuentoModal` usa `h-[calc(100dvh-2rem)]` y la guía describe `h-[85vh]`; el botón de calendario de Crear no coincide con `BTN_CALENDARIO_CAMPO_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/facturacion/FacturaComprobanteDetalleModal.tsx (275 líneas)
- src/components/facturacion/FacturaComprobantePdfAccionModal.tsx (179 líneas)
- src/components/facturacion/FacturaCrearLineasBlock.tsx (1171 líneas)
- src/components/facturacion/FacturaCrearPageClient.tsx (1213 líneas)
- src/components/facturacion/FacturaCuentaCorrientePageClient.tsx (1332 líneas)
- src/components/facturacion/FacturaDescuentoModal.tsx (778 líneas)
- src/components/facturacion/FacturaFechaAcreditacionCampo.tsx (83 líneas)
- src/components/facturacion/FacturaGenerarComprobanteModal.tsx (707 líneas)
- src/components/facturacion/FacturaIndicadoresComprobantesPie.tsx (51 líneas)
- src/components/facturacion/FacturaLineaComentarioModal.tsx (88 líneas)

### 7. src/components/facturacion a finanzas (5/18)

- Estado: hecho
- Archivos: 26
- Líneas: 5909
- Líneas revisadas: 5909
- Estilos unificados: 83
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `size-3.5` / `size-3.5 shrink-0` / `size-5 shrink-0` / `h-3.5 w-3.5 shrink-0` / `mx-auto h-4 w-4 shrink-0 text-primary-foreground` en íconos lucide; `FacturaPxSugeridosModal` usa `h-[85vh] max-w-5xl` y `MODAL_H_85VH_CLASS` es `h-[85vh] max-h-[85vh]`; el recuadro de valor calculado tintométrico usa `border-border`; el historial de Balance usa `text-black`; el hex `#0072BB` queda en Balance mensual; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` es utilidad suelta; el título de pago CC suma `shrink-0` respecto de `FACTURA_COBRO_TITULO_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/facturacion/FacturaListadoPageClient.tsx (1305 líneas)
- src/components/facturacion/FacturaMovimientosVentaModal.tsx (684 líneas)
- src/components/facturacion/FacturaPagoCuentaCorrienteModal.tsx (383 líneas)
- src/components/facturacion/FacturaPrioridadOfertaModal.tsx (154 líneas)
- src/components/facturacion/FacturaProductoBusquedaLista.tsx (180 líneas)
- src/components/facturacion/FacturaProductoStockCelda.tsx (42 líneas)
- src/components/facturacion/FacturaProductoStockModal.tsx (237 líneas)
- src/components/facturacion/FacturaPxSugeridosModal.tsx (75 líneas)
- src/components/facturacion/FacturaRemitoPieTotales.tsx (48 líneas)
- src/components/facturacion/FacturaSaldoClienteModal.tsx (61 líneas)
- src/components/facturacion/FacturaTintometricoModal.tsx (245 líneas)
- src/components/facturacion/SelectorPasosFormaPagoCobro.tsx (231 líneas)
- src/components/FilterBar.tsx (169 líneas)
- src/components/finanzas/ActualizarMontoCajaTesoreriaModal.tsx (135 líneas)
- src/components/finanzas/AjustarSaldoBalIvaModal.tsx (161 líneas)
- src/components/finanzas/AjusteSaldoLibroControl.tsx (141 líneas)
- src/components/finanzas/BalanceMensualDetalleModalCascaron.tsx (55 líneas)
- src/components/finanzas/BalanceMensualDetallePorRubroModal.tsx (265 líneas)
- src/components/finanzas/BalanceMensualDetalleResultadoModal.tsx (99 líneas)
- src/components/finanzas/BalanceMensualDetalleVentasModal.tsx (107 líneas)
- src/components/finanzas/BalanceMensualGastoHistoricoModal.tsx (428 líneas)
- src/components/finanzas/CajaTesoreriaCamposForm.tsx (214 líneas)
- src/components/finanzas/CalculoCxTotalFinAnaCosFinaModal.tsx (93 líneas)
- src/components/finanzas/CeldaVerComprobante.tsx (45 líneas)
- src/components/finanzas/ChequesEmitidosCajaTesoreriaModal.tsx (269 líneas)
- src/components/finanzas/ControlComprobantesPageClient.tsx (83 líneas)

### 8. src/components/finanzas (6/18)

- Estado: hecho
- Archivos: 18
- Líneas: 5833
- Líneas revisadas: 5833
- Estilos unificados: 39
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `size-4 shrink-0` / `h-4 w-4 shrink-0 animate-spin` en íconos lucide; `max-w-md` / `max-w-lg` / `truncate` / `flex-1` / `select-content-filtro` / `area-page-shell` / `input-filtro-unificado` / `celda-datos` son utilidades o clases globales sueltas; Flujo De Fondo usa `h-[85vh] max-w-[min(72rem,calc(100%-2rem))]` y `MODAL_H_85VH_CLASS` suma `max-h-[85vh]`; el hex `#0072BB` / `#a9d6f1` / `#063652` queda en Balance mensual; Gastos usa `FiltroMultiCheckboxLista`; el título de Editar Caja suma `text-center` respecto de `TEXT_SM_FONT_SEMIBOLD_UPPER_LEADING_SNUG_FOREGROUND_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/finanzas/CrearEditarFinBalCatalogoItemModal.tsx (240 líneas)
- src/components/finanzas/CrearEditarFinBalGastoFinalModal.tsx (676 líneas)
- src/components/finanzas/DetalleMovimientoTesoreriaCuerpo.tsx (83 líneas)
- src/components/finanzas/EditarCajaTesoreriaModal.tsx (227 líneas)
- src/components/finanzas/EditarFinAnaCosFinaModal.tsx (199 líneas)
- src/components/finanzas/EliminarCajaTesoreriaModal.tsx (93 líneas)
- src/components/finanzas/EliminarFinBalCatalogoItemModal.tsx (124 líneas)
- src/components/finanzas/EliminarFinBalGastoFinalModal.tsx (91 líneas)
- src/components/finanzas/EliminarFinBalGastoMensualModal.tsx (80 líneas)
- src/components/finanzas/FiltrosFinBalCx.tsx (207 líneas)
- src/components/finanzas/FinAnaCosFinaPageClient.tsx (339 líneas)
- src/components/finanzas/FinAnaMargenContribucionPageClient.tsx (709 líneas)
- src/components/finanzas/FinanzasBalanceGastosPageClient.tsx (604 líneas)
- src/components/finanzas/FinanzasBalanceMensualPageClient.tsx (886 líneas)
- src/components/finanzas/FinanzasTesoreriaMovimientosPageClient.tsx (562 líneas)
- src/components/finanzas/FinanzasTesoreriaPageClient.tsx (347 líneas)
- src/components/finanzas/FinanzasVencimientosGastosPageClient.tsx (66 líneas)
- src/components/finanzas/FinanzasVencPorFechaPageClient.tsx (300 líneas)

### 9. src/components/finanzas (7/18)

- Estado: hecho
- Archivos: 14
- Líneas: 5953
- Líneas revisadas: 5953
- Estilos unificados: 64
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `size-4` / `size-4 shrink-0` / `h-4 w-4 shrink-0` / `h-5 w-5 animate-spin shrink-0` / `h-4 w-4 shrink-0 text-primary` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `input-filtro-unificado` / `celda-datos` / `contenedor-tabla-gestion--pie-fijo-scroll` / `contenedor-tabla-gestion--pie-fijo-pie` son utilidades o clases globales sueltas; el total de Cx Merc. Vend. suma `celda-numero` respecto de `CELDA_DERECHA_FONT_BOLD_TABULAR_CLASS`; Gestionar Venc. y Tipo Caja dejan Select sin `select-content-filtro`; el hex de Balance mensual no aparece en IVA / IIBB; `flex w-full flex-col gap-1` solo en Gasto Eventual; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/finanzas/FinBalBalanceIibbPageClient.tsx (474 líneas)
- src/components/finanzas/FinBalBalanceIvaPageClient.tsx (582 líneas)
- src/components/finanzas/FinBalCxFinCobrosPageClient.tsx (177 líneas)
- src/components/finanzas/FinBalCxMercVendPageClient.tsx (220 líneas)
- src/components/finanzas/FinBalGastosCatalogoPageClient.tsx (828 líneas)
- src/components/finanzas/GastoUnicoBalanceModal.tsx (535 líneas)
- src/components/finanzas/GestionarCategoriasMargenContribucionModal.tsx (452 líneas)
- src/components/finanzas/GestionarCuotasFinAnaCosFinaModal.tsx (334 líneas)
- src/components/finanzas/GestionarGlobalPtoVtasModal.tsx (456 líneas)
- src/components/finanzas/GestionarMarcasFinAnaCosFinaModal.tsx (342 líneas)
- src/components/finanzas/GestionarMetodosFinAnaCosFinaModal.tsx (304 líneas)
- src/components/finanzas/GestionarPagosFinAnaCosFinaModal.tsx (667 líneas)
- src/components/finanzas/GestionarTesoreriaTipoCajaModal.tsx (379 líneas)
- src/components/finanzas/GestionarVencimientosProveedorModal.tsx (203 líneas)

### 10. src/components/finanzas a import (8/18)

- Estado: hecho
- Archivos: 22
- Líneas: 5748
- Líneas revisadas: 5748
- Estilos unificados: 81
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `size-3.5` / `size-5 shrink-0` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `input-filtro-unificado` / `celda-datos` / `contenedor-tabla-gestion--pie-fijo-scroll` son utilidades o clases globales sueltas; `max-w-md` / `max-w-lg` / `truncate` / `text-muted-foreground` / `font-medium` son utilidades sueltas; Pago CC usa `sm:grid-cols-4` (quitarlo cambiaría el layout bajo `sm`); el textarea de Transferencia no coincide con `TEXTAREA_CAMPO_CLASS`; Transferencia deja Select destino sin `select-content-filtro`; Comp. Compras deja Selects de plazo sin `select-content-filtro`; Gastos usa `<table>` nativo (excepción documentada); el hex `#0072bb` del Check de IMP. CHEQUE está documentado; `celda-datos celda-mono` solo en Control Comprobantes; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/finanzas/GestionCxYFormulasMargenContribucionModal.tsx (133 líneas)
- src/components/finanzas/GraficoMcVsPorcUtilidad.tsx (478 líneas)
- src/components/finanzas/IvaDiscriminaCargaMesModal.tsx (99 líneas)
- src/components/finanzas/NuevaCajaTesoreriaModal.tsx (141 líneas)
- src/components/finanzas/PagoCuentaCorrienteProveedoresModal.tsx (633 líneas)
- src/components/finanzas/PagoIvaBalIvaModal.tsx (173 líneas)
- src/components/finanzas/RegistrarMontoPagoFinBalGastoMensualModal.tsx (271 líneas)
- src/components/finanzas/RelacionObjetivoBalIvaModal.tsx (101 líneas)
- src/components/finanzas/ResumenAcreditacionCajaModal.tsx (199 líneas)
- src/components/finanzas/SelectDiscriminaIva.tsx (49 líneas)
- src/components/finanzas/TablaControlComprobantes.tsx (707 líneas)
- src/components/finanzas/TablaFinAnaCosFina.tsx (174 líneas)
- src/components/finanzas/TablaFinAnaMargenContribucion.tsx (466 líneas)
- src/components/finanzas/TablaFinAnaMcResumenFormasPago.tsx (519 líneas)
- src/components/finanzas/TablaFlujoDeFondo.tsx (313 líneas)
- src/components/finanzas/TablaGastos.tsx (279 líneas)
- src/components/finanzas/TablaResumenCxMercVend.tsx (113 líneas)
- src/components/finanzas/TablaTesoreriaCajas.tsx (385 líneas)
- src/components/finanzas/TablaVencimientosGastosNoMercaderia.tsx (94 líneas)
- src/components/finanzas/TransferenciaCajaTesoreriaModal.tsx (220 líneas)
- src/components/finanzas/VerFinBalGastoFinalModal.tsx (55 líneas)
- src/components/import/ImportResultContext.tsx (146 líneas)

### 11. src/components/ingreso a marketing (9/18)

- Estado: hecho
- Archivos: 28
- Líneas: 5833
- Líneas revisadas: 5833
- Estilos unificados: 57
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-5 w-5 shrink-0` / `size-4` / `size-4 shrink-0` / `size-3.5` / `size-3.5 shrink-0` / `size-5 shrink-0` / `size-3` en íconos lucide; `max-w-lg` / `max-w-2xl` / `w-full` / `text-center` / `shrink-0` / `select-content-filtro` son utilidades o clases globales sueltas; Ingreso conserva el look documentado (`bg-primary`, `w-[24rem]`, tarjeta local); AppShell usa `flex h-screen overflow-hidden`, distinto de `.area-page-shell`; Sidebar y AppShell tienen cascarones `sidebar-container` distintos entre sí; Ideas Marketing es finder sin FilterBar (documentado); `h-9` en Idea Detalle no coincide con `H_9_MIN_MAX_CLASS`; `h-10 w-full gap-2` en Publicaciones Del Día no coincide con `BTN_H10_W_FULL_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/ingreso/IngresarPageClient.tsx (297 líneas)
- src/components/layout/AdministracionAccordionNav.tsx (156 líneas)
- src/components/layout/AppShell.tsx (59 líneas)
- src/components/layout/ImportStatusIndicator.tsx (83 líneas)
- src/components/layout/Sidebar.tsx (437 líneas)
- src/components/layout/SidebarModulosRecuadro.tsx (200 líneas)
- src/components/layout/SidebarNavVacio.tsx (8 líneas)
- src/components/marketing/CrearEditarMktColorMarcaModal.tsx (183 líneas)
- src/components/marketing/CrearEditarMktContenidoUrlDriveModal.tsx (186 líneas)
- src/components/marketing/CrearEditarMktIdeaDetalleModal.tsx (144 líneas)
- src/components/marketing/CrearEditarMktIdeaSeccionModal.tsx (127 líneas)
- src/components/marketing/CrearEditarMktPublicacionModal.tsx (365 líneas)
- src/components/marketing/EliminarMktIdeaModal.tsx (91 líneas)
- src/components/marketing/EliminarMktPublicacionModal.tsx (77 líneas)
- src/components/marketing/GestionarMktCatalogoNombreModal.tsx (374 líneas)
- src/components/marketing/GestionarMktContenidoDriveTipoModal.tsx (297 líneas)
- src/components/marketing/MarketingBaseMultimediaPageClient.tsx (347 líneas)
- src/components/marketing/MarketingCalendarioPageClient.tsx (247 líneas)
- src/components/marketing/MarketingColoresMarcaPageClient.tsx (285 líneas)
- src/components/marketing/MarketingIdeasPageClient.tsx (243 líneas)
- src/components/marketing/MarketingObjetivosPageClient.tsx (516 líneas)
- src/components/marketing/MktCalendarioPublicacionesGrid.tsx (300 líneas)
- src/components/marketing/MktMultiSelectCatalogo.tsx (145 líneas)
- src/components/marketing/MktPublicacionesCuadroMando.tsx (283 líneas)
- src/components/marketing/MktPublicacionesDiaModal.tsx (149 líneas)
- src/components/marketing/MktRedSocialIcon.tsx (118 líneas)
- src/components/marketing/VerMktIdeaDetalleModal.tsx (65 líneas)
- src/components/marketing/VerMktIdeaSeccionModal.tsx (51 líneas)

### 12. src/components/pedido-a-fabrica a pedidos (10/18)

- Estado: hecho
- Archivos: 17
- Líneas: 5031
- Líneas revisadas: 5031
- Estilos unificados: 59
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-4 w-4 animate-spin` / `h-5 w-5 shrink-0 animate-spin text-muted-foreground` / `h-5 w-5 shrink-0 text-destructive` / `h-10 w-10 shrink-0 text-destructive` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `min-w-0` / `w-full` / `text-center` / `shrink-0` / `card-tabla-envoltorio` son utilidades o clases globales sueltas; `AgregarTintometricoModal` usa `h-[85vh]` sin `max-h-[85vh]`; Detalle Sucursales usa `contenedor-tabla-gestion no-scroll-x min-h-0` sin `flex-1`; el hex `#0072BB` de Configurar Reposición pasó a `bg-primary`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/pedido-a-fabrica/DetalleSucursalesPedidoAFabricaModal.tsx (193 líneas)
- src/components/pedido-a-fabrica/InfoPromedioPedidoAFabricaModal.tsx (211 líneas)
- src/components/pedido-a-fabrica/PedidoAFabricaPageClient.tsx (813 líneas)
- src/components/pedido-a-fabrica/TablaPedidoAFabrica.tsx (534 líneas)
- src/components/pedidos/AgregarProductosModal.tsx (202 líneas)
- src/components/pedidos/AgregarTintometricoModal.tsx (301 líneas)
- src/components/pedidos/BorrarReposicionPedirModal.tsx (76 líneas)
- src/components/pedidos/CantPedirMercaderiaModal.tsx (281 líneas)
- src/components/pedidos/ComprasPageClient.tsx (264 líneas)
- src/components/pedidos/ConfigurarReposicionModal.tsx (78 líneas)
- src/components/pedidos/FiltrosCompras.tsx (154 líneas)
- src/components/pedidos/FiltrosHistorialPedidos.tsx (210 líneas)
- src/components/pedidos/FiltrosPedidoUrgente.tsx (263 líneas)
- src/components/pedidos/GenerarPedidoToolbarButton.tsx (664 líneas)
- src/components/pedidos/HistorialPedidosPageClient.tsx (333 líneas)
- src/components/pedidos/NuevoItemTintometricoModal.tsx (370 líneas)
- src/components/pedidos/PedidoHistoriaBorrarConfirmModal.tsx (84 líneas)

### 13. src/components/pedidos a proveedores (11/18)

- Estado: hecho
- Archivos: 22
- Líneas: 5765
- Líneas revisadas: 5765
- Estilos unificados: 78
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-4 w-4 shrink-0 animate-spin` / `h-4 w-4 shrink-0 animate-spin text-primary` / `h-4 w-4 mr-1` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `min-w-0` / `w-full` / `text-center` / `shrink-0` son utilidades o clases globales sueltas; Pedido Historia Lectura usa `sm:grid-cols-6` (quitarlo cambiaría el layout bajo `sm`); `ConfiguracionCompetidorModal` usa `flex flex-col gap-4 max-h-[70vh] overflow-y-auto pr-1`, distinto de `GESTIONAR_LIST_UL_CLASS`; el hex `#0072bb` del alias local de Pedido Historia Detalle pasó a `INPUT_CANTIDAD_BORDE_MARCA_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/pedidos/PedidoHistoriaDetalleModal.tsx (1436 líneas)
- src/components/pedidos/PedidoHistoriaLecturaModal.tsx (315 líneas)
- src/components/pedidos/PedidoTintometricoPageClient.tsx (407 líneas)
- src/components/pedidos/PedirMercaderiaPageClient.tsx (304 líneas)
- src/components/pedidos/PosicionIvaComparacionAutoRefresh.tsx (16 líneas)
- src/components/pedidos/ReposicionConfigForm.tsx (569 líneas)
- src/components/pedidos/SeleccionarBaseTintometricaModal.tsx (135 líneas)
- src/components/pedidos/SelectorProductosReposicionModal.tsx (123 líneas)
- src/components/pedidos/TablaPedidoUrgente.tsx (34 líneas)
- src/components/pedidos/TablaPedirMercaderia.tsx (307 líneas)
- src/components/precios-competencia/AgregarProveedorUrlCompetenciaModal.tsx (89 líneas)
- src/components/precios-competencia/AltaCompetidorModal.tsx (111 líneas)
- src/components/precios-competencia/AsociarUrlsCompetenciaModal.tsx (575 líneas)
- src/components/precios-competencia/CompetenciaExtraccionReglasEditor.tsx (174 líneas)
- src/components/precios-competencia/CompetenciaSyncProgresoBanner.tsx (40 líneas)
- src/components/precios-competencia/CompetidorProveedorNombrePaginaFields.tsx (122 líneas)
- src/components/precios-competencia/ConfiguracionCompetidorModal.tsx (142 líneas)
- src/components/precios-competencia/GestionCompetidoresModal.tsx (152 líneas)
- src/components/precios-competencia/RelevamientoUltimoMensaje.tsx (92 líneas)
- src/components/precios-competencia/SincronizarCompetenciaModal.tsx (237 líneas)
- src/components/proveedores/analisis-cat/AgregarFamiliaAnalisisCatModal.tsx (136 líneas)
- src/components/proveedores/analisis-cat/AgregarItemCompraAnalisisCatModal.tsx (249 líneas)

### 14. src/components/proveedores (12/18)

- Estado: hecho
- Archivos: 18
- Líneas: 5939
- Líneas revisadas: 5939
- Estilos unificados: 56
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-4 w-4 animate-spin shrink-0` / `h-3 w-3 text-primary` / `size-3.5 shrink-0 text-primary` / `size-3.5 shrink-0 text-destructive` / `!size-6 !p-0 text-primary` en íconos lucide; anchos `w-[n%]` / `w-24` / `w-32` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` son utilidades o clases globales sueltas; Nuevo Ítem Compra usa `h-12 w-full border-primary` una sola vez; `FORM_GRID_*` son alias locales de un archivo; Detalle Cálculo usa `flex flex-col gap-3 text-sm text-foreground`, distinto de `FLEX_COL_GAP_3_CLASS`; Convertir PDF usa `h-4 w-4 animate-spin shrink-0`, distinto de `LOADER_H4_SPIN_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/proveedores/analisis-cat/AnalisisCatClient.tsx (1657 líneas)
- src/components/proveedores/analisis-cat/DetalleCalculoFamiliaAnalisisCatModal.tsx (156 líneas)
- src/components/proveedores/analisis-cat/NuevaCombinacionAnalisisCatModal.tsx (233 líneas)
- src/components/proveedores/analisis-cat/NuevoItemCompraAnalisisCatModal.tsx (53 líneas)
- src/components/proveedores/analisis-cat/PrioridadEstrategicaAnalisisCatModal.tsx (79 líneas)
- src/components/proveedores/analisis-cat/PxCompetenciaReferenciaModal.tsx (157 líneas)
- src/components/proveedores/ConvertirPdfListaPreciosModal.tsx (1078 líneas)
- src/components/proveedores/CotizacionUsdListaPreciosControl.tsx (150 líneas)
- src/components/proveedores/CrearEditarReglaDescEspecialModal.tsx (451 líneas)
- src/components/proveedores/CrearEditarReglaDescuentoListaPrecioModal.tsx (247 líneas)
- src/components/proveedores/CrearProductoListaPreciosModal.tsx (233 líneas)
- src/components/proveedores/CrearProveedorModal.tsx (42 líneas)
- src/components/proveedores/DescuentosAplicadosListaPreciosModal.tsx (600 líneas)
- src/components/proveedores/DescuentosListaPreciosCelda.tsx (44 líneas)
- src/components/proveedores/EdicionMasivaListaPreciosModal.tsx (498 líneas)
- src/components/proveedores/EliminarListaPrecioModal.tsx (82 líneas)
- src/components/proveedores/EliminarReglaDescEspecialModal.tsx (79 líneas)
- src/components/proveedores/EliminarReglaDescuentoListaPrecioModal.tsx (100 líneas)

### 15. src/components/proveedores a reposicion-corp (13/18)

- Estado: hecho
- Archivos: 21
- Líneas: 5881
- Líneas revisadas: 5881
- Estilos unificados: 63
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `mx-auto h-4 w-4` / `h-3 w-3 mr-1` / `h-3.5 w-3.5 shrink-0 opacity-80` / `h-4 w-4 text-muted-foreground shrink-0` en íconos lucide; anchos `w-[n%]` / `w-24` / `w-28` / `w-36` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` son utilidades o clases globales sueltas; `TooltipProvider` no tiene estilos; ProveedorForm usa `flex justify-end gap-2 pt-2` una sola vez; Importar Lista usa `flex flex-wrap gap-2` una sola vez en este paso; Agregar productos de regla usa `input-filtro-unificado w-full uppercase` una sola vez; Reglas Descuentos usa `filtros-contenedor-tienda shrink-0 bg-card`, distinto de `FILTROS_CONTENEDOR_TIENDA_CARD_CLASS`; Px Competencia usa `flex w-full min-w-0 flex-col gap-0.5`, distinto de `FLEX_H_FULL_MIN_H_0_COL_GAP_05_CLASS`; Lista Precios usa `celda-datos min-w-0 overflow-hidden text-left`, distinto de `CELDA_MIN_W_0_OVERFLOW_HIDDEN_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/proveedores/ImportarListaPreciosModal.tsx (401 líneas)
- src/components/proveedores/ListaPreciosPageClient.tsx (119 líneas)
- src/components/proveedores/ListaPreciosTablaConFiltros.tsx (618 líneas)
- src/components/proveedores/ProveedorForm.tsx (452 líneas)
- src/components/proveedores/ProveedorModal.tsx (106 líneas)
- src/components/proveedores/ReglaDescEspecialAgregarProductosModal.tsx (145 líneas)
- src/components/proveedores/ReglaDescuentoItemListaPreciosModal.tsx (113 líneas)
- src/components/proveedores/ReglasDescEspecificasListaPreciosPanel.tsx (260 líneas)
- src/components/proveedores/ReglasDescuentosListaPrecioModal.tsx (488 líneas)
- src/components/proveedores/SugeridosTablaConFiltros.tsx (322 líneas)
- src/components/proveedores/TablaProveedoresLista.tsx (196 líneas)
- src/components/providers/TooltipProvider.tsx (11 líneas)
- src/components/px-competencia/AgregarProductoComparacionModal.tsx (145 líneas)
- src/components/px-competencia/FiltrosPxCompetencia.tsx (202 líneas)
- src/components/px-competencia/PxCompetenciaDetalleFilas.tsx (146 líneas)
- src/components/px-competencia/PxCompetenciaPageClient.tsx (160 líneas)
- src/components/px-competencia/TablaPxCompetencia.tsx (307 líneas)
- src/components/px-listas-precios/FiltrosPxListasPrecios.tsx (310 líneas)
- src/components/px-listas-precios/PxListasPreciosPageClient.tsx (477 líneas)
- src/components/px-listas-precios/TablaPxListasPrecios.tsx (746 líneas)
- src/components/reposicion-corp/FiltrosReposicionCorp.tsx (157 líneas)

### 16. src/components/reposicion-corp a shared (14/18)

- Estado: hecho
- Archivos: 40
- Líneas: 4949
- Líneas revisadas: 4949
- Estilos unificados: 63
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-4 w-4 shrink-0 opacity-50` / `h-5 w-5` / `mx-auto h-4 w-4 text-primary-foreground` / `h-3.5 w-3.5` / `size-4` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` son utilidades o clases globales sueltas; AppModal usa keys CVA `sm`/`md`/`lg` que no son breakpoints; `flex justify-end gap-2` solo en NotificacionUrgenteCartel; `area-page-shell flex items-center justify-center` solo en LinkPublicoInvalido; `h-7 w-7 text-xs` es distinto de `H_7_W_7_CLASS`; el hex `#0072BB` de EnteroStepperInput pasó a `bg-primary`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/reposicion-corp/ReposicionCorpPageClient.tsx (231 líneas)
- src/components/shared/AppModal.tsx (180 líneas)
- src/components/shared/catalogo-finder/CatalogoFinderColumn.tsx (130 líneas)
- src/components/shared/catalogo-finder/CatalogoFinderEmpty.tsx (13 líneas)
- src/components/shared/catalogo-finder/CatalogoFinderRow.tsx (357 líneas)
- src/components/shared/CeldaDifPct.tsx (21 líneas)
- src/components/shared/ClassicFilteredTableLayout.tsx (115 líneas)
- src/components/shared/ClassicPageHeader.tsx (13 líneas)
- src/components/shared/CodColorTintometricoInput.tsx (73 líneas)
- src/components/shared/ColgroupAnchosPct.tsx (10 líneas)
- src/components/shared/EnteroStepperInput.tsx (269 líneas)
- src/components/shared/FiltroBusquedaInput.tsx (76 líneas)
- src/components/shared/FiltroCatalogo.tsx (64 líneas)
- src/components/shared/FiltroMultiCheckboxLista.tsx (95 líneas)
- src/components/shared/FiltroMultiSelect.tsx (222 líneas)
- src/components/shared/FiltroRangoFechasCalendarioModal.tsx (233 líneas)
- src/components/shared/GestionarListaBusquedaBar.tsx (59 líneas)
- src/components/shared/GestionarListaFilaAcciones.tsx (49 líneas)
- src/components/shared/HeaderAccionesMenu.tsx (155 líneas)
- src/components/shared/InputNombreMayusculas.tsx (28 líneas)
- src/components/shared/LineaLecturaModal.tsx (20 líneas)
- src/components/shared/LinkPublicoInvalido.tsx (7 líneas)
- src/components/shared/MensajeProceso.tsx (121 líneas)
- src/components/shared/ModalFeedbackRegion.tsx (61 líneas)
- src/components/shared/ModalFormRow.tsx (24 líneas)
- src/components/shared/ModalMicroLabel.tsx (38 líneas)
- src/components/shared/ModalSeccionLectura.tsx (18 líneas)
- src/components/shared/ModalSiNoChoice.tsx (41 líneas)
- src/components/shared/ModalTablaConFiltros.tsx (682 líneas)
- src/components/shared/MontoArInput.tsx (188 líneas)
- src/components/shared/NotificacionesHeaderButton.tsx (318 líneas)
- src/components/shared/NotificacionesModal.tsx (221 líneas)
- src/components/shared/NotificacionUrgenteCartel.tsx (77 líneas)
- src/components/shared/NumeroComprobanteBloquesInput.tsx (93 líneas)
- src/components/shared/PageSectionHeader.tsx (98 líneas)
- src/components/shared/PaginacionBarra.tsx (128 líneas)
- src/components/shared/PaginacionClient.tsx (28 líneas)
- src/components/shared/PaginacionTabla.tsx (45 líneas)
- src/components/shared/PieMostrandoPaginacionClient.tsx (39 líneas)
- src/components/shared/PorcentajeCentInput.tsx (309 líneas)

### 17. src/components/shared a stock (15/18)

- Estado: hecho
- Archivos: 29
- Líneas: 5895
- Líneas revisadas: 5895
- Estilos unificados: 80
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-5 w-5` / `h-5 w-5 shrink-0` / `h-3 w-3` / `size-3.5` en íconos lucide; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` / `py-3` / `max-w-[56rem]` son utilidades o clases globales sueltas; TableEmptyState usa key CVA `sm` que no es breakpoint; PrintStock deja `--primary: #0072BB` en CSS de impresión; `celda-datos min-w-0 text-left` solo en ReposicionProveedorPrioritario; `pl-9 input-filtro-unificado w-full` solo en SelectorProductosCheckboxModal; `inline-flex items-center gap-2` solo en TablaCargandoFila; el hex `#0072bb` del alias local de SobreStock pasó a `INPUT_CANTIDAD_BORDE_MARCA_CLASS`; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/shared/PorcentajeEnteroMaskInput.tsx (275 líneas)
- src/components/shared/ProcesoPaso.tsx (72 líneas)
- src/components/shared/PxListaEnteroInput.tsx (124 líneas)
- src/components/shared/ReposicionProveedorPrioritarioModal.tsx (215 líneas)
- src/components/shared/RouteErrorCard.tsx (73 líneas)
- src/components/shared/RouteErrorSimple.tsx (27 líneas)
- src/components/shared/SelectorProductosCheckboxModal.tsx (217 líneas)
- src/components/shared/SelectSearchInput.tsx (57 líneas)
- src/components/shared/SidebarAreaSwitcher.tsx (182 líneas)
- src/components/shared/SobreStockReposicionAdvertenciaModal.tsx (387 líneas)
- src/components/shared/TablaCargandoFila.tsx (24 líneas)
- src/components/shared/TablaCeldaTextoCompleto.tsx (118 líneas)
- src/components/shared/TablaControlItem.tsx (102 líneas)
- src/components/shared/TablaListaPreciosVacioFila.tsx (48 líneas)
- src/components/shared/TablaSubencabezadoSeccionRow.tsx (51 líneas)
- src/components/shared/TableEmptyState.tsx (104 líneas)
- src/components/shared/ToolbarActionButton.tsx (120 líneas)
- src/components/stock/ConfirmarStockNotificacionModal.tsx (395 líneas)
- src/components/stock/CrearTransferenciaModal.tsx (264 líneas)
- src/components/stock/EditarCoeficientesModal.tsx (157 líneas)
- src/components/stock/FiltrosStock.tsx (209 líneas)
- src/components/stock/FiltrosTransfDepositos.tsx (456 líneas)
- src/components/stock/ImprimirStockButton.tsx (21 líneas)
- src/components/stock/PrintStock.tsx (107 líneas)
- src/components/stock/ReservarStockNotificacionModal.tsx (264 líneas)
- src/components/stock/StockComprobanteDetalleModal.tsx (197 líneas)
- src/components/stock/StockMovimientosPageClient.tsx (576 líneas)
- src/components/stock/StockPageWithActions.tsx (269 líneas)
- src/components/stock/StockTransferenciaModal.tsx (784 líneas)

### 18. src/components/stock a tienda (16/18)

- Estado: hecho
- Archivos: 17
- Líneas: 5479
- Líneas revisadas: 5479
- Estilos unificados: 67
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-3.5 w-3.5` / `h-3.5 w-3.5 text-primary` / `h-3.5 w-3.5 text-destructive` en íconos lucide; el `ArrowRightLeft` de toolbar de Trans. Depósitos deja `h-4 w-4 shrink-0`; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` / `max-w-[56rem]` / `max-w-4xl` / `py-3` son utilidades o clases globales sueltas; Gestionar Catalogos no tiene classNames; `PRODUCTO_TIENDA_CAMPOS_GRID_CLASS` (`grid grid-cols-3 gap-3`) solo en ProductoTiendaCampos; `text-center align-middle` solo en TablaTransfDepositos; `align-middle text-center` solo en PxListasItemEnProducto; Agregar / Editar / Edicion Masiva / ProductoTiendaCampos / Gestionar Familias dejan Select sin `select-content-filtro`; `GESTIONAR_LIST_UL_CLASS` sigue en 50vh; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/stock/TablaStock.tsx (285 líneas)
- src/components/stock/TablaTransfDepositos.tsx (562 líneas)
- src/components/stock/TransfDepositosPageClient.tsx (557 líneas)
- src/components/tienda/AgregarProductoTiendaModal.tsx (431 líneas)
- src/components/tienda/EdicionMasivaListaProductosModal.tsx (265 líneas)
- src/components/tienda/EditarProductoTiendaModal.tsx (163 líneas)
- src/components/tienda/FiltrosTienda.tsx (199 líneas)
- src/components/tienda/GestionarCatalogosProductoTienda.tsx (136 líneas)
- src/components/tienda/GestionarFamiliasModal.tsx (267 líneas)
- src/components/tienda/GestionarItemsFamiliaModal.tsx (169 líneas)
- src/components/tienda/GestionarMarcasModal.tsx (584 líneas)
- src/components/tienda/GestionarRubrosModal.tsx (487 líneas)
- src/components/tienda/GestionTiposPinturaModal.tsx (240 líneas)
- src/components/tienda/ListaProductosPageClient.tsx (180 líneas)
- src/components/tienda/ProductoTiendaCampos.tsx (351 líneas)
- src/components/tienda/PxListasItemEnProducto.tsx (475 líneas)
- src/components/tienda/SeleccionarComponenteCompuestoModal.tsx (128 líneas)

### 19. src/components/tienda a ventas (17/18)

- Estado: hecho
- Archivos: 27
- Líneas: 5308
- Líneas revisadas: 5308
- Estilos unificados: 83
- Clases o constantes borradas: 0
- Dudosos: `h-4 w-4` / `h-4 w-4 shrink-0` / `h-3.5 w-3.5` / `mx-auto h-4 w-4 text-primary-foreground` / `size-4` / `size-4 animate-spin` en íconos lucide; el `Tag` de Producto Propio deja `h-4 w-4 shrink-0`; Plus / Paperclip / Trash2 de Consulta Técnica dejan `h-4 w-4`; anchos `w-[n%]` / `w-16` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` / `max-w-md` son utilidades o clases globales sueltas; los primitivos `src/components/ui/*` conservan sus strings CVA; `button.tsx` usa la key CVA `sm` que no es breakpoint; Consulta Técnica conserva `.consulta-historial-item` / `.consulta-opcion-item` / `.consulta-composer`; `CALC_LITROS_FOOTER_*` solo en Calcular Lts; `w-16 text-center` solo en Vinculos Costo; `text-xs font-semibold uppercase text-foreground` solo en Px Tintométrico; `h-auto w-full justify-start whitespace-normal…` solo en Consulta Técnica; las copias restantes de las constantes nuevas siguen en pasos posteriores

Archivos:

- src/components/tienda/SeleccionarProductoModal.tsx (618 líneas)
- src/components/tienda/TablaComponentesCompuesto.tsx (146 líneas)
- src/components/tienda/TablaTienda.tsx (221 líneas)
- src/components/tienda/TiendaCalcLitrosPageClient.tsx (655 líneas)
- src/components/tienda/TiendaCalcTintometricoPageClient.tsx (153 líneas)
- src/components/tienda/VerProductoTiendaModal.tsx (120 líneas)
- src/components/tienda/VinculosCostoProductoTienda.tsx (404 líneas)
- src/components/ui/badge.tsx (48 líneas)
- src/components/ui/button.tsx (66 líneas)
- src/components/ui/card.tsx (31 líneas)
- src/components/ui/dialog.tsx (106 líneas)
- src/components/ui/input.tsx (25 líneas)
- src/components/ui/label.tsx (24 líneas)
- src/components/ui/select.tsx (359 líneas)
- src/components/ui/separator.tsx (28 líneas)
- src/components/ui/sonner.tsx (29 líneas)
- src/components/ui/switch.tsx (35 líneas)
- src/components/ui/table.tsx (163 líneas)
- src/components/ui/tooltip.tsx (29 líneas)
- src/components/usuarios/EditarSucursalModal.tsx (333 líneas)
- src/components/usuarios/EditarUsuarioModal.tsx (277 líneas)
- src/components/usuarios/EliminarSucursalModal.tsx (78 líneas)
- src/components/usuarios/EliminarUsuarioModal.tsx (80 líneas)
- src/components/usuarios/RestablecerContrasenaUsuarioModal.tsx (79 líneas)
- src/components/usuarios/SucursalesPageClient.tsx (207 líneas)
- src/components/usuarios/UsuariosPageClient.tsx (256 líneas)
- src/components/ventas/ConsultaTecnicaPageClient.tsx (738 líneas)

### 20. src/components/ventas a whatsapp (18/18)

- Estado: hecho
- Archivos: 12
- Líneas: 3778
- Líneas revisadas: 3778
- Estilos unificados: 56
- Clases o constantes borradas: 0
- Dudosos: `h-2.5 w-2.5` / `h-2.5 w-2.5 shrink-0` / `size-3.5` / `size-1.5` / `size-4 shrink-0` en íconos lucide; el `Plus` de Gestionar Titulares deja `size-4 shrink-0`; anchos `w-[n%]` coinciden entre tablas distintas; `hover:bg-transparent` / `select-content-filtro` / `celda-datos` / `tabla-gestion-compacta` / `min-w-0` / `text-primary` / `w-full` / `text-center` / `shrink-0` / `max-w-xl` / `max-w-md` son utilidades o clases globales sueltas; el Tablero conserva `.finanzas-resumen-tarjeta` / `.tablero-grafico-filtro` y las barras `bg-primary` / `bg-accent2`; WhatsApp Prueba conserva el look documentado del chat; Seguimiento Fiscal usa `lg:grid-cols-2 lg:grid-rows-2` (quitarlo cambiaría el layout); `TH_CLASS`, `RECUADRO_PENDIENTE_CLASS` y `SELECT_TRIGGER_CELDA_CLASS` son alias locales de un archivo; `tablero-grafico-filtro w-full` solo en Participación; `tablero-grafico-filtro w-fit min-w-0 shrink-0` solo en pendientes del Tablero; Crear Editar Cobro deja Selects sin `select-content-filtro`; las copias restantes de las constantes nuevas siguen en el paso de `ui-classes.ts`

Archivos:

- src/components/ventas/GraficoMesesTablero.tsx (696 líneas)
- src/components/ventas/ParticipacionTablero.tsx (196 líneas)
- src/components/ventas/TableroVentas.tsx (348 líneas)
- src/components/vtas-cobros/CobrosPorSucursalPageClient.tsx (447 líneas)
- src/components/vtas-cobros/CrearEditarCobroModal.tsx (413 líneas)
- src/components/vtas-cobros/FacturaFiscalObligatoriaTabla.tsx (129 líneas)
- src/components/vtas-cobros/GestionarTesoreriaTitularesModal.tsx (287 líneas)
- src/components/vtas-cobros/PtosVtasPageClient.tsx (346 líneas)
- src/components/vtas-cobros/PtoVtaFacturaTabla.tsx (182 líneas)
- src/components/vtas-cobros/ReglasPtosVtasModal.tsx (80 líneas)
- src/components/vtas-cobros/SeguimientoFiscalPageClient.tsx (269 líneas)
- src/components/whatsapp/WhatsappPruebaPageClient.tsx (385 líneas)

### 21. src/app/globals.css + src/lib/ui-classes.ts

- Estado: hecho
- Archivos: 2
- Líneas: 4735
- Líneas revisadas: 4735
- Estilos unificados: 0
- Clases o constantes borradas: 5
- Dudosos: `.input-filtro-unificado` está definido dos veces; `--brand` / `--accent2` / `--action` se redefinen al final; el hex `#0072bb` / `#0072BB` de tokens, tablas y Balance queda como SSOT; `TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS` conserva `bg-[#0072BB]`; `BALANCE_MODAL_CELL_MIN_CLASS` y `CELDA_MIN_CLASS` valen `min-w-0`; `BALANCE_MODAL_TH_DERECHA_CLASS` y `TH_NUM_DERECHA_CLASS` valen `text-right whitespace-nowrap`; las copias literales restantes de constantes viven en pantallas de pasos ya cerrados

Archivos:

- src/app/globals.css (3040 líneas)
- src/lib/ui-classes.ts (1695 líneas)

