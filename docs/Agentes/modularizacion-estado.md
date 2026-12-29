# Modularización — estado

Plan de recorrido. No es un agente: no va en la tabla de `docs/Agentes/README.md`.

- Siguiente: ninguno
- Total de pasos: 57
- Hechos: 57
- Archivos en el plan: 979
- Líneas en el plan: 203041

Cada paso queda en pendiente hasta ejecutarse. Al cerrar un paso: estado `hecho`, líneas revisadas, oportunidades aplicadas, líneas borradas por quedar obsoletas y dudosos.

Una tanda junta pasos pendientes seguidos hasta la capacidad de `docs/Agentes/modularizar.md` (no achicarla). `src/app`: 8.000 líneas o 60 archivos. `src/components`: 6.000 líneas o 40 archivos. `src/actions`, `src/services`, `src/lib`, `src/hooks` y `src/types`: 4.000 líneas o 25 archivos. `src/hooks` y `src/types` se suman a la tanda de `src/lib` si entran. `scripts`: 4.000 líneas o 30 archivos. Un archivo de más de 2.500 líneas va solo. No mezclar zonas. No abrir un paso si al sumarlo se pasa el tope. El cierre suma la tanda; el estado sigue por paso. Los pasos ya armados no se reagrupan.

Fuera del plan, contados y sin paso porque no hay código para modularizar: `src/app/favicon.ico`; `scripts/colores_alba.csv` (datos); `scripts/alba-scraper/package-lock.json`; `scripts/alba-scraper/output/imagenes/*.jpg` (2.848 imágenes).

## Índice

1. src/app/administrador a api (1/4) — hecho — 2658 líneas revisadas, 7 oportunidades, 297 líneas borradas. Dudosos: ninguno
2. src/app/api a raiz (2/4) — hecho — 2401 líneas revisadas, 10 oportunidades, 317 líneas borradas. Dudosos: flujo-de-fondos arma el informe en la página; Control Stock, Calculadora Lts y Px Tintométrico llaman Actions con Prisma aceptado en §5; error de CC pública y global-error son UI propia
3. src/app (raiz) — globals.css (3/4) — hecho — 3040 líneas revisadas, 0 oportunidades, 0 líneas borradas. Dudosos: `.boton-encubierto`, `.header-notificaciones-trigger--vacio` y `.tabla-head-paso*` no aparecen en TS; `.input-filtro-unificado` está definido dos veces en el mismo archivo; `--brand` / `--accent2` / `--action` se redefinen al final
4. src/app (raiz) (4/4) — hecho — 77 líneas revisadas, 1 oportunidad, 5 líneas borradas. Dudosos: AppShell oculta el slidenav con conductor interno, no con `/conductor/*`; px-sugeridos redirige al hub porque la función se eliminó
5. src (raiz) — hecho — 113 líneas revisadas, 0 oportunidades, 0 líneas borradas. Dudosos: los visores CC y Conductor se parecen dentro del mismo archivo; las opciones de la cookie de arranque repiten `cookieVisorOptions` en el mismo archivo
6. src/components/ui a shared (1/18) — hecho — 5277 líneas revisadas, 2 oportunidades, 129 líneas borradas. Dudosos: `DuxSyncStyleButton` sigue en la guía y no aparece en src; la máscara POS se parece en `MontoArInput` y `PorcentajeCentInput`; `ModalTablaConFiltros` repite el encabezado tres veces en el mismo archivo
7. src/components/shared a asistente-ia (2/18) — hecho — 5916 líneas revisadas, 3 oportunidades, 45 líneas borradas. Dudosos: `fmtNumero` local de SobreStock no redondea como `@/lib/format`; `etiquetaProveedor` de Reposición usa `[prefijo] nombre` y `—`; la máscara POS se parece en `PorcentajeEnteroMaskInput` y `PxListaEnteroInput`; Diseñar Colores repite las listas radio en el mismo archivo; `configBuscarCodigo` llega y no se usa; Familias busca al lado del filtro FICHA TECNICA, sin `+`; el stepper de SobreStock no es `EnteroStepperInput`; `SidebarAreaSwitcher` sigue con setState en effect
8. src/components/desc-promos a estadisticas-productos (3/18) — hecho — 5653 líneas revisadas, 4 oportunidades, 53 líneas borradas. Dudosos: `clienteCoincideBusqueda` del wizard no es `matchByMultiTerm` (la guía pide coincidencia parcial en nombre y CEL); `EnviosMapsLink` y `EnviosTelLink` comparten chrome de finder y distinto vacío; `CeldaTilte` de Programados es local; `fmtCosto` de Descuentos no se copia; `leerPdfComprobante` solo lo usa el wizard; `onEditar`/`onEliminar` de `SeleccionarPintorModal` llegan y no se usan (`mostrarAcciones={false}`); el botón ENTREGADO de Programados usa `bg-emerald-600`; `PedidoHistoriaDetalleModal` abre el calendario con otro flujo (`focus` + `showPicker` sin `click`); `VerProductoTiendaModal` y otros modales repiten el título de sección sin el helper `Seccion`
9. src/components/estadisticas-productos (4/18) — hecho — 5841 líneas revisadas, 9 oportunidades, 326 líneas borradas. Dudosos: el plan decía 5861 y el recuento dio 5841 (`GestionarEstPorProdColoresModal` 331 vs 351); `etiquetaMesesSeleccionados` de Vtas por Prod. y de Ptos no es la misma; Cat Monto y Cat M.C. comparten cascarón y el tacho, con campos distintos; `ContornoProyectado` solo está en el gráfico de tiempo; `parsePesos` / `PesosEditable` solo están en Cat Monto; Días Feriados es un modal propio; los gráficos se siguen armando en el cliente
10. src/components/estadisticas-productos a facturacion (5/18) — hecho — 5275 líneas revisadas, 11 oportunidades, 147 líneas borradas. Dudosos: el plan decía 5319 y el recuento dio 5275; `SELECT_TRIGGER_CLASS` es un alias de una línea; Presentacion y Unidades siguen siendo catálogos distintos; el typeahead de Crear suma la columna Editar; los botones PDF de PdfAccion y Generar no son el mismo bloque; la tabla ASIGNAR de CobroDetalle y de Cobros NC no es idéntica; la fecha de acreditación se repite dentro de CobrosModal; Familias usa `max-h-[55vh]` y Competidores otro orden de clases en el `ul`; `COBRO_RESUMEN_FILA_CLASS` de Cobros es de 2 columnas y el de Generar de 3; `etiquetaCondicionIvaCliente` solo está en Lista Clientes; Cuenta Corriente no usa `FacturaClienteTypeahead` porque busca también con consulta numérica
11. src/components/facturacion (6/18) — hecho — 5661 líneas revisadas, 7 oportunidades, 227 líneas borradas. Dudosos: el plan decía 5773 y el recuento dio 5661; el typeahead de Crear sigue distinto (`+`, CONSUMIDOR FINAL y lápiz) y solo el panel pasó a `FacturaClienteTypeaheadLista`; Cuenta Corriente sigue buscando con consulta numérica; el filtro de período de Listado y de CC no es el mismo; `etiquetaFormaPagoCobroItem` y `etiquetaFormaPagoCobroRegistrado` no son iguales; `persistirCobro` de Cobros y `cobroDesdeFormulario` de Generar no son el mismo bloque; los botones PDF de PdfAccion y Generar no son el mismo bloque; `SelectorFormaPagoDescuento` y `SelectorPasosFormaPagoCobro` siguen flujos distintos; el botón de cajas de Pago CC proveedores es más ancho; las etiquetas de proveedor de Generar Pedido usan `line-clamp-3`; `COBRO_RESUMEN_FILA_CLASS` de Cobros es de 2 columnas y el de Generar de 3; `FacturaLineaComentarioModal` es propio
12. src/components/facturacion a finanzas (7/18) — hecho — 5992 líneas revisadas, 6 oportunidades, 229 líneas borradas. Dudosos: el plan decía 5996 y el recuento dio 5992; `fmtPct` de Ventas trata solo el total 0 y el de PorRubro trata `<= 0`; `fmtMonto` del historial no pone el signo del negativo; el ajuste de saldo IVA y el AJUSTE SALDO del libro son flujos distintos; el pago CC de cliente y el de proveedores son pantallas distintas; el catálogo de gastos y el gasto final son altas distintas; el título de Flujo De Fondo suma `shrink-0`; los títulos de Análisis Cat. suman `px-1 pb-2`
13. src/components/finanzas (8/18) — hecho — 5709 líneas revisadas, 4 oportunidades, 66 líneas borradas. Dudosos: el plan decía 5764 y el recuento dio 5709; IVA y IIBB siguen siendo pantallas distintas; el año de IVA siempre está elegido y el de IIBB es opcional; el confirm de borrado de ajuste se parece, con DÉBITO/CRÉDITO distinto; los eliminar de gasto final y de imputación tienen copy y action distintos; `etiquetaMesesSeleccionados` de Gastos y de Estadísticas no es la misma; `TD_NUM` de Gastos, Flujo y Cajas no lleva `celda-numero`; el pie de Cx Merc. Vend. usa otro orden de clases; Fondos no tiene `LimpiarFiltrosButton`; Cobros & Cx Financiero y Fondos usan `input-filtro-unificado` en vez de `SELECT_TRIGGER_FILTER_CLASS`
14. src/components/finanzas (9/18) — hecho — 5497 líneas revisadas, 4 oportunidades, 146 líneas borradas. Dudosos: el plan decía 5742 y el recuento dio 5497; Entidades, Métodos, Cuotas, Tipo Caja y Formas Pago siguen siendo catálogos distintos; Competidores usa Configurar en el lápiz; Titulares usa otro chrome de botones; Cat Monto y Cat M.C. siguen con máscaras $ vs %; `PlazoSelect` de vencimientos es local; `fmtDecimal` de fórmulas es local; el gráfico MC se arma en el cliente; Nueva Caja ya usaba `CajaTesoreriaCamposForm`; Gestionar Gastos bloquea el padre con `hijoAbierto`
15. src/components/finanzas a marketing (10/18) — hecho — 5831 líneas revisadas, 6 oportunidades, 46 líneas borradas. Dudosos: el plan decía 5826 y el recuento dio 5831; Pago IVA/IIBB, Pago CC proveedores y Transferencia siguen siendo flujos distintos; `etiquetaCajaFila` de Transferencia no es `etiquetaCajaTesoreria`; `fmtMonto` de Comp. Compras recibe texto y vacío si no es número; `ColgroupAnchos` de Flujo usa clases, no porcentajes; las tarjetas de Gastos, Cajas y Comp. Compras se parecen y no son la misma función; `TD_NUM` de Gastos, Flujo y Cajas no lleva `celda-numero`; el textarea de Color Marca suma `resize-y` y `min-h-[4.5rem]`; WhatsApp, Consulta Técnica y el wizard de Envios usan otro textarea; el login y el resultado de importación son pantallas propias; las altas de Marketing siguen siendo pantallas distintas; los gráficos MC se arman en el cliente
16. src/components/marketing a pedido-a-fabrica (11/18) — hecho — 5719 líneas revisadas, 3 oportunidades, 8 líneas borradas. Dudosos: el plan decía 5797 y el recuento dio 5719; Base Multimedia y Colores Marca siguen siendo pantallas distintas; los vacíos de esas tablas no se extrajeron; los GESTIONAR de Marketing siguen con placeholders distintos y sin `InputNombreMayusculas`; `MktMultiSelectCatalogo` no es `FiltroMultiSelect`; STOCK QUEBRADO y PROM. VTA. siguen en el cliente; `fmtPromVtaUnDecimal` solo está en Detalle Sucursales; `CampoLectura` de Ver detalle es local; `totalPorSucursalesPedidoAFabrica` se exporta y solo se usa en el mismo archivo; el total de `TablaComponentesCompuesto` usa `celda-numero` sin `celda-datos`
17. src/components/pedidos (12/18) — hecho — 5825 líneas revisadas, 7 oportunidades, 67 líneas borradas. Dudosos: el plan decía 5823 y el recuento dio 5825; `fmtPesos` de Descuentos Aplicados trata null y usa `fmtPrecio`; `fmtFechaIso` de Ver Pedido devuelve `—` si falta la fecha; Pedir Mercadería, Compras y el historial siguen siendo pantallas distintas; el alta tintométrica vieja sigue con `BASE - COD. X`; Generar Pedido recibe `proveedores` / `defaultSucursal` / `defaultTipos` y no los usa; Pedido Tintométrico filtra en el cliente; la recepción abre el calendario con `focus` + `showPicker`; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
18. src/components/pedidos a proveedores (13/18) — hecho — 5812 líneas revisadas, 3 oportunidades, 190 líneas borradas. Dudosos: el plan decía 5832 y el recuento dio 5812; Competidores usa Configurar en el lápiz; Comp. Para Vta. y Comp. Para Compra siguen siendo pantallas distintas; `fmtPorcUtilidad` redondea antes de formatear y `fmtPorc` del detalle no; `fmtCostoCompra` solo está en AnalisisCatClient; el radio `.selector-cuadro` de Comp. Para Compra no es la casilla del selector; el debounce de esos selectores es 300 ms, sin el `commitDelayMs` de `useFiltrosConBusqueda`; `TablaPedidoUrgente` solo exporta tipos y sigue en uso; las listas de Agregar familia y Agregar ítem se parecen y no son el mismo bloque; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
19. src/components/proveedores (14/18) — hecho — 5914 líneas revisadas, 3 oportunidades, 66 líneas borradas. Dudosos: el plan decía 5918 y el recuento dio 5914; EliminarListaPrecioModal y el confirm de ConvertirPdf se parecen, con copy distinto; los Select de proveedor de Imp. Lista CSV y PDF no son el mismo placeholder; `fmtPrecioTabla` usa `—` y el `fmtPesos` local de Descuentos Aplicados usa `-`; `listarReglasDescEspecialAction` no filtra en el servidor; Descuentos Aplicados sigue calculando subtotales en el cliente; ReglaDescEspecialAgregarProductosModal no usa `FiltroBusquedaInput`; CrearEditarReglaDescEspecialModal usa grilla de 4 columnas, no `ModalFormRow`; ConvertirPdf sigue listando Actualización Automática; `[{p.prefijo}] {p.nombre}` sigue en Sugeridos, pedidos y SeleccionarProductoModal; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
20. src/components/proveedores a stock (15/18) — hecho — 5841 líneas revisadas, 6 oportunidades, 34 líneas borradas. Dudosos: el plan decía 5847 y el recuento dio 5841; `FiltroCatalogo` de Control Stock suma `disabled` y el de Lista Productos no; Confirmar Stock y Reservar Stock siguen siendo flujos distintos; el borde de cantidad sigue local en Transferencia, Historia y SobreStock; `[{p.prefijo}] {p.nombre}` sigue en pedidos y SeleccionarProductoModal; las barras de Px Competencia, Px Listas, Conf. Reposición y Control Stock siguen distintas; Px Listas sigue anotando pendientes en el cliente; el debounce de estas pantallas sigue en 700 ms; no había avisos de Confirmar / Reservar Stock para abrir esos modales; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
21. src/components/stock a tienda (16/18) — hecho — 5492 líneas revisadas, 4 oportunidades, 48 líneas borradas. Dudosos: el plan decía 5606 y el recuento dio 5492; los parsers locales de Movimientos, detalle de comprobante y ajuste conservan fallbacks distintos a `fetchApiJson`; Movimientos y el historial de Trans. Depósitos siguen filtrando en el cliente; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el borde de cantidad sigue local en Historia y SobreStock; `estaAbierta` sigue privada en `stockTransferencias.service`; Control Stock, Movimientos, Trans. Depósitos y Lista Productos siguen siendo pantallas distintas; el debounce de estas pantallas sigue en 200 / 700 ms; Nuevo Item y Editar siguen siendo modales distintos; `etiquetaVinculo` de Nuevo Item usa `[prefijo] descripcion`; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
22. src/components/tienda a usuarios (17/18) — hecho — 5492 líneas revisadas, 2 oportunidades, 4 líneas borradas. Dudosos: el plan decía 5505 y el recuento dio 5492; Lista Productos, Calc. Litros, Px Tintométrico, Usuarios y Sucursales siguen siendo pantallas distintas; Rubros, Marcas, Familias y Tipos Pintura siguen siendo catálogos distintos; `SeleccionarProductoModal` y `SeleccionarComponenteCompuestoModal` siguen distintos; el debounce de esos selectores sigue en 300 ms; Px Tintométrico usa prefijo o `codigoUnico`; Ver sigue con `PROVEEDOR - ITEM`; Calc. Litros y Px Tintométrico siguen calculando en el cliente; Prisma en Actions de tipos pintura sigue aceptado en §5; `[{p.prefijo}] {p.nombre}` sigue en pedidos; Eliminar Usuario y Eliminar Sucursal tienen copy distinto; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
23. src/components/ventas a whatsapp (18/18) — hecho — 4524 líneas revisadas, 7 oportunidades, 8 líneas borradas. Dudosos: el plan decía 4523 y el recuento dio 4524 (`CrearEditarCobroModal` 413 vs 412); Consulta Técnica y WhatsApp Prueba siguen siendo pantallas distintas; Tablero, Cobros & Cajas, Ptos. Vtas. y Seguimiento Fiscal siguen siendo pantallas distintas; Titulares conserva el chrome `h-8` (`CAT_RANGO_ICON_BTN_CLASS`); el parser de foto de Consulta Técnica conserva el fallback distinto a `fetchApiJson`; ACCIÓN y RELACIÓN de Seguimiento Fiscal y los gráficos del Tablero siguen en el cliente; el buscador de ítem de Consulta Técnica se repite dentro del mismo archivo; los textarea de Consulta Técnica y WhatsApp no son idénticos (`flex-1` vs `w-full`); `TH_CLASS` de Cobros & Cajas es local; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
24. src/actions (1/3) — hecho — 3859 líneas revisadas, 6 oportunidades, 100 líneas borradas. Dudosos: flatten local sigue en Actions de pasos posteriores; `competenciaPrecios` arma el error por campo, no con el helper flatten; Comp. Compras niega con «Sin permisos para acceder a finanzas.»; `listCompetenciasAction` sigue devolviendo `[]` si niega; CC pública sigue sin sesión; Prisma P2002 de competidor sigue en la Action; IVA y IIBB siguen siendo pantallas distintas; Presentacion y Unidades siguen siendo catálogos distintos
25. src/actions (2/3) — hecho — 3816 líneas revisadas, 8 oportunidades, 173 líneas borradas. Dudosos: `primerErrorZod` de lista precios saltea strings vacíos; `pedidoAFabrica` y `pedidos` arman el error por campo; `getPedidoUrgenteData` sigue con firma tipada aceptada en §5; la orquestación de generar PDF y de `guardarPxVentaDesdeItemAction` sigue en la Action; el gate de usuarios de `globalPersonal` está copiado dentro del mismo archivo (`sucursalesCatalogo` es el paso 26); `actualizarListaPreciosMasivoAction` no chequea `esEditor`; `requireImportarListaEditor` solo está en `prodPreciosRex`; la revalidación de una sola ruta de lista-prod-prov no se amplió; Prisma en tienda/stock/reposición/vínculos/tipos pintura sigue aceptado en §5 y no está en este paso; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
26. src/actions (3/3) — hecho — 2510 líneas revisadas, 6 oportunidades, 14 líneas borradas. Dudosos: Prisma en tienda/stock/reposición/vínculos/tipos pintura sigue aceptado en §5; el flatten de crear/editar proveedor sigue el orden de campos; P2002 de proveedor se repite dentro del mismo archivo; Px Listas competencia-ref arma el error solo con fieldErrors; Px Competencia en deny sigue cargando datos de página porque los catálogos quedan en el return; el gate de usuarios de `sucursalesCatalogo` coincide con `globalPersonal` del paso 25; `tesoreriaTipoCaja` revalida la ruta literal de cajas; `revalidateTesoreria` y `revalidateChequesEmitidos` no son idénticos; `stockMovimientos.ts` es un re-export de tipos todavía importado; `find(Boolean)` sigue en `pedidos.ts` y `pedidoAFabrica.ts`; `desvincularProducto` revalida solo cx-compra; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
27. src/services (1/14) — hecho — 3924 líneas revisadas, 4 oportunidades, 55 líneas borradas. Dudosos: IVA y IIBB siguen siendo libros distintos; `whereFechaBalIva` y `whereFechaBalIibb` no son idénticos; listarSaldos, ajustar y pagar IVA vs IIBB no son idénticos; `cxConSigno` de mercadería y de financiero no es el mismo; `MESES_CORTO_ES` sigue copiado en `finBalGastoMensualBalance.service.ts`; `redondear2` sigue copiado en servicios de pasos posteriores; `debitoIibbMes` e `iibbTotalSinSucursal` repiten la misma suma dentro de `balanceMensualLibros`; `esIndiceDuplicado` P2002 es local a `analisisCatFamilias`; Comp. Para Vta. y Comp. Para Compra siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
28. src/services (2/14) — hecho — 3974 líneas revisadas, 4 oportunidades, 18 líneas borradas. Dudosos: `etiquetaCajaLista` de Cobros & Cajas recorta y mayusculiza distinto a `etiquetaCajaTesoreria`; `mapDbError` de estos catálogos tiene mensajes distintos; entidades de tesorería usan `toUpperCase` y las de cobros `toLocaleUpperCase("es-AR")`; `fechaDevengoGasto` e `isoFechaDevengo` no son la misma; el select de direcciones se repite dentro de `clientes.service`; el filtro JS de `compararCompetencia` es más estricto que Prisma `contains`; `listarClientesAlcancePorTitular` omite un cliente si `obtenerClienteListaPorId` devuelve null; `sincronizarIvaComprasDePedido` recorre `sincronizarIvaComprobanteCompra` dentro del mismo archivo; `normalizeWebUrl` solo está en `competencia.service`; `claveVinculo` sigue copiado en `seguimientoFiscal.service.ts`; `fechaNegocio` / `dateFromIsoYmd` con `T12:00:00.000Z` siguen en servicios de pasos posteriores; `redondear2` / `round2` siguen copiados en servicios de pasos posteriores; IVA y IIBB, Cajas y Cobros & Cajas, Px Competencia y Px Listas siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
29. src/services (3/14) — hecho — 3357 líneas revisadas, 3 oportunidades, 13 líneas borradas. Dudosos: `compras.service` sigue importando `TIPO_COMP_COMPRA` desde el re-export de `pedidosHistoria`; `toNum` de `costoListaTienda` trata `null` y el de `ventaMovimientosStock` no; `etiquetaProveedorCosto` no es `etiquetaProveedorConPrefijo`; `cargarVinculosCostoPorCodTienda` no es `listarCandidatosCostoPorCodTienda`; `guardarUrlVinculoCompetencia` repite el `findUnique` dentro del mismo archivo; `buscarItemsConsultaTecnica` no es `itemsQueCoinciden`; `textoSinCompletar`, `campoGuardado` y `dejarSeccionSiEstaEnFuente` no son la misma función; `planFromCols` es local; el `$executeRawUnsafe` de desc. especial y cotización USD no es el mismo SQL; `Math.round` del px sugerido es entero, no `redondear2`; `esUnico` sigue copiado en `whatsappPrueba.service.ts`; el prefijo `https` sigue en `competenciaPrecioScraping.service.ts`; `round2` / `roundArs2` siguen copiados en servicios y libs de pasos posteriores; Compras y Comp. Compras, Px Competencia y Px Listas, Consulta Técnica y WhatsApp siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
30. src/services (4/14) — hecho — 3890 líneas revisadas, 6 oportunidades, 70 líneas borradas. Dudosos: el plan decía 3877 y el recuento dio 3890 (`enviosFinal.service` 573 vs 560); `mapDbError` de colores, unidades, presentaciones, feriados y desc. promo tiene mensajes distintos; `repartirNetoConMovimiento` no es `repartirNetoEnFormasPago`; `decimalANumero` de desc. promo no es `toNumber` de presentaciones; `codTiendasSegunAlcance` solo devuelve `codTiendas`; `listarSucursalesParaEstPorProd` no filtra `pedido` como `listarSucursalesParaEnvios`; `pad2` sigue copiado en `src/lib/arca/wsaa.ts`; `normalizarTextoMayusculasEsAr` sigue copiado en libs y servicios de pasos posteriores, y `normalizarNombreCliente` conserva el mismo cuerpo; `dateFromIsoYmd` / `T12:00:00.000Z` siguen en servicios de pasos posteriores; `redondear` sigue copiado en `estVtasIva.service.ts`; Envios Programados y Conductor siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
31. src/services (5/14) — hecho — 680 líneas revisadas, 5 oportunidades, 23 líneas borradas. Dudosos: el plan decía 664 y el recuento dio 680 (`estVtas.service` 262 vs 246); `mapDbError` de cat. monto tiene mensajes propios; `upperOrEmpty` no colapsa espacios como `normalizarTextoMayusculasEsAr`; `listarVtasPtosCobros` lee sucursales sin el `try/catch` ni el orden de `listarSucursalesParaEstPorProd`; `TIPOS_VENTA` sigue copiado en `estProyeccionIngresos` y `tableroVentas`, y en el propio `ventasMensuales` quedó exportado; `diaSemanaProyeccion` conserva la misma conversión 1–7; `redondear2` / `round2` siguen copiados en servicios y libs de pasos posteriores; Vtas por Prod., Vtas, Ptos y Cobros y Vtas & Proyecciones siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
32. src/services — facturaComprobantes.service.ts (6/14) — hecho — 2943 líneas revisadas, 7 oportunidades, 0 líneas borradas. Dudosos: el recuento posterior dio 3125 porque los `select` explícitos sumaron más líneas de las que se sacaron; `decimalToNumber` y `asEstado` siguen copiados en `facturaComprobantesListado`; `decimalToNumber` de `finAnaCosFina` solo acepta `Prisma.Decimal`; `round2` / `redondear2` siguen copiados en listado y en libs de facturación; `esTipoComprobanteFiscal` sigue en `@/lib/facturaFiscal` para `string`; emitir vuelve a leer `globalPersonal` y el cliente después de Factura Fiscal Obligatoria; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
33. src/services (7/14) — hecho — 3005 líneas revisadas, 13 oportunidades, 19 líneas borradas. Dudosos: el plan decía 2993 y el recuento dio 3005 (`facturaComprobantesListado` 747 vs 735); `normalizeTokens` sigue copiado en `productosTienda`; `tokensBusquedaProductosVincular` no recorta cada token; `filtroTexto` parte tokens sin `map(trim)`; `round2` / `redondear2` siguen copiados en servicios y libs de pasos posteriores; `mapDbError` de pagos, entidades y cat. M.C. tiene mensajes distintos; `restantesPorTitular` recorre los comprobantes en memoria por titular; `exigirPersonalDeSesion` vuelve a leer la sesión; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
34. src/services (8/14) — hecho — 2866 líneas revisadas, 5 oportunidades, 0 líneas borradas. Dudosos: el recuento posterior dio 2935 porque los `select` explícitos sumaron más líneas de las que se sacaron; `fechaDevengoGasto` e `isoFechaDevengo` no son la misma; `mapDbError` de personal, pto. vtas. y catálogo de gastos tiene mensajes distintos; `comentariosGastoFinalNormalizado` no colapsa espacios como `normalizarTextoMayusculasEsAr`; `listarSucursalesParaGastos` excluye CORPORATIVO y `listarSucursalesParaPtoVtas` no; las lecturas de flujo siguen trayendo todas las imputaciones y filtran el vencimiento en JS porque esa fecha no está persistida; `listarHistoricoMontosGastoFinalBalance` llama `ventasPorSucursalNombreMes` una vez por periodo distinto; `aplicarImportListaPdf` vuelve a leer `prodPrecioRex` después de `createMany`; `trozos` solo está en `importListaPdf`; `Math.round` del token de posición IVA es entero, no `redondear2`; los wrappers de posición IVA son de una línea sobre `balIva`; `T12:00:00.000Z` sigue en `tesoreriaMovimientos`, `pedidosHistoria` y `mktPublicaciones`; `pad2` sigue copiado en `wsaa`; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
35. src/services (9/14) — hecho — 3813 líneas revisadas, 4 oportunidades, 0 líneas borradas. Dudosos: el plan decía 3792 y el recuento dio 3813 (`listaProductos` 886 vs 878; `mktPublicacionesCatalogo` 193 vs 180); el recuento posterior dio 3841 porque los `select` explícitos sumaron más líneas de las que se sacaron; `tokensBusquedaProductosVincular` y los `split(/\s+/).filter(Boolean)` de la grilla, vincular y pedido urgente no recortan cada token como `tokensBusqueda`; las altas de Marketing usan `trim().toLocaleUpperCase` sin colapsar espacios, distinto a `normalizarTextoMayusculasEsAr`; `mapDbError` de tipos Drive y catálogo de publicaciones tiene mensajes distintos; `guardarDescuentoMargenContribucion` y `guardarParticipacionMargenContribucion` repiten el `findUnique` de `finAnaCosFina` dentro del mismo archivo; `simularMcPondPromedio` recorre upserts de participaciones; `getProveedoresDisponiblesListaPrecios` / `getMarcasDisponiblesListaPrecios` llaman `getListaPreciosConTiendaFiltrada` y uniquean en JS porque el filtro JS `matchByMultiTerm` puede cambiar el resultado; el `findMany` de `prod_lista` habilitado del pedido urgente hace falta para el match Dux; `centavosCosto` es `Math.round(valor * 100)`, no `redondear2`; `aumentoPct` usa `Math.round(... * 10000) / 100`, no `redondear2`; `listarTerminalesPoint` y `crearOrdenPoint` no tienen Action ni UI; el webhook sí llama `consultarOrdenPoint`; `normalizarFormato` usa `toUpperCase`, no `toLocaleUpperCase("es-AR")`; los P2025 de colores marca y URL Drive son locales y con mensajes distintos; `dateFromIsoYmd` sigue en `pedidosHistoria`; `T12:00:00.000Z` sigue en `tesoreriaMovimientos`; `producto.service.ts` sigue con `include: { proveedor: true }`; el filtro JS de la grilla de Lista Prod. Prov. no incluye `codExt` aunque Prisma sí; Lista Productos, Lista Prod. Prov., Pedir Mercadería, Margen Contribución, Calendario, Base Multimedia y Colores Marca siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
36. src/services (10/14) — hecho — 2283 líneas revisadas, 3 oportunidades, 0 líneas borradas. Dudosos: el recuento posterior dio 2285 porque el `select` de opciones de Pedidos A Fábrica sumó más líneas de las que se sacaron; `mapDbError` de ideas, objetivos y catálogo de publicaciones tiene mensajes distintos; el título del detalle de idea usa `trim().toLocaleUpperCase` sin colapsar espacios; `filtroTextoDescripcion` parte tokens sin `map(trim)` como `tokensBusqueda`; `hoyProyeccionArgentina` solo está en `pedidoAFabrica`; `opcionesCampoTienda` sigue trayendo todas las filas de lista para unique en JS, y `listarNombresMarcasProdPropios` usa otro `where`; STOCK QUEBRADO y PROM. VTA. siguen en el cliente; `parseMatrizTabularListaPrecios` lo usa `scripts/test-aplanar-pdf-matriz.ts`; `globalPersonal.findUnique` se repite en notificaciones con selects distintos; `quienEmite` trata ACEPTADA y RECHAZADA y no CANCELADA, distinto de `esNotificacionResultadoTransferencia`; Ideas, Objetivos, Pedidos A Fábrica y las notificaciones siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
37. src/services (11/14) — hecho — 3841 líneas revisadas, 6 oportunidades, 34 líneas borradas. Dudosos: el plan decía 3763 y el recuento dio 3841 (`pedidosEnvio` 1772 vs 1753; `prodIaDisenoPromp` 258 vs 199); `mapDbError` de catálogos y prompts de IA Diseño tiene mensajes distintos; `normalizarTexto` de catálogos usa sentence case o minúsculas de `combinar`, no MAYÚSCULAS; `mapRow` de variables de prompt usa `trim().toUpperCase`, no `toLocaleUpperCase("es-AR")`; `proveedorEtiquetaPedidoDesdeRow` usa `[prefijo] nombre` en mayúsculas, distinto de `etiquetaProveedorConPrefijo`; `normalizarTokensBusquedaHistorial` recorta el `q` entero y no cada token como `tokensBusqueda`; `getSucursalIdByCodigo` tira si falta la sucursal y `obtenerIdSucursalPorCodigo` devuelve `null`; el `findUnique` de sucursal se repite dentro de `pedidosEnvio` y de `pedidosHistoria`; `compras.service` sigue importando `TIPO_COMP_COMPRA` desde el re-export de `pedidosHistoria`; los P2002 de catálogos, prompts y variables de IA Diseño comprueban `code` sin exigir `PrismaClientKnownRequestError`; `guardarProdIaDisenoPrompVars` usa `$transaction` interactivo; `T12:00:00.000Z` sigue en `tesoreriaMovimientos`; Prisma en Actions de reposición sigue aceptado en §5; Pedir Mercadería, Compras Emitidas, Compras Recepcionadas, Pedidos A Fábrica y las pantallas de IA Diseño siguen siendo distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
38. src/services (12/14) — hecho — 3865 líneas revisadas, 4 oportunidades, 0 líneas borradas. Dudosos: el plan decía 3829 y el recuento dio 3865 (`proveedor` 472 vs 448; `rubrosProdTienda` 61 vs 49); el recuento posterior dio 3887 porque los `select` explícitos y `listarNombresListasPrecio` sumaron más líneas de las que se sacaron; `filtroTexto` parte tokens sin `map(trim)` como `tokensBusqueda`; `fechaArchivoArgentina` usa `en-CA` y `dateToIsoYmdArgentina` arma `YYYY-MM-DD` con partes; `ptoVtaFactura` usa `toLocaleUpperCase("es-AR")` sin recortar ni colapsar espacios; el nombre de proveedor usa `trim()` y el prefijo `toUpperCase`, no `toLocaleUpperCase("es-AR")`; `guardarCambiosPxListasLote` y `asegurarOpcionCompetenciaRefSeleccionada` releen en un loop; el SQL de contar y publicar en `pxListasPrecioEdicion` se parece dentro del mismo archivo; `refrescarNombresFamilia` actualiza en loop; `getStockReal` arma un mapa de un ítem; `normalizarWhatsapp` solo está en `proveedor.service.ts`; Prisma en `vinculos.ts` sigue aceptado en §5; las copias de `prodPropioListaPrecioNombre.findMany` sin `orderBy` siguen en `facturaProductos`, `estProyeccionIngresos`, `analisisCatFamilias` y `whatsappIa`; `listarColumnasListas` quedó como wrapper de una línea; Lista Productos, Px Listas, Px Competencia, Proveedores y Reposición Corp. siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
39. src/services (13/14) — hecho — 3773 líneas revisadas, 5 oportunidades, 12 líneas borradas. Dudosos: el plan decía 3683 y el recuento dio 3773 (`syncCompetenciaPrecios` 553 vs 463); `roundArs2` de `@/lib/facturaFiscal` trata no finitos y el local de eCheq no; `compararTexto` se copia en `finAnaMcColumnas`; `mapDbError` de sucursales tiene mensajes propios; `esNoEncontrado` de transferencias exige `PrismaClientKnownRequestError`; `obtenerSucursalIdPorCodigo` recorta y pasa a minúsculas y el `findUnique` de transferencias no; `isoMes` usa `padStart`, no `pad2`; `countVinculosRelevablesCompetencia` y `obtenerPxVtaSugeridoParaCompetencia` se leen en loop; las ventas vencidas del tablero se filtran por sucursal en JS; `TIPOS_VENTA` sigue copiado en `estProyeccionIngresos` y `redondear2` en `ventasMensuales`; el tablero usa `toLocaleUpperCase("es")`; Prisma en `stock.ts` sigue aceptado en §5; Tablero, Seguimiento Fiscal, Movimientos, Trans. Depósitos, Cajas y Sucursales siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
40. src/services (14/14) — hecho — 3371 líneas revisadas, 4 oportunidades, 10 líneas borradas. Dudosos: el plan decía 3370 y el recuento dio 3371 (`ventasMensuales` 262 vs 261); `claveVinculoCaja` admite `pagoId` nulo y no es `claveVinculoCobro`; `toNum` de `ventaMovimientosStock` no trata `null` como el de `costoListaTienda`; `buscarBasesTintometricas` parte tokens sin `map(trim)`; `mapDbError` de tipo caja y de titulares tiene mensajes distintos y titulares también mapea P2003; la copia de `prodPropioListaPrecioNombre.findMany` sin `orderBy` sigue en `whatsappIa`; el filtro corporativo de `whatsappIa` solo mira `codigo`, no `esSucursalCorporativo`; `decimalPctToNumber` trata null y `decimalToNumber` no; `normalizarTextoCobro` no colapsa espacios; `prepararMovimientosCobroDesdeSnapshots` lee el catálogo en un loop; el webhook de WhatsApp actualiza estados en un loop; `mapTipoCaja` usa `toLocaleUpperCase("es-AR")` sin recortar ni colapsar; `listarSucursalesGeneraBalance` usa `toLocaleUpperCase("es")`; el `Math.round` de `restarCobroDeVenta` sigue inline; `vencimientosPorFecha` une proveedores por nombre; `TIPOS_VENTA` sigue copiado en `estProyeccionIngresos`; Prisma en `stock.ts` sigue aceptado en §5; Movimientos, Cajas, Flujo De Fondos, Trans. Depósitos, WhatsApp Prueba, Balance mensual, Pedir Mercadería y Px Tintométrico siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
41. src/lib (raiz) (1/13) — hecho — 3394 líneas revisadas, 4 oportunidades, 7 líneas borradas. Dudosos: el plan decía 3309 y el recuento dio 3394 (`actionGates` 162 vs 154; `actionResult` 55 vs 27; `apiRouteJson` 66 vs 50; `balanceMensual` 244 vs 236; `balanceMensualHistorialFila` 116 vs 96; `busqueda` 81 vs 76); `filtroTexto` parte tokens sin `map(trim)` como `tokensBusqueda`; `balIva` usa `padStart`, no `pad2`; `iibbDesdeTotalVenta` redondea inline, no con `redondear2`; `requireEnviosOFacturacion` y `requireClientesMutacion` tienen el mismo cuerpo y distinto mensaje; `isAdmGroupActive` no tiene uso de runtime; `guardIndicadorSlidenavLectura` sigue en la guía y no aparece en src; `MESES_CORTO_ES` es minúscula y `etiquetaMesCortoEstPorProd` es MAYÚSCULA; `fmtCx` y `fmtMontoBalanceMensual` no tratan el 0 igual; `paramsCxFinCobros` y `paramsCxMercVend` se parecen y no son la misma función; `normalizarNombreTipoCaja` y `normalizarSubmoduloPromp` no colapsan espacios; los guards de `apiRouteAuth` se parecen y no son la misma función; IVA y IIBB, Cajas y Cobros & Cajas, Facturas y Presupuestos siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
42. src/lib (raiz) (2/13) — hecho — 2610 líneas revisadas, 2 oportunidades, 0 líneas borradas. Dudosos: el plan decía 2601 y el recuento dio 2610 (`cantidadUnDecimal` 106 vs 97); el recuento posterior dio 2624 porque los `select` explícitos de `competenciaPreciosProgressDb` sumaron más líneas de las que se sacaron; `clampPercent` recorta 0–100 y después redondea a 2, no es `redondear2`; `roundPrecioListaTienda` y `costoNuevoLoteDescPromo` redondean a 4; `redondear` de `cxMercaderiaSinCostoCompra` también hace 4 decimales; `addDaysIso` recorta a 10, usa `Math.max(0, dias)` y `toISOString`, y `addDaysToIsoYmdArgentina` no; `normalizarCodColor` usa `toUpperCase` y puede devolver null; `esRubroTintometrico` usa `toLowerCase`, no `claveRubro`; `importProgressDb` y `competenciaPreciosProgressDb` tienen estados distintos; `formatStockInputValor` solo envuelve `formatCantidadInputValor`; Comp. Para Vta. y Comp. Para Compra siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
43. src/lib (raiz) (3/13) — hecho — 3941 líneas revisadas, 5 oportunidades, 18 líneas borradas. Dudosos: el plan decía 3891 y el recuento dio 3941 (`envios` 637 vs 632; `estFiltrosMulti` 55 vs 39; `estPorProdPeriodo` 127 vs 113; `estPorProdUnPresentacion` 113 vs 98); `detalleMedida` de `estVtasIva` redondea inline, no con `redondear2`; `diaSemanaProyeccion` arma el `Date` y `partesFechaUtcDateOnly` lo recibe; `isoDiaProyeccion` y `clavePeriodoEstPorProd` usan `padStart`, no `pad2`; `soloDigitos` sigue copiado en `facturaComprobanteQr.ts`; las etiquetas de mes y día siguen copiadas en `estVtasMcPct.ts`; `ETIQUETAS_MES` de `tableroVentas` no lleva el hueco 0; `matchColoresEnDescripcion`, `matchPresentacionEnDescripcion`, `promediosMensualesProyeccion`, `promedioDiarioProyeccion`, `pesosDiaSemanaDesdeHistoria` y `pesosDiasMesProyeccion` no tienen uso de runtime; Envios Programados y Conductor, Vtas por Prod., Vtas, Ptos y Cobros y Vtas & Proyecciones siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
44. src/lib (raiz) (4/13) — hecho — 3773 líneas revisadas, 6 oportunidades, 57 líneas borradas. Dudosos: el plan decía 3763 y el recuento dio 3773 (`factura` 1339 vs 1329); `roundArs2` trata no finitos y `redondear2` no; `unDecimal` de cobertura trata no finitos y `redondearCantidadUnDecimal` no; `nombreClienteFactura` recorta y pasa a mayúsculas sin colapsar espacios; `formatoCuitPdf` devuelve el original si no hay 11 dígitos y `formatearCuitMascara` no; `digitosWhatsapp` trata `null` y `soloDigitos` no; `esTipoComprobanteFiscal` recibe string y `esFacturaTipoFiscal` recibe `FacturaTipo`; `totalLineaConDescuento` hace piso después de los centavos; `saldoPendienteTrasCobro` e `impCobradoDesdeCobros` redondean inline; los logos de aproximación y del comprobante cargan fuentes y tipos distintos; `ETIQUETAS_MES` de `tableroVentas` no lleva el hueco 0; Facturas, Presupuestos y Crear siguen siendo pantallas distintas; Vtas por Prod., Vtas, Ptos y Cobros y Vtas & Proyecciones siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
45. src/lib (raiz) (5/13) — hecho — 2910 líneas revisadas, 3 oportunidades, 7 líneas borradas. Dudosos: el plan decía 2841 y el recuento dio 2910 (`fechaArgentina` 384 vs 346; `format` 171 vs 140); `fechaArgentina` usa `padStart`, no `pad2`; `fetchPedidoHistoriaDetalle` no es `fetchApiJson` (Ref. soporte y mensajes por status); `ivaRatioMargenContribucion` e `iibbRatioMargenContribucion` usan alícuotas distintas; `filtrarPagosMargenContribucion` y `filtrarPagosCostosFinancieros` filtran flags distintos; `LogoTiendaColorPdf` y `FacturaComprobantePdfLogo` tienen la misma forma y nombres distintos; `Math.round(porc * 100) / 100` de la serie MC es `redondear2` inline; `mcPondPromedioDeMarcacion` redondea a 1 decimal; `diasCalendarioDesdeHastaIsoYmdArgentina` y `diffCalendarDaysIsoYmdArgentina` no tratan igual el orden de fechas; `nombrePagoNormalizado` no recorta ni colapsa espacios; `normalizarNombreLista` de `pxListasPreciosCategoria` y la descripción de Lista Productos siguen con el cuerpo de `normalizarTextoMayusculasEsAr`; Cobros & Cx Financiero y Margen Contribución siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
46. src/lib (raiz) (6/13) — hecho — 3727 líneas revisadas, 3 oportunidades, 0 líneas borradas. Dudosos: el recuento posterior dio 3739 porque los `select` explícitos y los imports sumaron más líneas de las que se sacaron; `partesIsoYmd` no valida el día gregoriano y `parseIsoYmdParts` sí; `etiquetaCondicionIvaArca` recorta y pasa a mayúsculas sin colapsar espacios; `pesosFormaPagoPdf` redondea a centavos y después hace techo al peso; `ivaCreditoDesdeTotalConIva21` redondea al peso entero, no con `redondear2`; `generarPdfAproximacionCodigoImagen` arma el `Uint8Array` sin el chequeo `instanceof ArrayBuffer`; `mktCalendarioPublicaciones` y `mktPublicacionesEstadisticas` usan `padStart`, no `pad2`; `importProgressDb` y `competenciaPreciosProgressDb` tienen estados distintos; Facturas, Presupuestos y Crear, Calendario, Ideas y Objetivos, Lista Prod. Prov. e Imp. Lista PDF siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
47. src/lib (raiz) (7/13) — hecho — 2047 líneas revisadas, 2 oportunidades, 5 líneas borradas. Dudosos: el plan decía 2046 y el recuento dio 2047 (`pedidosTintometrico` 44 vs 34; `parseRespuestaIaCoincidencias` 151 vs 160); `parsePrecio` conserva centavos y `parsePrecioArgentino` devuelve pesos enteros; `redondearCantidadComponente` redondea a 4 decimales y la guía pide no usar `cantidadUnDecimal` ahí; `unDecimal` de `ventaMovimientosStock` es el mismo cuerpo que `redondearCantidadUnDecimal`; `unDecimal` de `facturaStockCobertura` trata no finitos; varios listados siguen armando `totalPaginas` y `skip` sin `totalPaginasFromTotal` / `skipForPagina`; `listaPrecios` devuelve 1 página si `pagina` es null; la clave de `pxCompetenciaRows` es `codTienda:idProveedor`, no `idReferenciaPxCompetencia`; `pedidoUrgenteCantidades` importa el tipo desde `TablaPedidoUrgente`; `pxCompetenciaVinculos` importa el tipo desde el servicio; `MIN_CARACTERES` = 3 sigue como constantes distintas; `hayFiltroActivoPxListas` y `hayFiltroExtraPedidoUrgente` no son la misma; `descripcionPedidoTintometrico` sigue siendo `BASE - COD. X`; `fmtPromVtaUnDecimal` muestra siempre 1 decimal y `fmtCantidad` oculta el `,0`; Pedir Mercadería, Px Competencia, Pedidos A Fábrica y Ptos. Vtas. siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
48. src/lib (raiz) (8/13) — hecho — 1920 líneas revisadas, 3 oportunidades, 4 líneas borradas. Dudosos: el plan decía 1907 y el recuento dio 1920 (`sesion-arranque` 27 vs 14); `roundMargenPxListaPct` recorta a ≥ 0 y después redondea a 2, no es `redondear2`; `escaparRegex` de formato tintométrico también escapa `/` y `-`; `normalizeSelectSearchText` usa `toLocaleLowerCase("es")` y `normalizeForSearch` usa `toLowerCase`; `SucursalPedido`, `SucursalPreferida`, `SucursalTransf` y `SucursalTransfDepositos` son el mismo union con nombres distintos; `SUCURSAL_LABEL_PEDIDO` va en Title Case y `SUCURSAL_LABEL_TRANSF` en MAYÚSCULAS; `textoMatch` pasa a mayúsculas sin colapsar espacios; la descripción de Lista Productos sigue con el cuerpo inline de `normalizarTextoMayusculasEsAr`; `fmtNumeroTransferenciaInterna` usa `padStart`, no `pad2`; `stockTransferenciasClient` importa tipos desde servicios; `matchColoresEnDescripcion` no tiene uso de runtime; `revalidateListaPrecios` recorre otras rutas; Px Listas y Px Competencia, Calc. Litros y Px Tintométrico, Trans. Depósitos y Control Stock siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
49. src/lib/raiz a mercadopago (9/13) — hecho — 3105 líneas revisadas, 4 oportunidades, 10 líneas borradas. Dudosos: el plan decía 2960 y el recuento dio 3105 (`ui-classes` 406 vs 261); `unDecimal` de `facturaStockCobertura` trata no finitos y `redondearCantidadUnDecimal` no; `BALANCE_MODAL_TH_DERECHA_CLASS` y `TH_NUM_DERECHA_CLASS` son el mismo string y la guía nombra las dos; `BALANCE_MODAL_CELL_MIN_CLASS` y `CELDA_MIN_CLASS` también; `BALANCE_MODAL_TD_DERECHA_CLASS` suma `font-normal`; `wsfeDummy` trata un `ARCA_ENV` inválido como `homo` y `parseAmbiente` devuelve error; `leerPems` y `leerPemsConstancia` leen nombres ENV distintos; `vwTextPdfFuente` es el blob Base64 de las fuentes; `ventaMovimientosStock` y `facturaStockCobertura` importan el tipo desde el servicio; `useProductoCompuestoTienda` importa `aFilaComponente` desde el componente; `HEADER_ACCIONES_PANEL_CLASS` y otras constantes de `ui-classes` unen con `.join(" ")`; `vtasCobrosRoutes` importa `./appRoutes`; `usuarioSesion` usa `as Record<string, unknown>`; WSAA, WSFEv1 y Constancia, y env vs firma de Mercado Pago, siguen siendo clientes distintos; Facturas, Presupuestos y Crear, Lista Productos y Usuarios, Consulta Técnica y WhatsApp Prueba siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
50. src/lib/mercadopago a validations (10/13) — hecho — 2142 líneas revisadas, 4 oportunidades, 27 líneas borradas. Dudosos: `fechaIsoYmdSchema` sigue copiado en `tesoreriaMovimientos`, `mktPublicaciones` y `globalPtoVtas`; el `isoYmdSchema` de Envios y de Marketing valida el día gregoriano y el de Comp. Compras no; `nombreCobrosMetodoSchema` y `familiaNombreSchema` conservan el cuerpo de `normalizarTextoMayusculasEsAr`; el nombre de desc. especial usa `toUpperCase`, no `es-AR`; `refineAlMenosUnFiltroCategoria` y `refineAlMenosUnaCondicion` tienen mensajes distintos; IVA e IIBB siguen siendo libros distintos; `guardarRelacionObjetivoBalIvaSchema` solo está en IVA; Comp. Compras, Envios, Feriados, Cuotas, Cajas, Consulta Técnica y Mercado Pago Point siguen siendo contratos distintos; `listarTerminalesPoint` y `crearOrdenPoint` no tienen Action ni UI; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
51. src/lib/validations (11/13) — hecho — 2075 líneas revisadas, 8 oportunidades, 40 líneas borradas. Dudosos: `fechaIsoYmdSchema` sigue copiado en `tesoreriaMovimientos`; `urlHttpOpcionalSchema` sigue copiado en `sucursalCatalogo`; el `isoYmdSchema` de Factura usa el mensaje «Fecha inválida.» y no `fechaIsoYmdSchema`; Comp. Compras no valida el día gregoriano; `condicionIvaSchema` de Ptos. Vtas. y `clienteCondicionIvaSchema` de Envios no son idénticos; la URL de Drive es obligatoria y la de Envios tiene otro mensaje; `nombreCatalogoSchema` de Gastos usa `toUpperCase`, no `es-AR`; `iiBb` y `domicilioComercial` de Ptos. Vtas. no colapsan espacios; `comentariosFinBalGastoFinalSchema` no colapsa espacios; `ivaPoliticaFormSchema` usa `toUpperCase`; `crearFinBalGastoFinalSchemaBase` y `editarFinBalGastoFinalSchemaBase` repiten el `superRefine` dentro del mismo archivo; `primerErrorZod` de lista precios saltea strings vacíos; Marketing, Facturas, Presupuestos, Crear, Lista Productos, Ptos. Vtas., Cobros & Cx Financiero, Gastos y Mercado Pago Point siguen siendo contratos distintos; `listarTerminalesPoint` y `crearOrdenPoint` no tienen Action ni UI; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
52. src/lib/validations (12/13) — hecho — 1511 líneas revisadas, 6 oportunidades, 20 líneas borradas. Dudosos: `fechaFacturaIsoSchema` usa otro mensaje y no es `fechaIsoYmdSchema`; el `isoYmdSchema` de Factura usa «Fecha inválida.»; Comp. Compras no valida el día gregoriano; el nombre de Sucursales usa «Ingresá el nombre.» y tope 120; `nombreCobrosMetodoSchema` suma el transform de mayúsculas; `nombreCatalogoSchema` de Gastos usa `toUpperCase`; los flags SI/NO de proveedor se parecen dentro del mismo archivo; `motivoSchema` y `comentarioSchema` de transferencias tienen mensajes distintos; la unión de competidor de Px Listas se repite dentro del mismo archivo; los params de página de Tienda, Stock, Px Listas, Px Competencia y Pedidos no son el mismo objeto; `codTienda` de reposición y de confirmar/reservar stock no es `listaPreciosCodTiendaSchema`; Prisma en Actions de stock y reposición sigue aceptado en §5; Pedir Mercadería, Reposición, Control Stock, Trans. Depósitos, Px Listas, Px Competencia, Proveedores, Sucursales, Cajas, Titulares e IA Diseño siguen siendo contratos distintos; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
53. src/lib/validations a whatsapp (13/13) — hecho — 928 líneas revisadas, 2 oportunidades, 4 líneas borradas. Dudosos: `completarWhatsappIa` y `completarConsultaTecnica` se parecen dentro del mismo archivo, con topes, logs y reintento distintos; `sinAcento` de `armado` no es `normalizeForSearch`; el fetch de estado en `SincronizarCompetenciaModal` solo lee `running`; `telefonoWhatsappSchema` exige `+` y `telefonoWhatsappCanonico` no; WhatsApp Prueba y Consulta Técnica siguen siendo clientes distintos del mismo HTTP; Mercado Pago y WhatsApp siguen siendo firmas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
54. src/hooks — hecho — 70 líneas revisadas, 0 oportunidades, 0 líneas borradas. Dudosos: el poll no usa `fetchApiJson` porque el status de competencia no es el payload `{ ok, data }`; `ImportStatusIndicator` tiene otro intervalo y otro endpoint
55. src/types — hecho — 48 líneas revisadas, 0 oportunidades, 0 líneas borradas. Dudosos: `ProveedorResumen` solo se usa dentro de `producto.types`; `ProductoCompleto` y `ServiceResult` siguen en uso; `qrcode.d.ts` declara el módulo
56. scripts + alba-scraper + alba-scraper/src (1/2) — hecho — 2315 líneas revisadas, 5 oportunidades, 127 líneas borradas. Dudosos: `loadEnv` de `prisma.config.ts` parsea distinto; `parseArgs` de los one-shot tienen textos de ayuda distintos; el chequeo de `DATABASE_URL` de ejemplo tiene mensajes distintos; los `main` de create/migrate se parecen, con SQL y log distintos; varios scripts siguen importando `src/lib/db.ts`, que §5 da por reemplazado por Prisma y el archivo no está; la clave de `seed-px-listas-ref-mer-gar` es `codTienda:idProveedor`, no `idReferenciaPxCompetencia`; `catalog.ts` ya usa `utils` del scraper; `db:simulate-api-tienda` apunta a un archivo que no está; `rawUsage` de `audit-schema-usage` se calcula y no se imprime; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado
57. alba-scraper/src + alba-scraper (2/2) — hecho — 1137 líneas revisadas, 1 oportunidad, 12 líneas borradas. Dudosos: `hexToRgb` del scraper normaliza y puede devolver null, y el de `colorMuestraImagen` no valida; `hexToRgbString` repite el parseo de `hexToRgb` dentro de `utils`; `slugify` usa NFKD y no es `normalizeForSearch`; `writeCsvFile` no crea el directorio y `writeCsv` sí; `familiaVisual` devuelve `Azulado` en las dos ramas del mismo `if`; el comentario de `index.ts` dice salida `../output` y el default es `docs/IA_DISEÑO`; `jpeg-js.d.ts` declara `decode` y el scraper solo usa `encode`; no se corrió el scraper contra Alba; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

### 1. src/app/administrador a api (1/4)

- Estado: hecho
- Archivos: 60
- Líneas: 2658
- Líneas revisadas: 2658
- Oportunidades aplicadas: 7
- Líneas borradas por quedar obsoletas: 297
- Dudosos: ninguno

Archivos:

- src/app/administrador/cobros-desc/cobros-cajas/error.tsx (27 líneas)
- src/app/administrador/cobros-desc/cobros-cajas/page.tsx (30 líneas)
- src/app/administrador/cobros-desc/cobros-cx-fina/error.tsx (55 líneas)
- src/app/administrador/cobros-desc/cobros-cx-fina/page.tsx (36 líneas)
- src/app/administrador/cobros-desc/descuentos/page.tsx (53 líneas)
- src/app/administrador/cobros-desc/formas-pago-presupuesto/page.tsx (6 líneas)
- src/app/administrador/cobros-desc/margen-contribucion/page.tsx (37 líneas)
- src/app/administrador/cobros-desc/ptos-vtas/error.tsx (55 líneas)
- src/app/administrador/cobros-desc/ptos-vtas/page.tsx (39 líneas)
- src/app/administrador/cobros-desc/seguimiento-fiscal/error.tsx (27 líneas)
- src/app/administrador/cobros-desc/seguimiento-fiscal/page.tsx (36 líneas)
- src/app/administrador/estadisticas/error.tsx (53 líneas)
- src/app/administrador/estadisticas/proyecciones/page.tsx (51 líneas)
- src/app/administrador/estadisticas/ventas/error.tsx (58 líneas)
- src/app/administrador/estadisticas/ventas/page.tsx (39 líneas)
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
- src/app/administrador/proveedores/lista-prod-prov/page.tsx (40 líneas)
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
- src/app/api/facturacion/comprobantes/[id]/detalle/route.ts (46 líneas)
- src/app/api/import-lista-precios/resumen-pdf/route.ts (40 líneas)
- src/app/api/import-lista-precios/route.ts (92 líneas)
- src/app/api/import-lista-precios/status/route.ts (17 líneas)
- src/app/api/mercadopago/webhook/route.ts (49 líneas)
- src/app/api/notificaciones/[id]/confirmar-stock/route.ts (85 líneas)
- src/app/api/notificaciones/[id]/leida/route.ts (34 líneas)
- src/app/api/notificaciones/[id]/reservar-stock/route.ts (85 líneas)
- src/app/api/notificaciones/route.ts (26 líneas)
- src/app/api/parse-lista-precios-pdf/route.ts (72 líneas)
- src/app/api/pedidos-historia/[pedidoHistoriaId]/detalle/route.ts (62 líneas)
- src/app/api/px-listas/exportar/route.ts (28 líneas)
- src/app/api/stock/ajustes/route.ts (53 líneas)
- src/app/api/stock/comprobantes/[id]/route.ts (45 líneas)
- src/app/api/stock/movimientos/route.ts (42 líneas)
- src/app/api/stock/transf-depositos/route.ts (45 líneas)
- src/app/api/stock/transf-depositos/saldos/route.ts (39 líneas)
- src/app/api/stock/transferencias/[id]/[accion]/route.ts (55 líneas)
- src/app/api/stock/transferencias/[id]/route.ts (56 líneas)
- src/app/api/stock/transferencias/route.ts (46 líneas)
- src/app/api/sync-competencia-precios/cancel/route.ts (14 líneas)
- src/app/api/sync-competencia-precios/route.ts (200 líneas)
- src/app/api/sync-competencia-precios/status/route.ts (10 líneas)

### 2. src/app/api a raiz (2/4)

- Estado: hecho
- Archivos: 51
- Líneas: 2401
- Líneas revisadas: 2401
- Oportunidades aplicadas: 10
- Líneas borradas por quedar obsoletas: 317
- Dudosos: flujo-de-fondos arma el informe en la página; Control Stock, Calculadora Lts y Px Tintométrico llaman Actions con Prisma aceptado en §5; error de CC pública y global-error son UI propia

Archivos:

- src/app/api/whatsapp/webhook/route.ts (60 líneas)
- src/app/cc/[token]/error.tsx (25 líneas)
- src/app/cc/[token]/page.tsx (49 líneas)
- src/app/conductor/[token]/page.tsx (45 líneas)
- src/app/finanzas/balance/balance-iibb/page.tsx (29 líneas)
- src/app/finanzas/balance/balance-iva/page.tsx (39 líneas)
- src/app/finanzas/balance/balance-mensual/page.tsx (83 líneas)
- src/app/finanzas/balance/cx-fin-cobros/page.tsx (29 líneas)
- src/app/finanzas/balance/cx-merc-vend/page.tsx (30 líneas)
- src/app/finanzas/balance/gastos/page.tsx (103 líneas)
- src/app/finanzas/balance/page.tsx (25 líneas)
- src/app/finanzas/operaciones/comp-compras/page.tsx (53 líneas)
- src/app/finanzas/operaciones/venc-gastos/page.tsx (24 líneas)
- src/app/finanzas/page.tsx (7 líneas)
- src/app/finanzas/tesoreria/cajas/page.tsx (37 líneas)
- src/app/finanzas/tesoreria/flujo-de-fondos/page.tsx (201 líneas)
- src/app/finanzas/tesoreria/movimientos/page.tsx (18 líneas)
- src/app/ingresar/page.tsx (26 líneas)
- src/app/marketing/base-multimedia/base-multimedia/page.tsx (31 líneas)
- src/app/marketing/base-multimedia/colores-marca/page.tsx (23 líneas)
- src/app/marketing/page.tsx (7 líneas)
- src/app/marketing/publicaciones/calendario/page.tsx (49 líneas)
- src/app/marketing/publicaciones/ideas-contenido/page.tsx (26 líneas)
- src/app/marketing/publicaciones/objetivos/page.tsx (42 líneas)
- src/app/ventas/clientes/cuentas-corrientes/page.tsx (43 líneas)
- src/app/ventas/clientes/error.tsx (3 líneas)
- src/app/ventas/clientes/lista-clientes/page.tsx (27 líneas)
- src/app/ventas/compras/compras-emitidas/error.tsx (71 líneas)
- src/app/ventas/compras/compras-emitidas/page.tsx (133 líneas)
- src/app/ventas/compras/compras-recepcionadas/page.tsx (75 líneas)
- src/app/ventas/compras/pedir-mercaderia/page.tsx (117 líneas)
- src/app/ventas/compras/tintometrico/page.tsx (24 líneas)
- src/app/ventas/envios/conductor/page.tsx (38 líneas)
- src/app/ventas/envios/error.tsx (56 líneas)
- src/app/ventas/envios/programados/page.tsx (41 líneas)
- src/app/ventas/herramientas/buscar-cod-imagen/page.tsx (74 líneas)
- src/app/ventas/herramientas/calculadora-lts/page.tsx (18 líneas)
- src/app/ventas/herramientas/disenar/page.tsx (62 líneas)
- src/app/ventas/page.tsx (32 líneas)
- src/app/ventas/stock/control-stock/page.tsx (97 líneas)
- src/app/ventas/stock/movimientos/error.tsx (59 líneas)
- src/app/ventas/stock/movimientos/page.tsx (15 líneas)
- src/app/ventas/stock/transf-depositos/page.tsx (20 líneas)
- src/app/ventas/ventas/comprobantes/page.tsx (38 líneas)
- src/app/ventas/ventas/consulta-tecnica/page.tsx (32 líneas)
- src/app/ventas/ventas/crear/page.tsx (72 líneas)
- src/app/ventas/ventas/error.tsx (52 líneas)
- src/app/ventas/ventas/presupuestos/page.tsx (37 líneas)
- src/app/ventas/ventas/px-sugeridos/page.tsx (7 líneas)
- src/app/ventas/ventas/px-tintometrico/page.tsx (18 líneas)
- src/app/global-error.tsx (79 líneas)

### 3. src/app (raiz) — globals.css (3/4)

- Estado: hecho
- Archivos: 1
- Líneas: 3040
- Líneas revisadas: 3040
- Oportunidades aplicadas: 0
- Líneas borradas por quedar obsoletas: 0
- Dudosos: `.boton-encubierto`, `.header-notificaciones-trigger--vacio` y `.tabla-head-paso*` no aparecen en TS; `.input-filtro-unificado` está definido dos veces en el mismo archivo; `--brand` / `--accent2` / `--action` se redefinen al final

Archivos:

- src/app/globals.css (3040 líneas)

### 4. src/app (raiz) (4/4)

- Estado: hecho
- Archivos: 2
- Líneas: 77
- Líneas revisadas: 77
- Oportunidades aplicadas: 1
- Líneas borradas por quedar obsoletas: 5
- Dudosos: AppShell oculta el slidenav con conductor interno, no con `/conductor/*`; px-sugeridos redirige al hub porque la función se eliminó

Archivos:

- src/app/layout.tsx (70 líneas)
- src/app/page.tsx (7 líneas)

### 5. src (raiz)

- Estado: hecho
- Archivos: 1
- Líneas: 113
- Líneas revisadas: 113
- Oportunidades aplicadas: 0
- Líneas borradas por quedar obsoletas: 0
- Dudosos: los visores CC y Conductor se parecen dentro del mismo archivo; las opciones de la cookie de arranque repiten `cookieVisorOptions` en el mismo archivo

Archivos:

- src/middleware.ts (113 líneas)

### 6. src/components/ui a shared (1/18)

- Estado: hecho
- Archivos: 40
- Líneas: 5277
- Líneas revisadas: 5277
- Oportunidades aplicadas: 2
- Líneas borradas por quedar obsoletas: 129
- Dudosos: `DuxSyncStyleButton` sigue en la guía y no aparece en src; la máscara POS se parece en `MontoArInput` y `PorcentajeCentInput`; `ModalTablaConFiltros` repite el encabezado tres veces en el mismo archivo

Archivos:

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
- src/components/shared/AppModal.tsx (180 líneas)
- src/components/shared/catalogo-finder/CatalogoFinderColumn.tsx (130 líneas)
- src/components/shared/catalogo-finder/CatalogoFinderEmpty.tsx (13 líneas)
- src/components/shared/catalogo-finder/CatalogoFinderRow.tsx (357 líneas)
- src/components/shared/CeldaDifPct.tsx (21 líneas)
- src/components/shared/ClassicFilteredTableLayout.tsx (115 líneas)
- src/components/shared/ClassicPageHeader.tsx (13 líneas)
- src/components/shared/CodColorTintometricoInput.tsx (73 líneas)
- src/components/shared/EnteroStepperInput.tsx (269 líneas)
- src/components/shared/FiltroBusquedaInput.tsx (76 líneas)
- src/components/shared/FiltroMultiSelect.tsx (222 líneas)
- src/components/shared/FiltroRangoFechasCalendarioModal.tsx (233 líneas)
- src/components/shared/HeaderAccionesMenu.tsx (155 líneas)
- src/components/shared/LineaLecturaModal.tsx (20 líneas)
- src/components/shared/MensajeProceso.tsx (121 líneas)
- src/components/shared/ModalFeedbackRegion.tsx (61 líneas)
- src/components/shared/ModalMicroLabel.tsx (38 líneas)
- src/components/shared/ModalSiNoChoice.tsx (41 líneas)
- src/components/shared/ModalTablaConFiltros.tsx (690 líneas)
- src/components/shared/MontoArInput.tsx (188 líneas)
- src/components/shared/NotificacionesHeaderButton.tsx (320 líneas)
- src/components/shared/NotificacionesModal.tsx (223 líneas)
- src/components/shared/NotificacionUrgenteCartel.tsx (77 líneas)
- src/components/shared/NumeroComprobanteBloquesInput.tsx (93 líneas)
- src/components/shared/PageSectionHeader.tsx (98 líneas)
- src/components/shared/PaginacionClient.tsx (94 líneas)
- src/components/shared/PaginacionTabla.tsx (104 líneas)
- src/components/shared/PorcentajeCentInput.tsx (309 líneas)

### 7. src/components/shared a asistente-ia (2/18)

- Estado: hecho
- Archivos: 28
- Líneas: 5916
- Líneas revisadas: 5916
- Oportunidades aplicadas: 3
- Líneas borradas por quedar obsoletas: 45
- Dudosos: `fmtNumero` local de SobreStock no redondea como `@/lib/format`; `etiquetaProveedor` de Reposición usa `[prefijo] nombre` y `—`; la máscara POS se parece en `PorcentajeEnteroMaskInput` y `PxListaEnteroInput`; Diseñar Colores repite las listas radio en el mismo archivo; `configBuscarCodigo` llega y no se usa; Familias busca al lado del filtro FICHA TECNICA, sin `+`; el stepper de SobreStock no es `EnteroStepperInput`; `SidebarAreaSwitcher` sigue con setState en effect

Archivos:

- src/components/shared/PorcentajeEnteroMaskInput.tsx (275 líneas)
- src/components/shared/ProcesoPaso.tsx (72 líneas)
- src/components/shared/PxListaEnteroInput.tsx (124 líneas)
- src/components/shared/ReposicionProveedorPrioritarioModal.tsx (215 líneas)
- src/components/shared/SelectSearchInput.tsx (57 líneas)
- src/components/shared/SidebarAreaSwitcher.tsx (182 líneas)
- src/components/shared/SobreStockReposicionAdvertenciaModal.tsx (387 líneas)
- src/components/shared/TablaCeldaTextoCompleto.tsx (118 líneas)
- src/components/shared/TablaControlItem.tsx (102 líneas)
- src/components/shared/TablaSubencabezadoSeccionRow.tsx (51 líneas)
- src/components/shared/TableEmptyState.tsx (104 líneas)
- src/components/shared/ToolbarActionButton.tsx (120 líneas)
- src/components/layout/AdministracionAccordionNav.tsx (165 líneas)
- src/components/layout/AppShell.tsx (59 líneas)
- src/components/layout/ImportStatusIndicator.tsx (83 líneas)
- src/components/layout/Sidebar.tsx (440 líneas)
- src/components/layout/SidebarModulosRecuadro.tsx (200 líneas)
- src/components/providers/TooltipProvider.tsx (11 líneas)
- src/components/FilterBar.tsx (169 líneas)
- src/components/asistente-ia/AsistenteIaBuscarColorImagenPageClient.tsx (370 líneas)
- src/components/asistente-ia/AsistenteIaDisenarColoresVista.tsx (694 líneas)
- src/components/asistente-ia/AsistenteIaFuncionTile.tsx (47 líneas)
- src/components/asistente-ia/AsistenteIaProcesoPaso.tsx (12 líneas)
- src/components/asistente-ia/CuentagotasImagenMuestra.tsx (323 líneas)
- src/components/asistente-ia/GestionarProdIaDisenoCatalogoNombreModal.tsx (509 líneas)
- src/components/asistente-ia/GestionarProdIaDisenoHubModal.tsx (128 líneas)
- src/components/asistente-ia/GestionarProdIaDisenoPrompModal.tsx (643 líneas)
- src/components/asistente-ia/GestionarProdIaDisenoPrompVarsModal.tsx (256 líneas)

### 8. src/components/desc-promos a estadisticas-productos (3/18)

- Estado: hecho
- Archivos: 21
- Líneas: 5653
- Líneas revisadas: 5653
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 53
- Dudosos: `clienteCoincideBusqueda` del wizard no es `matchByMultiTerm` (la guía pide coincidencia parcial en nombre y CEL); `EnviosMapsLink` y `EnviosTelLink` comparten chrome de finder y distinto vacío; `CeldaTilte` de Programados es local; `fmtCosto` de Descuentos no se copia; `leerPdfComprobante` solo lo usa el wizard; `onEditar`/`onEliminar` de `SeleccionarPintorModal` llegan y no se usan (`mostrarAcciones={false}`); el botón ENTREGADO de Programados usa `bg-emerald-600`; `PedidoHistoriaDetalleModal` abre el calendario con otro flujo (`focus` + `showPicker` sin `click`); `VerProductoTiendaModal` y otros modales repiten el título de sección sin el helper `Seccion`

Archivos:

- src/components/desc-promos/CrearEditarDescPromoModal.tsx (1114 líneas)
- src/components/desc-promos/DescPromoAgregarProductosModal.tsx (100 líneas)
- src/components/desc-promos/DescPromosPageClient.tsx (545 líneas)
- src/components/desc-promos/EliminarDescPromoModal.tsx (81 líneas)
- src/components/desc-promos/VerDescPromoModal.tsx (217 líneas)
- src/components/envios/CrearEditarClienteModal.tsx (748 líneas)
- src/components/envios/CrearEditarEnviosDireccionModal.tsx (200 líneas)
- src/components/envios/CrearEnvioWizardModal.tsx (846 líneas)
- src/components/envios/EnviosConductorDireccionesModal.tsx (231 líneas)
- src/components/envios/EnviosConductorPageClient.tsx (361 líneas)
- src/components/envios/EnviosFechaHorarioCampos.tsx (195 líneas)
- src/components/envios/EnviosMapsLink.tsx (41 líneas)
- src/components/envios/EnviosPageClient.tsx (525 líneas)
- src/components/envios/EnviosPintorConsumidoresButton.tsx (36 líneas)
- src/components/envios/EnviosProyectoListadoLineas.tsx (30 líneas)
- src/components/envios/EnviosTelLink.tsx (25 líneas)
- src/components/envios/EnviosWizardPasos.tsx (56 líneas)
- src/components/envios/leerPdfComprobante.ts (25 líneas)
- src/components/envios/SeleccionarPintorModal.tsx (101 líneas)
- src/components/envios/VerEnvioModal.tsx (142 líneas)
- src/components/estadisticas-productos/EstVtasFiltroTiempoSelect.tsx (34 líneas)

### 9. src/components/estadisticas-productos (4/18)

- Estado: hecho
- Archivos: 9
- Líneas: 5861
- Líneas revisadas: 5841
- Oportunidades aplicadas: 9
- Líneas borradas por quedar obsoletas: 326
- Dudosos: el plan decía 5861 y el recuento dio 5841 (`GestionarEstPorProdColoresModal` 331 vs 351); `etiquetaMesesSeleccionados` de Vtas por Prod. y de Ptos no es la misma; Cat Monto y Cat M.C. comparten cascarón y el tacho, con campos distintos; `ContornoProyectado` solo está en el gráfico de tiempo; `parsePesos` / `PesosEditable` solo están en Cat Monto; Días Feriados es un modal propio; los gráficos se siguen armando en el cliente

Archivos:

- src/components/estadisticas-productos/EstVtasGraficoBarrasMensual.tsx (621 líneas)
- src/components/estadisticas-productos/EstVtasGraficoTopProductos.tsx (205 líneas)
- src/components/estadisticas-productos/EstVtasGraficoVarianteBarras.tsx (731 líneas)
- src/components/estadisticas-productos/EstVtasPageClient.tsx (1912 líneas)
- src/components/estadisticas-productos/EstVtasPtosCobrosGrafico.tsx (452 líneas)
- src/components/estadisticas-productos/EstVtasPtosCobrosPageClient.tsx (966 líneas)
- src/components/estadisticas-productos/GestionarCatMontoVtasModal.tsx (313 líneas)
- src/components/estadisticas-productos/GestionarDiasFeriadosProyeccionModal.tsx (310 líneas)
- src/components/estadisticas-productos/GestionarEstPorProdColoresModal.tsx (351 líneas)

### 10. src/components/estadisticas-productos a facturacion (5/18)

- Estado: hecho
- Archivos: 12
- Líneas: 5319
- Líneas revisadas: 5275
- Oportunidades aplicadas: 11
- Líneas borradas por quedar obsoletas: 147
- Dudosos: el plan decía 5319 y el recuento dio 5275; `SELECT_TRIGGER_CLASS` es un alias de una línea; Presentacion y Unidades siguen siendo catálogos distintos; el typeahead de Crear suma la columna Editar; los botones PDF de PdfAccion y Generar no son el mismo bloque; la tabla ASIGNAR de CobroDetalle y de Cobros NC no es idéntica; la fecha de acreditación se repite dentro de CobrosModal; Familias usa `max-h-[55vh]` y Competidores otro orden de clases en el `ul`; `COBRO_RESUMEN_FILA_CLASS` de Cobros es de 2 columnas y el de Generar de 3; `etiquetaCondicionIvaCliente` solo está en Lista Clientes; Cuenta Corriente no usa `FacturaClienteTypeahead` porque busca también con consulta numérica

Archivos:

- src/components/estadisticas-productos/GestionarEstPorProdPresentacionModal.tsx (702 líneas)
- src/components/estadisticas-productos/GestionarEstPorProdUnPresentacionModal.tsx (415 líneas)
- src/components/facturacion/FacturaBusquedaAvanzadaModal.tsx (324 líneas)
- src/components/facturacion/FacturaClienteAsociadosDetalle.tsx (64 líneas)
- src/components/facturacion/FacturaClienteProyectosDetalle.tsx (118 líneas)
- src/components/facturacion/FacturaClientesListaPageClient.tsx (530 líneas)
- src/components/facturacion/FacturaClienteTypeahead.tsx (263 líneas)
- src/components/facturacion/FacturaCobroDetalleModal.tsx (291 líneas)
- src/components/facturacion/FacturaComprobanteCobrosModal.tsx (922 líneas)
- src/components/facturacion/FacturaComprobanteDetalleModal.tsx (308 líneas)
- src/components/facturacion/FacturaComprobantePdfAccionModal.tsx (179 líneas)
- src/components/facturacion/FacturaCrearLineasBlock.tsx (1203 líneas)

### 11. src/components/facturacion (6/18)

- Estado: hecho
- Archivos: 6
- Líneas: 5773
- Líneas revisadas: 5661
- Oportunidades aplicadas: 7
- Líneas borradas por quedar obsoletas: 227
- Dudosos: el plan decía 5773 y el recuento dio 5661; el typeahead de Crear sigue distinto (`+`, CONSUMIDOR FINAL y lápiz) y solo el panel pasó a `FacturaClienteTypeaheadLista`; Cuenta Corriente sigue buscando con consulta numérica; el filtro de período de Listado y de CC no es el mismo; `etiquetaFormaPagoCobroItem` y `etiquetaFormaPagoCobroRegistrado` no son iguales; `persistirCobro` de Cobros y `cobroDesdeFormulario` de Generar no son el mismo bloque; los botones PDF de PdfAccion y Generar no son el mismo bloque; `SelectorFormaPagoDescuento` y `SelectorPasosFormaPagoCobro` siguen flujos distintos; el botón de cajas de Pago CC proveedores es más ancho; las etiquetas de proveedor de Generar Pedido usan `line-clamp-3`; `COBRO_RESUMEN_FILA_CLASS` de Cobros es de 2 columnas y el de Generar de 3; `FacturaLineaComentarioModal` es propio

Archivos:

- src/components/facturacion/FacturaCrearPageClient.tsx (1343 líneas)
- src/components/facturacion/FacturaCuentaCorrientePageClient.tsx (1455 líneas)
- src/components/facturacion/FacturaDescuentoModal.tsx (780 líneas)
- src/components/facturacion/FacturaGenerarComprobanteModal.tsx (774 líneas)
- src/components/facturacion/FacturaLineaComentarioModal.tsx (88 líneas)
- src/components/facturacion/FacturaListadoPageClient.tsx (1333 líneas)

### 12. src/components/facturacion a finanzas (7/18)

- Estado: hecho
- Archivos: 28
- Líneas: 5996
- Líneas revisadas: 5992
- Oportunidades aplicadas: 6
- Líneas borradas por quedar obsoletas: 229
- Dudosos: el plan decía 5996 y el recuento dio 5992; `fmtPct` de Ventas trata solo el total 0 y el de PorRubro trata `<= 0`; `fmtMonto` del historial no pone el signo del negativo; el ajuste de saldo IVA y el AJUSTE SALDO del libro son flujos distintos; el pago CC de cliente y el de proveedores son pantallas distintas; el catálogo de gastos y el gasto final son altas distintas; el título de Flujo De Fondo suma `shrink-0`; los títulos de Análisis Cat. suman `px-1 pb-2`

Archivos:

- src/components/facturacion/FacturaMovimientosVentaModal.tsx (684 líneas)
- src/components/facturacion/FacturaPagoCuentaCorrienteModal.tsx (391 líneas)
- src/components/facturacion/FacturaPrioridadOfertaModal.tsx (154 líneas)
- src/components/facturacion/FacturaProductoBusquedaLista.tsx (180 líneas)
- src/components/facturacion/FacturaProductoStockCelda.tsx (42 líneas)
- src/components/facturacion/FacturaProductoStockModal.tsx (238 líneas)
- src/components/facturacion/FacturaPxSugeridosModal.tsx (75 líneas)
- src/components/facturacion/FacturaSaldoClienteModal.tsx (61 líneas)
- src/components/facturacion/FacturaTintometricoModal.tsx (245 líneas)
- src/components/facturacion/SelectorPasosFormaPagoCobro.tsx (232 líneas)
- src/components/finanzas/ActualizarMontoCajaTesoreriaModal.tsx (135 líneas)
- src/components/finanzas/AjustarSaldoBalIvaModal.tsx (166 líneas)
- src/components/finanzas/AjusteSaldoLibroControl.tsx (141 líneas)
- src/components/finanzas/BalanceMensualDetallePorRubroModal.tsx (281 líneas)
- src/components/finanzas/BalanceMensualDetalleResultadoModal.tsx (122 líneas)
- src/components/finanzas/BalanceMensualDetalleVentasModal.tsx (130 líneas)
- src/components/finanzas/BalanceMensualGastoHistoricoModal.tsx (428 líneas)
- src/components/finanzas/CalculoCxTotalFinAnaCosFinaModal.tsx (93 líneas)
- src/components/finanzas/CeldaVerComprobante.tsx (45 líneas)
- src/components/finanzas/ChequesEmitidosCajaTesoreriaModal.tsx (268 líneas)
- src/components/finanzas/ControlComprobantesPageClient.tsx (83 líneas)
- src/components/finanzas/CrearEditarFinBalCatalogoItemModal.tsx (240 líneas)
- src/components/finanzas/CrearEditarFinBalGastoFinalModal.tsx (681 líneas)
- src/components/finanzas/DetalleMovimientoTesoreriaCuerpo.tsx (85 líneas)
- src/components/finanzas/EditarCajaTesoreriaModal.tsx (380 líneas)
- src/components/finanzas/EditarFinAnaCosFinaModal.tsx (199 líneas)
- src/components/finanzas/EliminarCajaTesoreriaModal.tsx (93 líneas)
- src/components/finanzas/EliminarFinBalCatalogoItemModal.tsx (124 líneas)

### 13. src/components/finanzas (8/18)

- Estado: hecho
- Archivos: 15
- Líneas: 5764
- Líneas revisadas: 5709
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 66
- Dudosos: el plan decía 5764 y el recuento dio 5709; IVA y IIBB siguen siendo pantallas distintas; el año de IVA siempre está elegido y el de IIBB es opcional; el confirm de borrado de ajuste se parece, con DÉBITO/CRÉDITO distinto; los eliminar de gasto final y de imputación tienen copy y action distintos; `etiquetaMesesSeleccionados` de Gastos y de Estadísticas no es la misma; `TD_NUM` de Gastos, Flujo y Cajas no lleva `celda-numero`; el pie de Cx Merc. Vend. usa otro orden de clases; Fondos no tiene `LimpiarFiltrosButton`; Cobros & Cx Financiero y Fondos usan `input-filtro-unificado` en vez de `SELECT_TRIGGER_FILTER_CLASS`

Archivos:

- src/components/finanzas/EliminarFinBalGastoFinalModal.tsx (91 líneas)
- src/components/finanzas/EliminarFinBalGastoMensualModal.tsx (80 líneas)
- src/components/finanzas/FiltrosFinBalCx.tsx (207 líneas)
- src/components/finanzas/FinAnaCosFinaPageClient.tsx (339 líneas)
- src/components/finanzas/FinAnaMargenContribucionPageClient.tsx (709 líneas)
- src/components/finanzas/FinanzasBalanceGastosPageClient.tsx (674 líneas)
- src/components/finanzas/FinanzasBalanceMensualPageClient.tsx (908 líneas)
- src/components/finanzas/FinanzasTesoreriaMovimientosPageClient.tsx (560 líneas)
- src/components/finanzas/FinanzasTesoreriaPageClient.tsx (347 líneas)
- src/components/finanzas/FinanzasVencimientosGastosPageClient.tsx (66 líneas)
- src/components/finanzas/FinanzasVencPorFechaPageClient.tsx (300 líneas)
- src/components/finanzas/FinBalBalanceIibbPageClient.tsx (489 líneas)
- src/components/finanzas/FinBalBalanceIvaPageClient.tsx (597 líneas)
- src/components/finanzas/FinBalCxFinCobrosPageClient.tsx (178 líneas)
- src/components/finanzas/FinBalCxMercVendPageClient.tsx (219 líneas)

### 14. src/components/finanzas (9/18)

- Estado: hecho
- Archivos: 14
- Líneas: 5742
- Líneas revisadas: 5497
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 146
- Dudosos: el plan decía 5742 y el recuento dio 5497; Entidades, Métodos, Cuotas, Tipo Caja y Formas Pago siguen siendo catálogos distintos; Competidores usa Configurar en el lápiz; Titulares usa otro chrome de botones; Cat Monto y Cat M.C. siguen con máscaras $ vs %; `PlazoSelect` de vencimientos es local; `fmtDecimal` de fórmulas es local; el gráfico MC se arma en el cliente; Nueva Caja ya usaba `CajaTesoreriaCamposForm`; Gestionar Gastos bloquea el padre con `hijoAbierto`

Archivos:

- src/components/finanzas/FinBalGastosCatalogoPageClient.tsx (828 líneas)
- src/components/finanzas/GastoUnicoBalanceModal.tsx (539 líneas)
- src/components/finanzas/GestionarCategoriasMargenContribucionModal.tsx (457 líneas)
- src/components/finanzas/GestionarCuotasFinAnaCosFinaModal.tsx (375 líneas)
- src/components/finanzas/GestionarGlobalPtoVtasModal.tsx (464 líneas)
- src/components/finanzas/GestionarMarcasFinAnaCosFinaModal.tsx (384 líneas)
- src/components/finanzas/GestionarMetodosFinAnaCosFinaModal.tsx (346 líneas)
- src/components/finanzas/GestionarPagosFinAnaCosFinaModal.tsx (706 líneas)
- src/components/finanzas/GestionarTesoreriaTipoCajaModal.tsx (421 líneas)
- src/components/finanzas/GestionarVencimientosProveedorModal.tsx (203 líneas)
- src/components/finanzas/GestionCxYFormulasMargenContribucionModal.tsx (133 líneas)
- src/components/finanzas/GraficoMcVsPorcUtilidad.tsx (478 líneas)
- src/components/finanzas/IvaDiscriminaCargaMesModal.tsx (114 líneas)
- src/components/finanzas/NuevaCajaTesoreriaModal.tsx (294 líneas)

### 15. src/components/finanzas a marketing (10/18)

- Estado: hecho
- Archivos: 22
- Líneas: 5826
- Líneas revisadas: 5831
- Oportunidades aplicadas: 6
- Líneas borradas por quedar obsoletas: 46
- Dudosos: el plan decía 5826 y el recuento dio 5831; Pago IVA/IIBB, Pago CC proveedores y Transferencia siguen siendo flujos distintos; `etiquetaCajaFila` de Transferencia no es `etiquetaCajaTesoreria`; `fmtMonto` de Comp. Compras recibe texto y vacío si no es número; `ColgroupAnchos` de Flujo usa clases, no porcentajes; las tarjetas de Gastos, Cajas y Comp. Compras se parecen y no son la misma función; `TD_NUM` de Gastos, Flujo y Cajas no lleva `celda-numero`; el textarea de Color Marca suma `resize-y` y `min-h-[4.5rem]`; WhatsApp, Consulta Técnica y el wizard de Envios usan otro textarea; el login y el resultado de importación son pantallas propias; las altas de Marketing siguen siendo pantallas distintas; los gráficos MC se arman en el cliente

Archivos:

- src/components/finanzas/PagoCuentaCorrienteProveedoresModal.tsx (633 líneas)
- src/components/finanzas/PagoIvaBalIvaModal.tsx (173 líneas)
- src/components/finanzas/RegistrarMontoPagoFinBalGastoMensualModal.tsx (271 líneas)
- src/components/finanzas/RelacionObjetivoBalIvaModal.tsx (101 líneas)
- src/components/finanzas/ResumenAcreditacionCajaModal.tsx (199 líneas)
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
- src/components/ingreso/IngresarPageClient.tsx (297 líneas)
- src/components/marketing/CrearEditarMktColorMarcaModal.tsx (183 líneas)
- src/components/marketing/CrearEditarMktContenidoUrlDriveModal.tsx (186 líneas)
- src/components/marketing/CrearEditarMktIdeaDetalleModal.tsx (144 líneas)
- src/components/marketing/CrearEditarMktIdeaSeccionModal.tsx (127 líneas)

### 16. src/components/marketing a pedido-a-fabrica (11/18)

- Estado: hecho
- Archivos: 21
- Líneas: 5797
- Líneas revisadas: 5719
- Oportunidades aplicadas: 3
- Líneas borradas por quedar obsoletas: 8
- Dudosos: el plan decía 5797 y el recuento dio 5719; Base Multimedia y Colores Marca siguen siendo pantallas distintas; los vacíos de esas tablas no se extrajeron; los GESTIONAR de Marketing siguen con placeholders distintos y sin `InputNombreMayusculas`; `MktMultiSelectCatalogo` no es `FiltroMultiSelect`; STOCK QUEBRADO y PROM. VTA. siguen en el cliente; `fmtPromVtaUnDecimal` solo está en Detalle Sucursales; `CampoLectura` de Ver detalle es local; `totalPorSucursalesPedidoAFabrica` se exporta y solo se usa en el mismo archivo; el total de `TablaComponentesCompuesto` usa `celda-numero` sin `celda-datos`

Archivos:

- src/components/marketing/CrearEditarMktPublicacionModal.tsx (365 líneas)
- src/components/marketing/EliminarMktIdeaModal.tsx (91 líneas)
- src/components/marketing/EliminarMktPublicacionModal.tsx (77 líneas)
- src/components/marketing/GestionarMktCatalogoNombreModal.tsx (409 líneas)
- src/components/marketing/GestionarMktContenidoDriveTipoModal.tsx (332 líneas)
- src/components/marketing/MarketingBaseMultimediaPageClient.tsx (350 líneas)
- src/components/marketing/MarketingCalendarioPageClient.tsx (247 líneas)
- src/components/marketing/MarketingColoresMarcaPageClient.tsx (288 líneas)
- src/components/marketing/MarketingIdeasPageClient.tsx (243 líneas)
- src/components/marketing/MarketingObjetivosPageClient.tsx (521 líneas)
- src/components/marketing/MktCalendarioPublicacionesGrid.tsx (300 líneas)
- src/components/marketing/MktMultiSelectCatalogo.tsx (145 líneas)
- src/components/marketing/MktPublicacionesCuadroMando.tsx (283 líneas)
- src/components/marketing/MktPublicacionesDiaModal.tsx (149 líneas)
- src/components/marketing/MktRedSocialIcon.tsx (118 líneas)
- src/components/marketing/VerMktIdeaDetalleModal.tsx (65 líneas)
- src/components/marketing/VerMktIdeaSeccionModal.tsx (51 líneas)
- src/components/pedido-a-fabrica/DetalleSucursalesPedidoAFabricaModal.tsx (196 líneas)
- src/components/pedido-a-fabrica/InfoPromedioPedidoAFabricaModal.tsx (211 líneas)
- src/components/pedido-a-fabrica/PedidoAFabricaPageClient.tsx (821 líneas)
- src/components/pedido-a-fabrica/TablaPedidoAFabrica.tsx (535 líneas)

### 17. src/components/pedidos (12/18)

- Estado: hecho
- Archivos: 18
- Líneas: 5823
- Líneas revisadas: 5825
- Oportunidades aplicadas: 7
- Líneas borradas por quedar obsoletas: 67
- Dudosos: el plan decía 5823 y el recuento dio 5825; `fmtPesos` de Descuentos Aplicados trata null y usa `fmtPrecio`; `fmtFechaIso` de Ver Pedido devuelve `—` si falta la fecha; Pedir Mercadería, Compras y el historial siguen siendo pantallas distintas; el alta tintométrica vieja sigue con `BASE - COD. X`; Generar Pedido recibe `proveedores` / `defaultSucursal` / `defaultTipos` y no los usa; Pedido Tintométrico filtra en el cliente; la recepción abre el calendario con `focus` + `showPicker`; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/components/pedidos/AgregarProductosModal.tsx (209 líneas)
- src/components/pedidos/AgregarTintometricoModal.tsx (301 líneas)
- src/components/pedidos/BorrarReposicionPedirModal.tsx (76 líneas)
- src/components/pedidos/CantPedirMercaderiaModal.tsx (282 líneas)
- src/components/pedidos/ComprasPageClient.tsx (273 líneas)
- src/components/pedidos/ConfigurarReposicionModal.tsx (78 líneas)
- src/components/pedidos/FiltrosCompras.tsx (158 líneas)
- src/components/pedidos/FiltrosHistorialPedidos.tsx (213 líneas)
- src/components/pedidos/FiltrosPedidoUrgente.tsx (263 líneas)
- src/components/pedidos/GenerarPedidoToolbarButton.tsx (663 líneas)
- src/components/pedidos/HistorialPedidosPageClient.tsx (342 líneas)
- src/components/pedidos/NuevoItemTintometricoModal.tsx (375 líneas)
- src/components/pedidos/PedidoHistoriaBorrarConfirmModal.tsx (84 líneas)
- src/components/pedidos/PedidoHistoriaDetalleModal.tsx (1452 líneas)
- src/components/pedidos/PedidoHistoriaLecturaModal.tsx (326 líneas)
- src/components/pedidos/PedidoTintometricoPageClient.tsx (408 líneas)
- src/components/pedidos/PedirMercaderiaPageClient.tsx (304 líneas)
- src/components/pedidos/PosicionIvaComparacionAutoRefresh.tsx (16 líneas)

### 18. src/components/pedidos a proveedores (13/18)

- Estado: hecho
- Archivos: 23
- Líneas: 5832
- Líneas revisadas: 5812
- Oportunidades aplicadas: 3
- Líneas borradas por quedar obsoletas: 190
- Dudosos: el plan decía 5832 y el recuento dio 5812; Competidores usa Configurar en el lápiz; Comp. Para Vta. y Comp. Para Compra siguen siendo pantallas distintas; `fmtPorcUtilidad` redondea antes de formatear y `fmtPorc` del detalle no; `fmtCostoCompra` solo está en AnalisisCatClient; el radio `.selector-cuadro` de Comp. Para Compra no es la casilla del selector; el debounce de esos selectores es 300 ms, sin el `commitDelayMs` de `useFiltrosConBusqueda`; `TablaPedidoUrgente` solo exporta tipos y sigue en uso; las listas de Agregar familia y Agregar ítem se parecen y no son el mismo bloque; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/components/pedidos/ReposicionConfigForm.tsx (569 líneas)
- src/components/pedidos/SeleccionarBaseTintometricaModal.tsx (135 líneas)
- src/components/pedidos/SelectorProductosReposicionModal.tsx (276 líneas)
- src/components/pedidos/TablaPedidoUrgente.tsx (34 líneas)
- src/components/pedidos/TablaPedirMercaderia.tsx (310 líneas)
- src/components/precios-competencia/AgregarProveedorUrlCompetenciaModal.tsx (89 líneas)
- src/components/precios-competencia/AltaCompetidorModal.tsx (113 líneas)
- src/components/precios-competencia/AsociarUrlsCompetenciaModal.tsx (575 líneas)
- src/components/precios-competencia/CompetenciaExtraccionReglasEditor.tsx (174 líneas)
- src/components/precios-competencia/CompetenciaSyncProgresoBanner.tsx (40 líneas)
- src/components/precios-competencia/CompetidorProveedorNombrePaginaFields.tsx (116 líneas)
- src/components/precios-competencia/ConfiguracionCompetidorModal.tsx (143 líneas)
- src/components/precios-competencia/GestionCompetidoresModal.tsx (189 líneas)
- src/components/precios-competencia/RelevamientoUltimoMensaje.tsx (92 líneas)
- src/components/precios-competencia/SincronizarCompetenciaModal.tsx (259 líneas)
- src/components/proveedores/analisis-cat/AgregarFamiliaAnalisisCatModal.tsx (136 líneas)
- src/components/proveedores/analisis-cat/AgregarItemCompraAnalisisCatModal.tsx (249 líneas)
- src/components/proveedores/analisis-cat/AnalisisCatClient.tsx (1657 líneas)
- src/components/proveedores/analisis-cat/DetalleCalculoFamiliaAnalisisCatModal.tsx (154 líneas)
- src/components/proveedores/analisis-cat/NuevaCombinacionAnalisisCatModal.tsx (233 líneas)
- src/components/proveedores/analisis-cat/NuevoItemCompraAnalisisCatModal.tsx (53 líneas)
- src/components/proveedores/analisis-cat/PrioridadEstrategicaAnalisisCatModal.tsx (79 líneas)
- src/components/proveedores/analisis-cat/PxCompetenciaReferenciaModal.tsx (157 líneas)

### 19. src/components/proveedores (14/18)

- Estado: hecho
- Archivos: 20
- Líneas: 5918
- Líneas revisadas: 5914
- Oportunidades aplicadas: 3
- Líneas borradas por quedar obsoletas: 66
- Dudosos: el plan decía 5918 y el recuento dio 5914; EliminarListaPrecioModal y el confirm de ConvertirPdf se parecen, con copy distinto; los Select de proveedor de Imp. Lista CSV y PDF no son el mismo placeholder; `fmtPrecioTabla` usa `—` y el `fmtPesos` local de Descuentos Aplicados usa `-`; `listarReglasDescEspecialAction` no filtra en el servidor; Descuentos Aplicados sigue calculando subtotales en el cliente; ReglaDescEspecialAgregarProductosModal no usa `FiltroBusquedaInput`; CrearEditarReglaDescEspecialModal usa grilla de 4 columnas, no `ModalFormRow`; ConvertirPdf sigue listando Actualización Automática; `[{p.prefijo}] {p.nombre}` sigue en Sugeridos, pedidos y SeleccionarProductoModal; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/components/proveedores/ConvertirPdfListaPreciosModal.tsx (1076 líneas)
- src/components/proveedores/CotizacionUsdListaPreciosControl.tsx (156 líneas)
- src/components/proveedores/CrearEditarReglaDescEspecialModal.tsx (451 líneas)
- src/components/proveedores/CrearEditarReglaDescuentoListaPrecioModal.tsx (267 líneas)
- src/components/proveedores/CrearProductoListaPreciosModal.tsx (254 líneas)
- src/components/proveedores/CrearProveedorModal.tsx (42 líneas)
- src/components/proveedores/DescuentosAplicadosListaPreciosModal.tsx (600 líneas)
- src/components/proveedores/DescuentosListaPreciosCelda.tsx (44 líneas)
- src/components/proveedores/EdicionMasivaListaPreciosModal.tsx (518 líneas)
- src/components/proveedores/EliminarListaPrecioModal.tsx (82 líneas)
- src/components/proveedores/EliminarReglaDescEspecialModal.tsx (79 líneas)
- src/components/proveedores/EliminarReglaDescuentoListaPrecioModal.tsx (100 líneas)
- src/components/proveedores/ImportarListaPreciosModal.tsx (402 líneas)
- src/components/proveedores/ListaPreciosPageClient.tsx (119 líneas)
- src/components/proveedores/ListaPreciosTablaConFiltros.tsx (644 líneas)
- src/components/proveedores/ProveedorForm.tsx (452 líneas)
- src/components/proveedores/ProveedorModal.tsx (106 líneas)
- src/components/proveedores/ReglaDescEspecialAgregarProductosModal.tsx (145 líneas)
- src/components/proveedores/ReglaDescuentoItemListaPreciosModal.tsx (113 líneas)
- src/components/proveedores/ReglasDescEspecificasListaPreciosPanel.tsx (268 líneas)

### 20. src/components/proveedores a stock (15/18)

- Estado: hecho
- Archivos: 21
- Líneas: 5847
- Líneas revisadas: 5841
- Oportunidades aplicadas: 6
- Líneas borradas por quedar obsoletas: 34
- Dudosos: el plan decía 5847 y el recuento dio 5841; `FiltroCatalogo` de Control Stock suma `disabled` y el de Lista Productos no; Confirmar Stock y Reservar Stock siguen siendo flujos distintos; el borde de cantidad sigue local en Transferencia, Historia y SobreStock; `[{p.prefijo}] {p.nombre}` sigue en pedidos y SeleccionarProductoModal; las barras de Px Competencia, Px Listas, Conf. Reposición y Control Stock siguen distintas; Px Listas sigue anotando pendientes en el cliente; el debounce de estas pantallas sigue en 700 ms; no había avisos de Confirmar / Reservar Stock para abrir esos modales; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/components/proveedores/ReglasDescuentosListaPrecioModal.tsx (499 líneas)
- src/components/proveedores/SugeridosTablaConFiltros.tsx (347 líneas)
- src/components/proveedores/TablaProveedoresLista.tsx (196 líneas)
- src/components/px-competencia/AgregarProductoComparacionModal.tsx (145 líneas)
- src/components/px-competencia/FiltrosPxCompetencia.tsx (202 líneas)
- src/components/px-competencia/PxCompetenciaDetalleFilas.tsx (145 líneas)
- src/components/px-competencia/PxCompetenciaPageClient.tsx (160 líneas)
- src/components/px-competencia/TablaPxCompetencia.tsx (310 líneas)
- src/components/px-listas-precios/FiltrosPxListasPrecios.tsx (310 líneas)
- src/components/px-listas-precios/PxListasPreciosPageClient.tsx (477 líneas)
- src/components/px-listas-precios/TablaPxListasPrecios.tsx (746 líneas)
- src/components/reposicion-corp/FiltrosReposicionCorp.tsx (157 líneas)
- src/components/reposicion-corp/ReposicionCorpPageClient.tsx (231 líneas)
- src/components/stock/ConfirmarStockNotificacionModal.tsx (396 líneas)
- src/components/stock/CrearTransferenciaModal.tsx (264 líneas)
- src/components/stock/EditarCoeficientesModal.tsx (157 líneas)
- src/components/stock/FiltrosStock.tsx (256 líneas)
- src/components/stock/FiltrosTransfDepositos.tsx (460 líneas)
- src/components/stock/ImprimirStockButton.tsx (21 líneas)
- src/components/stock/PrintStock.tsx (107 líneas)
- src/components/stock/ReservarStockNotificacionModal.tsx (261 líneas)

### 21. src/components/stock a tienda (16/18)

- Estado: hecho
- Archivos: 15
- Líneas: 5606
- Líneas revisadas: 5492
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 48
- Dudosos: el plan decía 5606 y el recuento dio 5492; los parsers locales de Movimientos, detalle de comprobante y ajuste conservan fallbacks distintos a `fetchApiJson`; Movimientos y el historial de Trans. Depósitos siguen filtrando en el cliente; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el borde de cantidad sigue local en Historia y SobreStock; `estaAbierta` sigue privada en `stockTransferencias.service`; Control Stock, Movimientos, Trans. Depósitos y Lista Productos siguen siendo pantallas distintas; el debounce de estas pantallas sigue en 200 / 700 ms; Nuevo Item y Editar siguen siendo modales distintos; `etiquetaVinculo` de Nuevo Item usa `[prefijo] descripcion`; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/components/stock/StockComprobanteDetalleModal.tsx (195 líneas)
- src/components/stock/StockMovimientosPageClient.tsx (575 líneas)
- src/components/stock/StockPageWithActions.tsx (269 líneas)
- src/components/stock/StockTransferenciaModal.tsx (790 líneas)
- src/components/stock/TablaStock.tsx (285 líneas)
- src/components/stock/TablaTransfDepositos.tsx (562 líneas)
- src/components/stock/TransfDepositosPageClient.tsx (557 líneas)
- src/components/tienda/AgregarProductoTiendaModal.tsx (432 líneas)
- src/components/tienda/EdicionMasivaListaProductosModal.tsx (265 líneas)
- src/components/tienda/EditarProductoTiendaModal.tsx (164 líneas)
- src/components/tienda/FiltrosTienda.tsx (239 líneas)
- src/components/tienda/GestionarCatalogosProductoTienda.tsx (136 líneas)
- src/components/tienda/GestionarFamiliasModal.tsx (267 líneas)
- src/components/tienda/GestionarItemsFamiliaModal.tsx (273 líneas)
- src/components/tienda/GestionarMarcasModal.tsx (597 líneas)

### 22. src/components/tienda a usuarios (17/18)

- Estado: hecho
- Archivos: 20
- Líneas: 5505
- Líneas revisadas: 5492
- Oportunidades aplicadas: 2
- Líneas borradas por quedar obsoletas: 4
- Dudosos: el plan decía 5505 y el recuento dio 5492; Lista Productos, Calc. Litros, Px Tintométrico, Usuarios y Sucursales siguen siendo pantallas distintas; Rubros, Marcas, Familias y Tipos Pintura siguen siendo catálogos distintos; `SeleccionarProductoModal` y `SeleccionarComponenteCompuestoModal` siguen distintos; el debounce de esos selectores sigue en 300 ms; Px Tintométrico usa prefijo o `codigoUnico`; Ver sigue con `PROVEEDOR - ITEM`; Calc. Litros y Px Tintométrico siguen calculando en el cliente; Prisma en Actions de tipos pintura sigue aceptado en §5; `[{p.prefijo}] {p.nombre}` sigue en pedidos; Eliminar Usuario y Eliminar Sucursal tienen copy distinto; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/components/tienda/GestionarRubrosModal.tsx (501 líneas)
- src/components/tienda/GestionTiposPinturaModal.tsx (240 líneas)
- src/components/tienda/ListaProductosPageClient.tsx (180 líneas)
- src/components/tienda/ProductoTiendaCampos.tsx (351 líneas)
- src/components/tienda/PxListasItemEnProducto.tsx (475 líneas)
- src/components/tienda/SeleccionarComponenteCompuestoModal.tsx (126 líneas)
- src/components/tienda/SeleccionarProductoModal.tsx (617 líneas)
- src/components/tienda/TablaComponentesCompuesto.tsx (146 líneas)
- src/components/tienda/TablaTienda.tsx (224 líneas)
- src/components/tienda/TiendaCalcLitrosPageClient.tsx (655 líneas)
- src/components/tienda/TiendaCalcTintometricoPageClient.tsx (153 líneas)
- src/components/tienda/VerProductoTiendaModal.tsx (122 líneas)
- src/components/tienda/VinculosCostoProductoTienda.tsx (403 líneas)
- src/components/usuarios/EditarSucursalModal.tsx (335 líneas)
- src/components/usuarios/EditarUsuarioModal.tsx (277 líneas)
- src/components/usuarios/EliminarSucursalModal.tsx (78 líneas)
- src/components/usuarios/EliminarUsuarioModal.tsx (80 líneas)
- src/components/usuarios/RestablecerContrasenaUsuarioModal.tsx (79 líneas)
- src/components/usuarios/SucursalesPageClient.tsx (207 líneas)
- src/components/usuarios/UsuariosPageClient.tsx (256 líneas)

### 23. src/components/ventas a whatsapp (18/18)

- Estado: hecho
- Archivos: 13
- Líneas: 4523
- Líneas revisadas: 4524
- Oportunidades aplicadas: 7
- Líneas borradas por quedar obsoletas: 8
- Dudosos: el plan decía 4523 y el recuento dio 4524 (`CrearEditarCobroModal` 413 vs 412); Consulta Técnica y WhatsApp Prueba siguen siendo pantallas distintas; Tablero, Cobros & Cajas, Ptos. Vtas. y Seguimiento Fiscal siguen siendo pantallas distintas; Titulares conserva el chrome `h-8` (`CAT_RANGO_ICON_BTN_CLASS`); el parser de foto de Consulta Técnica conserva el fallback distinto a `fetchApiJson`; ACCIÓN y RELACIÓN de Seguimiento Fiscal y los gráficos del Tablero siguen en el cliente; el buscador de ítem de Consulta Técnica se repite dentro del mismo archivo; los textarea de Consulta Técnica y WhatsApp no son idénticos (`flex-1` vs `w-full`); `TH_CLASS` de Cobros & Cajas es local; `GestionarItemsFamiliaModal` no tiene uso de runtime fuera de su archivo; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/components/ventas/ConsultaTecnicaPageClient.tsx (733 líneas)
- src/components/ventas/GraficoMesesTablero.tsx (700 líneas)
- src/components/ventas/ParticipacionTablero.tsx (196 líneas)
- src/components/ventas/TableroVentas.tsx (357 líneas)
- src/components/vtas-cobros/CobrosPorSucursalPageClient.tsx (447 líneas)
- src/components/vtas-cobros/CrearEditarCobroModal.tsx (412 líneas)
- src/components/vtas-cobros/FacturaFiscalObligatoriaTabla.tsx (129 líneas)
- src/components/vtas-cobros/GestionarTesoreriaTitularesModal.tsx (292 líneas)
- src/components/vtas-cobros/PtosVtasPageClient.tsx (346 líneas)
- src/components/vtas-cobros/PtoVtaFacturaTabla.tsx (182 líneas)
- src/components/vtas-cobros/ReglasPtosVtasModal.tsx (80 líneas)
- src/components/vtas-cobros/SeguimientoFiscalPageClient.tsx (269 líneas)
- src/components/whatsapp/WhatsappPruebaPageClient.tsx (380 líneas)

### 24. src/actions (1/3)

- Estado: hecho
- Archivos: 24
- Líneas: 3859
- Líneas revisadas: 3859
- Oportunidades aplicadas: 6
- Líneas borradas por quedar obsoletas: 100
- Dudosos: flatten local sigue en Actions de pasos posteriores; `competenciaPrecios` arma el error por campo, no con el helper flatten; Comp. Compras niega con «Sin permisos para acceder a finanzas.»; `listCompetenciasAction` sigue devolviendo `[]` si niega; CC pública sigue sin sesión; Prisma P2002 de competidor sigue en la Action; IVA y IIBB siguen siendo pantallas distintas; Presentacion y Unidades siguen siendo catálogos distintos

Archivos:

- src/actions/analisisCatFamilias.ts (324 líneas)
- src/actions/balIibb.ts (78 líneas)
- src/actions/balIva.ts (103 líneas)
- src/actions/cajasTesoreria.ts (127 líneas)
- src/actions/cobrosPorSucursal.ts (81 líneas)
- src/actions/comparacionCompetencia.ts (88 líneas)
- src/actions/competenciaPrecios.ts (242 líneas)
- src/actions/consultaTecnica.ts (230 líneas)
- src/actions/controlComprobantes.ts (156 líneas)
- src/actions/cotizacionUsd.ts (78 líneas)
- src/actions/cuentaCorrientePublica.ts (67 líneas)
- src/actions/descEspecialReglas.ts (163 líneas)
- src/actions/descPromo.ts (151 líneas)
- src/actions/descuentosListaPrecioReglas.ts (154 líneas)
- src/actions/envios.ts (284 líneas)
- src/actions/estPorProdColores.ts (81 líneas)
- src/actions/estPorProdPresentacion.ts (95 líneas)
- src/actions/estPorProdUnPresentacion.ts (95 líneas)
- src/actions/estProyFeriado.ts (94 líneas)
- src/actions/estVtasMontoCat.ts (96 líneas)
- src/actions/factura.ts (559 líneas)
- src/actions/facturaFiscalObligatoria.ts (32 líneas)
- src/actions/finAnaCosFina.ts (351 líneas)
- src/actions/finAnaMargenContribucion.ts (130 líneas)

### 25. src/actions (2/3)

- Estado: hecho
- Archivos: 21
- Líneas: 3816
- Líneas revisadas: 3816
- Oportunidades aplicadas: 8
- Líneas borradas por quedar obsoletas: 173
- Dudosos: `primerErrorZod` de lista precios saltea strings vacíos; `pedidoAFabrica` y `pedidos` arman el error por campo; `getPedidoUrgenteData` sigue con firma tipada aceptada en §5; la orquestación de generar PDF y de `guardarPxVentaDesdeItemAction` sigue en la Action; el gate de usuarios de `globalPersonal` está copiado dentro del mismo archivo (`sucursalesCatalogo` es el paso 26); `actualizarListaPreciosMasivoAction` no chequea `esEditor`; `requireImportarListaEditor` solo está en `prodPreciosRex`; la revalidación de una sola ruta de lista-prod-prov no se amplió; Prisma en tienda/stock/reposición/vínculos/tipos pintura sigue aceptado en §5 y no está en este paso; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/actions/finBalGastoMensualBalance.ts (299 líneas)
- src/actions/finBalGastosCatalogo.ts (287 líneas)
- src/actions/globalPersonal.ts (129 líneas)
- src/actions/globalPtoVtas.ts (67 líneas)
- src/actions/listaPrecios.ts (390 líneas)
- src/actions/listaProductos.ts (499 líneas)
- src/actions/mktColoresMarca.ts (67 líneas)
- src/actions/mktContenidoDriveTipo.ts (81 líneas)
- src/actions/mktContenidoUrlDrive.ts (78 líneas)
- src/actions/mktPublicaciones.ts (80 líneas)
- src/actions/mktPublicacionesCatalogo.ts (163 líneas)
- src/actions/mktPublicacionesIdeas.ts (130 líneas)
- src/actions/mktPublicacionesObj.ts (93 líneas)
- src/actions/pedidoAFabrica.ts (109 líneas)
- src/actions/pedidos.ts (643 líneas)
- src/actions/pedidosHistoria.ts (262 líneas)
- src/actions/prodIaDisenoCatalogos.ts (124 líneas)
- src/actions/prodIaDisenoPromp.ts (125 líneas)
- src/actions/prodIaDisenoPrompVar.ts (68 líneas)
- src/actions/prodPreciosRex.ts (81 líneas)
- src/actions/productosTienda.ts (41 líneas)

### 26. src/actions (3/3)

- Estado: hecho
- Archivos: 20
- Líneas: 2510
- Líneas revisadas: 2510
- Oportunidades aplicadas: 6
- Líneas borradas por quedar obsoletas: 14
- Dudosos: Prisma en tienda/stock/reposición/vínculos/tipos pintura sigue aceptado en §5; el flatten de crear/editar proveedor sigue el orden de campos; P2002 de proveedor se repite dentro del mismo archivo; Px Listas competencia-ref arma el error solo con fieldErrors; Px Competencia en deny sigue cargando datos de página porque los catálogos quedan en el return; el gate de usuarios de `sucursalesCatalogo` coincide con `globalPersonal` del paso 25; `tesoreriaTipoCaja` revalida la ruta literal de cajas; `revalidateTesoreria` y `revalidateChequesEmitidos` no son idénticos; `stockMovimientos.ts` es un re-export de tipos todavía importado; `find(Boolean)` sigue en `pedidos.ts` y `pedidoAFabrica.ts`; `desvincularProducto` revalida solo cx-compra; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/actions/proveedores.ts (252 líneas)
- src/actions/ptoVtaFactura.ts (32 líneas)
- src/actions/pxCompetencia.ts (20 líneas)
- src/actions/pxListasPrecios.ts (138 líneas)
- src/actions/reposicion.ts (258 líneas)
- src/actions/reposicionCorp.ts (82 líneas)
- src/actions/sesion.ts (62 líneas)
- src/actions/stock.ts (199 líneas)
- src/actions/stockMovimientos.ts (3 líneas)
- src/actions/sucursalesCatalogo.ts (59 líneas)
- src/actions/tesoreriaChequesEmitidos.ts (60 líneas)
- src/actions/tesoreriaMovimientos.ts (102 líneas)
- src/actions/tesoreriaTipoCaja.ts (80 líneas)
- src/actions/tesoreriaTitulares.ts (81 líneas)
- src/actions/tienda.ts (432 líneas)
- src/actions/tintometrico.ts (64 líneas)
- src/actions/tiposPinturaRendimientos.ts (130 líneas)
- src/actions/ventaMovimientosStock.ts (70 líneas)
- src/actions/vinculos.ts (298 líneas)
- src/actions/whatsappPrueba.ts (88 líneas)

### 27. src/services (1/14)

- Estado: hecho
- Archivos: 11
- Líneas: 3924
- Líneas revisadas: 3924
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 55
- Dudosos: IVA y IIBB siguen siendo libros distintos; `whereFechaBalIva` y `whereFechaBalIibb` no son idénticos; listarSaldos, ajustar y pagar IVA vs IIBB no son idénticos; `cxConSigno` de mercadería y de financiero no es el mismo; `MESES_CORTO_ES` sigue copiado en `finBalGastoMensualBalance.service.ts`; `redondear2` sigue copiado en servicios de pasos posteriores; `debitoIibbMes` e `iibbTotalSinSucursal` repiten la misma suma dentro de `balanceMensualLibros`; `esIndiceDuplicado` P2002 es local a `analisisCatFamilias`; Comp. Para Vta. y Comp. Para Compra siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/analisisCatFamilias.service.ts (1339 líneas)
- src/services/arcaAuth.service.ts (216 líneas)
- src/services/arcaConstancia.service.ts (180 líneas)
- src/services/balanceMensualHistorialFila.service.ts (88 líneas)
- src/services/balanceMensualLibros.service.ts (273 líneas)
- src/services/balCxFinanciero.service.ts (73 líneas)
- src/services/balCxFinCobros.service.ts (197 líneas)
- src/services/balCxMercaderia.service.ts (753 líneas)
- src/services/balIibb.service.ts (295 líneas)
- src/services/balIibbSync.service.ts (65 líneas)
- src/services/balIva.service.ts (445 líneas)

### 28. src/services (2/14)

- Estado: hecho
- Archivos: 9
- Líneas: 3974
- Líneas revisadas: 3974
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 18
- Dudosos: `etiquetaCajaLista` de Cobros & Cajas recorta y mayusculiza distinto a `etiquetaCajaTesoreria`; `mapDbError` de estos catálogos tiene mensajes distintos; entidades de tesorería usan `toUpperCase` y las de cobros `toLocaleUpperCase("es-AR")`; `fechaDevengoGasto` e `isoFechaDevengo` no son la misma; el select de direcciones se repite dentro de `clientes.service`; el filtro JS de `compararCompetencia` es más estricto que Prisma `contains`; `listarClientesAlcancePorTitular` omite un cliente si `obtenerClienteListaPorId` devuelve null; `sincronizarIvaComprasDePedido` recorre `sincronizarIvaComprobanteCompra` dentro del mismo archivo; `normalizeWebUrl` solo está en `competencia.service`; `claveVinculo` sigue copiado en `seguimientoFiscal.service.ts`; `fechaNegocio` / `dateFromIsoYmd` con `T12:00:00.000Z` siguen en servicios de pasos posteriores; `redondear2` / `round2` siguen copiados en servicios de pasos posteriores; IVA y IIBB, Cajas y Cobros & Cajas, Px Competencia y Px Listas siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/balIvaSync.service.ts (302 líneas)
- src/services/cajasTesoreria.service.ts (335 líneas)
- src/services/clientes.service.ts (1390 líneas)
- src/services/cobrosComprobante.service.ts (349 líneas)
- src/services/cobrosCuotas.service.ts (132 líneas)
- src/services/cobrosPorSucursal.service.ts (727 líneas)
- src/services/comparacionCompetencia.service.ts (175 líneas)
- src/services/competencia.service.ts (157 líneas)
- src/services/competenciaPrecioScraping.service.ts (407 líneas)

### 29. src/services (3/14)

- Estado: hecho
- Archivos: 11
- Líneas: 3357
- Líneas revisadas: 3357
- Oportunidades aplicadas: 3
- Líneas borradas por quedar obsoletas: 13
- Dudosos: `compras.service` sigue importando `TIPO_COMP_COMPRA` desde el re-export de `pedidosHistoria`; `toNum` de `costoListaTienda` trata `null` y el de `ventaMovimientosStock` no; `etiquetaProveedorCosto` no es `etiquetaProveedorConPrefijo`; `cargarVinculosCostoPorCodTienda` no es `listarCandidatosCostoPorCodTienda`; `guardarUrlVinculoCompetencia` repite el `findUnique` dentro del mismo archivo; `buscarItemsConsultaTecnica` no es `itemsQueCoinciden`; `textoSinCompletar`, `campoGuardado` y `dejarSeccionSiEstaEnFuente` no son la misma función; `planFromCols` es local; el `$executeRawUnsafe` de desc. especial y cotización USD no es el mismo SQL; `Math.round` del px sugerido es entero, no `redondear2`; `esUnico` sigue copiado en `whatsappPrueba.service.ts`; el prefijo `https` sigue en `competenciaPrecioScraping.service.ts`; `round2` / `roundArs2` siguen copiados en servicios y libs de pasos posteriores; Compras y Comp. Compras, Px Competencia y Px Listas, Consulta Técnica y WhatsApp siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/competenciaPxSugerido.service.ts (223 líneas)
- src/services/competenciaVinculo.service.ts (188 líneas)
- src/services/compras.service.ts (114 líneas)
- src/services/comprobanteCompraNumero.service.ts (66 líneas)
- src/services/consultaTecnica.service.ts (1182 líneas)
- src/services/consultaTecnicaInstructivo.service.ts (225 líneas)
- src/services/controlComprobantes.service.ts (513 líneas)
- src/services/costoListaTienda.service.ts (237 líneas)
- src/services/cotizacionUsd.service.ts (102 líneas)
- src/services/cxPxTiendaRows.service.ts (100 líneas)
- src/services/descEspecialReglas.service.ts (407 líneas)

### 30. src/services (4/14)

- Estado: hecho
- Archivos: 11
- Líneas: 3877
- Líneas revisadas: 3890
- Oportunidades aplicadas: 6
- Líneas borradas por quedar obsoletas: 70
- Dudosos: el plan decía 3877 y el recuento dio 3890 (`enviosFinal.service` 573 vs 560); `mapDbError` de colores, unidades, presentaciones, feriados y desc. promo tiene mensajes distintos; `repartirNetoConMovimiento` no es `repartirNetoEnFormasPago`; `decimalANumero` de desc. promo no es `toNumber` de presentaciones; `codTiendasSegunAlcance` solo devuelve `codTiendas`; `listarSucursalesParaEstPorProd` no filtra `pedido` como `listarSucursalesParaEnvios`; `pad2` sigue copiado en `src/lib/arca/wsaa.ts`; `normalizarTextoMayusculasEsAr` sigue copiado en libs y servicios de pasos posteriores, y `normalizarNombreCliente` conserva el mismo cuerpo; `dateFromIsoYmd` / `T12:00:00.000Z` siguen en servicios de pasos posteriores; `redondear` sigue copiado en `estVtasIva.service.ts`; Envios Programados y Conductor siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/descPromo.service.ts (1014 líneas)
- src/services/descuentosListaPrecioReglas.service.ts (905 líneas)
- src/services/enviosConductorPublico.service.ts (39 líneas)
- src/services/enviosDirecciones.service.ts (201 líneas)
- src/services/enviosFinal.service.ts (560 líneas)
- src/services/estPorProd.service.ts (20 líneas)
- src/services/estPorProdColores.service.ts (98 líneas)
- src/services/estPorProdPresentacion.service.ts (387 líneas)
- src/services/estPorProdUnPresentacion.service.ts (148 líneas)
- src/services/estProyeccionIngresos.service.ts (389 líneas)
- src/services/estProyFeriado.service.ts (116 líneas)

### 31. src/services (5/14)

- Estado: hecho
- Archivos: 3
- Líneas: 664
- Líneas revisadas: 680
- Oportunidades aplicadas: 5
- Líneas borradas por quedar obsoletas: 23
- Dudosos: el plan decía 664 y el recuento dio 680 (`estVtas.service` 262 vs 246); `mapDbError` de cat. monto tiene mensajes propios; `upperOrEmpty` no colapsa espacios como `normalizarTextoMayusculasEsAr`; `listarVtasPtosCobros` lee sucursales sin el `try/catch` ni el orden de `listarSucursalesParaEstPorProd`; `TIPOS_VENTA` sigue copiado en `estProyeccionIngresos` y `tableroVentas`, y en el propio `ventasMensuales` quedó exportado; `diaSemanaProyeccion` conserva la misma conversión 1–7; `redondear2` / `round2` siguen copiados en servicios y libs de pasos posteriores; Vtas por Prod., Vtas, Ptos y Cobros y Vtas & Proyecciones siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/estVtas.service.ts (246 líneas)
- src/services/estVtasIva.service.ts (264 líneas)
- src/services/estVtasMontoCat.service.ts (154 líneas)

### 32. src/services — facturaComprobantes.service.ts (6/14)

- Estado: hecho
- Archivos: 1
- Líneas: 2943
- Líneas revisadas: 2943
- Oportunidades aplicadas: 7
- Líneas borradas por quedar obsoletas: 0
- Dudosos: el recuento posterior dio 3125 porque los `select` explícitos sumaron más líneas de las que se sacaron; `decimalToNumber` y `asEstado` siguen copiados en `facturaComprobantesListado`; `decimalToNumber` de `finAnaCosFina` solo acepta `Prisma.Decimal`; `round2` / `redondear2` siguen copiados en listado y en libs de facturación; `esTipoComprobanteFiscal` sigue en `@/lib/facturaFiscal` para `string`; emitir vuelve a leer `globalPersonal` y el cliente después de Factura Fiscal Obligatoria; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/facturaComprobantes.service.ts (2943 líneas)

### 33. src/services (7/14)

- Estado: hecho
- Archivos: 11
- Líneas: 2993
- Líneas revisadas: 3005
- Oportunidades aplicadas: 13
- Líneas borradas por quedar obsoletas: 19
- Dudosos: el plan decía 2993 y el recuento dio 3005 (`facturaComprobantesListado` 747 vs 735); `normalizeTokens` sigue copiado en `productosTienda`; `tokensBusquedaProductosVincular` no recorta cada token; `filtroTexto` parte tokens sin `map(trim)`; `round2` / `redondear2` siguen copiados en servicios y libs de pasos posteriores; `mapDbError` de pagos, entidades y cat. M.C. tiene mensajes distintos; `restantesPorTitular` recorre los comprobantes en memoria por titular; `exigirPersonalDeSesion` vuelve a leer la sesión; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/facturaComprobantesListado.service.ts (735 líneas)
- src/services/facturaFiscalObligatoria.service.ts (123 líneas)
- src/services/facturaProductos.service.ts (800 líneas)
- src/services/facturaSucursalAutorizada.service.ts (68 líneas)
- src/services/finAnaCosFina.service.ts (178 líneas)
- src/services/finAnaCosFinaMatriz.service.ts (152 líneas)
- src/services/finAnaCosFinaPago.service.ts (540 líneas)
- src/services/finAnaCosFinaTerminalMarca.service.ts (134 líneas)
- src/services/finAnaMargenContribucion.service.ts (63 líneas)
- src/services/finAnaMcCategorias.service.ts (121 líneas)
- src/services/finAnaMcFormulas.service.ts (79 líneas)

### 34. src/services (8/14)

- Estado: hecho
- Archivos: 9
- Líneas: 2866
- Líneas revisadas: 2866
- Oportunidades aplicadas: 5
- Líneas borradas por quedar obsoletas: 0
- Dudosos: el recuento posterior dio 2935 porque los `select` explícitos sumaron más líneas de las que se sacaron; `fechaDevengoGasto` e `isoFechaDevengo` no son la misma; `mapDbError` de personal, pto. vtas. y catálogo de gastos tiene mensajes distintos; `comentariosGastoFinalNormalizado` no colapsa espacios como `normalizarTextoMayusculasEsAr`; `listarSucursalesParaGastos` excluye CORPORATIVO y `listarSucursalesParaPtoVtas` no; las lecturas de flujo siguen trayendo todas las imputaciones y filtran el vencimiento en JS porque esa fecha no está persistida; `listarHistoricoMontosGastoFinalBalance` llama `ventasPorSucursalNombreMes` una vez por periodo distinto; `aplicarImportListaPdf` vuelve a leer `prodPrecioRex` después de `createMany`; `trozos` solo está en `importListaPdf`; `Math.round` del token de posición IVA es entero, no `redondear2`; los wrappers de posición IVA son de una línea sobre `balIva`; `T12:00:00.000Z` sigue en `tesoreriaMovimientos`, `pedidosHistoria` y `mktPublicaciones`; `pad2` sigue copiado en `wsaa`; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/finBalGastoMensualBalance.service.ts (1023 líneas)
- src/services/finBalGastosCatalogo.service.ts (649 líneas)
- src/services/finBalPosicionIvaComparacionPedido.service.ts (11 líneas)
- src/services/finBalPosicionIvaComparacionRevision.service.ts (13 líneas)
- src/services/globalPersonal.service.ts (274 líneas)
- src/services/globalPtoVtas.service.ts (256 líneas)
- src/services/importListaPdf.service.ts (360 líneas)
- src/services/ingreso.service.ts (122 líneas)
- src/services/limpiarHuerfanosProdTienda.service.ts (158 líneas)

### 35. src/services (9/14)

- Estado: hecho
- Archivos: 10
- Líneas: 3792
- Líneas revisadas: 3813
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 0
- Dudosos: el plan decía 3792 y el recuento dio 3813 (`listaProductos` 886 vs 878; `mktPublicacionesCatalogo` 193 vs 180); el recuento posterior dio 3841 porque los `select` explícitos sumaron más líneas de las que se sacaron; `tokensBusquedaProductosVincular` y los `split(/\s+/).filter(Boolean)` de la grilla, vincular y pedido urgente no recortan cada token como `tokensBusqueda`; las altas de Marketing usan `trim().toLocaleUpperCase` sin colapsar espacios, distinto a `normalizarTextoMayusculasEsAr`; `mapDbError` de tipos Drive y catálogo de publicaciones tiene mensajes distintos; `guardarDescuentoMargenContribucion` y `guardarParticipacionMargenContribucion` repiten el `findUnique` de `finAnaCosFina` dentro del mismo archivo; `simularMcPondPromedio` recorre upserts de participaciones; `getProveedoresDisponiblesListaPrecios` / `getMarcasDisponiblesListaPrecios` llaman `getListaPreciosConTiendaFiltrada` y uniquean en JS porque el filtro JS `matchByMultiTerm` puede cambiar el resultado; el `findMany` de `prod_lista` habilitado del pedido urgente hace falta para el match Dux; `centavosCosto` es `Math.round(valor * 100)`, no `redondear2`; `aumentoPct` usa `Math.round(... * 10000) / 100`, no `redondear2`; `listarTerminalesPoint` y `crearOrdenPoint` no tienen Action ni UI; el webhook sí llama `consultarOrdenPoint`; `normalizarFormato` usa `toUpperCase`, no `toLocaleUpperCase("es-AR")`; los P2025 de colores marca y URL Drive son locales y con mensajes distintos; `dateFromIsoYmd` sigue en `pedidosHistoria`; `T12:00:00.000Z` sigue en `tesoreriaMovimientos`; `producto.service.ts` sigue con `include: { proveedor: true }`; el filtro JS de la grilla de Lista Prod. Prov. no incluye `codExt` aunque Prisma sí; Lista Productos, Lista Prod. Prov., Pedir Mercadería, Margen Contribución, Calendario, Base Multimedia y Colores Marca siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/listaPrecios.service.ts (1793 líneas)
- src/services/listaProductos.service.ts (878 líneas)
- src/services/margenContribucionDesc.service.ts (75 líneas)
- src/services/mcPondPromedio.service.ts (168 líneas)
- src/services/mercadoPagoPoint.service.ts (73 líneas)
- src/services/mktColoresMarca.service.ts (116 líneas)
- src/services/mktContenidoDriveTipo.service.ts (92 líneas)
- src/services/mktContenidoUrlDrive.service.ts (135 líneas)
- src/services/mktPublicaciones.service.ts (282 líneas)
- src/services/mktPublicacionesCatalogo.service.ts (180 líneas)

### 36. src/services (10/14)

- Estado: hecho
- Archivos: 5
- Líneas: 2283
- Líneas revisadas: 2283
- Oportunidades aplicadas: 3
- Líneas borradas por quedar obsoletas: 0
- Dudosos: el recuento posterior dio 2285 porque el `select` de opciones de Pedidos A Fábrica sumó más líneas de las que se sacaron; `mapDbError` de ideas, objetivos y catálogo de publicaciones tiene mensajes distintos; el título del detalle de idea usa `trim().toLocaleUpperCase` sin colapsar espacios; `filtroTextoDescripcion` parte tokens sin `map(trim)` como `tokensBusqueda`; `hoyProyeccionArgentina` solo está en `pedidoAFabrica`; `opcionesCampoTienda` sigue trayendo todas las filas de lista para unique en JS, y `listarNombresMarcasProdPropios` usa otro `where`; STOCK QUEBRADO y PROM. VTA. siguen en el cliente; `parseMatrizTabularListaPrecios` lo usa `scripts/test-aplanar-pdf-matriz.ts`; `globalPersonal.findUnique` se repite en notificaciones con selects distintos; `quienEmite` trata ACEPTADA y RECHAZADA y no CANCELADA, distinto de `esNotificacionResultadoTransferencia`; Ideas, Objetivos, Pedidos A Fábrica y las notificaciones siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/mktPublicacionesIdeas.service.ts (253 líneas)
- src/services/mktPublicacionesObj.service.ts (205 líneas)
- src/services/notificaciones.service.ts (1116 líneas)
- src/services/parseListaPreciosPdfMatriz.service.ts (309 líneas)
- src/services/pedidoAFabrica.service.ts (400 líneas)

### 37. src/services (11/14)

- Estado: hecho
- Archivos: 6
- Líneas: 3763
- Líneas revisadas: 3841
- Oportunidades aplicadas: 6
- Líneas borradas por quedar obsoletas: 34
- Dudosos: el plan decía 3763 y el recuento dio 3841 (`pedidosEnvio` 1772 vs 1753; `prodIaDisenoPromp` 258 vs 199); `mapDbError` de catálogos y prompts de IA Diseño tiene mensajes distintos; `normalizarTexto` de catálogos usa sentence case o minúsculas de `combinar`, no MAYÚSCULAS; `mapRow` de variables de prompt usa `trim().toUpperCase`, no `toLocaleUpperCase("es-AR")`; `proveedorEtiquetaPedidoDesdeRow` usa `[prefijo] nombre` en mayúsculas, distinto de `etiquetaProveedorConPrefijo`; `normalizarTokensBusquedaHistorial` recorta el `q` entero y no cada token como `tokensBusqueda`; `getSucursalIdByCodigo` tira si falta la sucursal y `obtenerIdSucursalPorCodigo` devuelve `null`; el `findUnique` de sucursal se repite dentro de `pedidosEnvio` y de `pedidosHistoria`; `compras.service` sigue importando `TIPO_COMP_COMPRA` desde el re-export de `pedidosHistoria`; los P2002 de catálogos, prompts y variables de IA Diseño comprueban `code` sin exigir `PrismaClientKnownRequestError`; `guardarProdIaDisenoPrompVars` usa `$transaction` interactivo; `T12:00:00.000Z` sigue en `tesoreriaMovimientos`; Prisma en Actions de reposición sigue aceptado en §5; Pedir Mercadería, Compras Emitidas, Compras Recepcionadas, Pedidos A Fábrica y las pantallas de IA Diseño siguen siendo distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/pedidosEnvio.service.ts (1753 líneas)
- src/services/pedidosHistoria.service.ts (1399 líneas)
- src/services/pedidosReposicionProveedor.service.ts (167 líneas)
- src/services/prodIaDisenoCatalogos.service.ts (143 líneas)
- src/services/prodIaDisenoPromp.service.ts (199 líneas)
- src/services/prodIaDisenoPrompVar.service.ts (102 líneas)

### 38. src/services (12/14)

- Estado: hecho
- Archivos: 19
- Líneas: 3829
- Líneas revisadas: 3865
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 0
- Dudosos: el plan decía 3829 y el recuento dio 3865 (`proveedor` 472 vs 448; `rubrosProdTienda` 61 vs 49); el recuento posterior dio 3887 porque los `select` explícitos y `listarNombresListasPrecio` sumaron más líneas de las que se sacaron; `filtroTexto` parte tokens sin `map(trim)` como `tokensBusqueda`; `fechaArchivoArgentina` usa `en-CA` y `dateToIsoYmdArgentina` arma `YYYY-MM-DD` con partes; `ptoVtaFactura` usa `toLocaleUpperCase("es-AR")` sin recortar ni colapsar espacios; el nombre de proveedor usa `trim()` y el prefijo `toUpperCase`, no `toLocaleUpperCase("es-AR")`; `guardarCambiosPxListasLote` y `asegurarOpcionCompetenciaRefSeleccionada` releen en un loop; el SQL de contar y publicar en `pxListasPrecioEdicion` se parece dentro del mismo archivo; `refrescarNombresFamilia` actualiza en loop; `getStockReal` arma un mapa de un ítem; `normalizarWhatsapp` solo está en `proveedor.service.ts`; Prisma en `vinculos.ts` sigue aceptado en §5; las copias de `prodPropioListaPrecioNombre.findMany` sin `orderBy` siguen en `facturaProductos`, `estProyeccionIngresos`, `analisisCatFamilias` y `whatsappIa`; `listarColumnasListas` quedó como wrapper de una línea; Lista Productos, Px Listas, Px Competencia, Proveedores y Reposición Corp. siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/prodProducto.service.ts (262 líneas)
- src/services/prodPropiosCatalogos.service.ts (173 líneas)
- src/services/prodTiendaPrecios.service.ts (48 líneas)
- src/services/prodTiendaStock.service.ts (146 líneas)
- src/services/producto.service.ts (38 líneas)
- src/services/productoCompuesto.service.ts (224 líneas)
- src/services/productoPropioTienda.service.ts (36 líneas)
- src/services/productosTienda.service.ts (105 líneas)
- src/services/proveedor.service.ts (448 líneas)
- src/services/ptoVtaFactura.service.ts (131 líneas)
- src/services/pxCompetenciaPage.service.ts (242 líneas)
- src/services/pxCompetenciaRows.service.ts (256 líneas)
- src/services/pxListasCambiosLote.service.ts (46 líneas)
- src/services/pxListasCompetenciaRef.service.ts (349 líneas)
- src/services/pxListasPrecioEdicion.service.ts (374 líneas)
- src/services/pxListasPreciosExcel.service.ts (24 líneas)
- src/services/pxListasPreciosPage.service.ts (542 líneas)
- src/services/reposicionCorp.service.ts (336 líneas)
- src/services/rubrosProdTienda.service.ts (49 líneas)

### 39. src/services (13/14)

- Estado: hecho
- Archivos: 9
- Líneas: 3683
- Líneas revisadas: 3773
- Oportunidades aplicadas: 5
- Líneas borradas por quedar obsoletas: 12
- Dudosos: el plan decía 3683 y el recuento dio 3773 (`syncCompetenciaPrecios` 553 vs 463); `roundArs2` de `@/lib/facturaFiscal` trata no finitos y el local de eCheq no; `compararTexto` se copia en `finAnaMcColumnas`; `mapDbError` de sucursales tiene mensajes propios; `esNoEncontrado` de transferencias exige `PrismaClientKnownRequestError`; `obtenerSucursalIdPorCodigo` recorta y pasa a minúsculas y el `findUnique` de transferencias no; `isoMes` usa `padStart`, no `pad2`; `countVinculosRelevablesCompetencia` y `obtenerPxVtaSugeridoParaCompetencia` se leen en loop; las ventas vencidas del tablero se filtran por sucursal en JS; `TIPOS_VENTA` sigue copiado en `estProyeccionIngresos` y `redondear2` en `ventasMensuales`; el tablero usa `toLocaleUpperCase("es")`; Prisma en `stock.ts` sigue aceptado en §5; Tablero, Seguimiento Fiscal, Movimientos, Trans. Depósitos, Cajas y Sucursales siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/seguimientoFiscal.service.ts (211 líneas)
- src/services/sobreStock.service.ts (223 líneas)
- src/services/stockMovimientos.service.ts (703 líneas)
- src/services/stockTransferencias.service.ts (750 líneas)
- src/services/sucursalesCatalogo.service.ts (113 líneas)
- src/services/syncCompetenciaPrecios.service.ts (463 líneas)
- src/services/tableroVentas.service.ts (819 líneas)
- src/services/tesoreriaCheques.service.ts (94 líneas)
- src/services/tesoreriaChequesEmitidos.service.ts (307 líneas)

### 40. src/services (14/14)

- Estado: hecho
- Archivos: 11
- Líneas: 3370
- Líneas revisadas: 3371
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 10
- Dudosos: el plan decía 3370 y el recuento dio 3371 (`ventasMensuales` 262 vs 261); `claveVinculoCaja` admite `pagoId` nulo y no es `claveVinculoCobro`; `toNum` de `ventaMovimientosStock` no trata `null` como el de `costoListaTienda`; `buscarBasesTintometricas` parte tokens sin `map(trim)`; `mapDbError` de tipo caja y de titulares tiene mensajes distintos y titulares también mapea P2003; la copia de `prodPropioListaPrecioNombre.findMany` sin `orderBy` sigue en `whatsappIa`; el filtro corporativo de `whatsappIa` solo mira `codigo`, no `esSucursalCorporativo`; `decimalPctToNumber` trata null y `decimalToNumber` no; `normalizarTextoCobro` no colapsa espacios; `prepararMovimientosCobroDesdeSnapshots` lee el catálogo en un loop; el webhook de WhatsApp actualiza estados en un loop; `mapTipoCaja` usa `toLocaleUpperCase("es-AR")` sin recortar ni colapsar; `listarSucursalesGeneraBalance` usa `toLocaleUpperCase("es")`; el `Math.round` de `restarCobroDeVenta` sigue inline; `vencimientosPorFecha` une proveedores por nombre; `TIPOS_VENTA` sigue copiado en `estProyeccionIngresos`; Prisma en `stock.ts` sigue aceptado en §5; Movimientos, Cajas, Flujo De Fondos, Trans. Depósitos, WhatsApp Prueba, Balance mensual, Pedir Mercadería y Px Tintométrico siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/services/tesoreriaMovimientos.service.ts (1548 líneas)
- src/services/tesoreriaTipoCaja.service.ts (124 líneas)
- src/services/tesoreriaTitulares.service.ts (116 líneas)
- src/services/tiendaBultos.service.ts (58 líneas)
- src/services/tintometrico.service.ts (281 líneas)
- src/services/transfDepositos.service.ts (157 líneas)
- src/services/vencimientosPorFecha.service.ts (91 líneas)
- src/services/ventaMovimientosStock.service.ts (84 líneas)
- src/services/ventasMensuales.service.ts (261 líneas)
- src/services/whatsappIa.service.ts (240 líneas)
- src/services/whatsappPrueba.service.ts (410 líneas)

### 41. src/lib (raiz) (1/13)

- Estado: hecho
- Archivos: 25
- Líneas: 3309
- Líneas revisadas: 3394
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 7
- Dudosos: el plan decía 3309 y el recuento dio 3394 (`actionGates` 162 vs 154; `actionResult` 55 vs 27; `apiRouteJson` 66 vs 50; `balanceMensual` 244 vs 236; `balanceMensualHistorialFila` 116 vs 96; `busqueda` 81 vs 76); `filtroTexto` parte tokens sin `map(trim)` como `tokensBusqueda`; `balIva` usa `padStart`, no `pad2`; `iibbDesdeTotalVenta` redondea inline, no con `redondear2`; `requireEnviosOFacturacion` y `requireClientesMutacion` tienen el mismo cuerpo y distinto mensaje; `isAdmGroupActive` no tiene uso de runtime; `guardIndicadorSlidenavLectura` sigue en la guía y no aparece en src; `MESES_CORTO_ES` es minúscula y `etiquetaMesCortoEstPorProd` es MAYÚSCULA; `fmtCx` y `fmtMontoBalanceMensual` no tratan el 0 igual; `paramsCxFinCobros` y `paramsCxMercVend` se parecen y no son la misma función; `normalizarNombreTipoCaja` y `normalizarSubmoduloPromp` no colapsan espacios; los guards de `apiRouteAuth` se parecen y no son la misma función; IVA y IIBB, Cajas y Cobros & Cajas, Facturas y Presupuestos siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/actionGates.ts (154 líneas)
- src/lib/actionResult.ts (27 líneas)
- src/lib/administracionNav.ts (482 líneas)
- src/lib/administracionNavIcons.ts (59 líneas)
- src/lib/analisisCatCombinacion.ts (13 líneas)
- src/lib/apiFetchJson.ts (43 líneas)
- src/lib/apiRouteAuth.ts (112 líneas)
- src/lib/apiRouteJson.ts (50 líneas)
- src/lib/appRoutes.ts (348 líneas)
- src/lib/arcaConstancia.ts (63 líneas)
- src/lib/asistenteIa.ts (764 líneas)
- src/lib/balanceMensual.ts (236 líneas)
- src/lib/balanceMensualDetalle.ts (303 líneas)
- src/lib/balanceMensualHistorialFila.ts (96 líneas)
- src/lib/balanceMensualLibros.ts (90 líneas)
- src/lib/balCxFinCobros.ts (15 líneas)
- src/lib/balCxMercVend.ts (42 líneas)
- src/lib/balIibb.ts (9 líneas)
- src/lib/balIva.ts (102 líneas)
- src/lib/busqueda.ts (76 líneas)
- src/lib/busquedaListadoComprobante.ts (46 líneas)
- src/lib/cajasTesoreriaEntidades.ts (5 líneas)
- src/lib/cajasTesoreriaTipoCaja.ts (15 líneas)
- src/lib/cajasTesoreriaTipos.ts (128 líneas)
- src/lib/cajasTesoreriaTitulares.ts (31 líneas)

### 42. src/lib (raiz) (2/13)

- Estado: hecho
- Archivos: 25
- Líneas: 2601
- Líneas revisadas: 2610
- Oportunidades aplicadas: 2
- Líneas borradas por quedar obsoletas: 0
- Dudosos: el plan decía 2601 y el recuento dio 2610 (`cantidadUnDecimal` 106 vs 97); el recuento posterior dio 2624 porque los `select` explícitos de `competenciaPreciosProgressDb` sumaron más líneas de las que se sacaron; `clampPercent` recorta 0–100 y después redondea a 2, no es `redondear2`; `roundPrecioListaTienda` y `costoNuevoLoteDescPromo` redondean a 4; `redondear` de `cxMercaderiaSinCostoCompra` también hace 4 decimales; `addDaysIso` recorta a 10, usa `Math.max(0, dias)` y `toISOString`, y `addDaysToIsoYmdArgentina` no; `normalizarCodColor` usa `toUpperCase` y puede devolver null; `esRubroTintometrico` usa `toLowerCase`, no `claveRubro`; `importProgressDb` y `competenciaPreciosProgressDb` tienen estados distintos; `formatStockInputValor` solo envuelve `formatCantidadInputValor`; Comp. Para Vta. y Comp. Para Compra siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/calculos.ts (121 líneas)
- src/lib/cantidadUnDecimal.ts (97 líneas)
- src/lib/cobrosCuotas.ts (43 líneas)
- src/lib/codColorTintometrico.ts (50 líneas)
- src/lib/codigos.ts (8 líneas)
- src/lib/colorMuestraImagen.ts (86 líneas)
- src/lib/comparacionCategoriasLayout.ts (18 líneas)
- src/lib/competenciaConfigExtraccion.ts (127 líneas)
- src/lib/competenciaPreciosFilaResumen.ts (209 líneas)
- src/lib/competenciaPreciosProgressDb.ts (130 líneas)
- src/lib/competenciaRelevamiento.ts (25 líneas)
- src/lib/competenciaUltimaComparacion.ts (22 líneas)
- src/lib/comprobanteCuotasPlazoPago.ts (277 líneas)
- src/lib/consultaTecnica.ts (163 líneas)
- src/lib/consultaTecnicaFuentes.ts (193 líneas)
- src/lib/contrasena.ts (53 líneas)
- src/lib/controlStockSesion.ts (55 líneas)
- src/lib/cuentaCorrientePublica.ts (44 líneas)
- src/lib/cxMercaderiaSinCostoCompra.ts (81 líneas)
- src/lib/cxPxTienda.ts (22 líneas)
- src/lib/descargarPdfBase64.ts (25 líneas)
- src/lib/descEspecialProductosUi.ts (27 líneas)
- src/lib/descPromo.ts (486 líneas)
- src/lib/descuentosListaPrecioReglasConstants.ts (22 líneas)
- src/lib/descuentosListaPrecioReglasUi.ts (217 líneas)

### 43. src/lib (raiz) (3/13)

- Estado: hecho
- Archivos: 15
- Líneas: 3891
- Líneas revisadas: 3941
- Oportunidades aplicadas: 5
- Líneas borradas por quedar obsoletas: 18
- Dudosos: el plan decía 3891 y el recuento dio 3941 (`envios` 637 vs 632; `estFiltrosMulti` 55 vs 39; `estPorProdPeriodo` 127 vs 113; `estPorProdUnPresentacion` 113 vs 98); `detalleMedida` de `estVtasIva` redondea inline, no con `redondear2`; `diaSemanaProyeccion` arma el `Date` y `partesFechaUtcDateOnly` lo recibe; `isoDiaProyeccion` y `clavePeriodoEstPorProd` usan `padStart`, no `pad2`; `soloDigitos` sigue copiado en `facturaComprobanteQr.ts`; las etiquetas de mes y día siguen copiadas en `estVtasMcPct.ts`; `ETIQUETAS_MES` de `tableroVentas` no lleva el hueco 0; `matchColoresEnDescripcion`, `matchPresentacionEnDescripcion`, `promediosMensualesProyeccion`, `promedioDiarioProyeccion`, `pesosDiaSemanaDesdeHistoria` y `pesosDiasMesProyeccion` no tienen uso de runtime; Envios Programados y Conductor, Vtas por Prod., Vtas, Ptos y Cobros y Vtas & Proyecciones siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/envios.ts (632 líneas)
- src/lib/enviosConductorPublico.ts (39 líneas)
- src/lib/estadisticasProductosRoutes.ts (11 líneas)
- src/lib/estCategorizacionTypes.ts (22 líneas)
- src/lib/estFiltrosMulti.ts (39 líneas)
- src/lib/estPorProdColores.ts (43 líneas)
- src/lib/estPorProdPeriodo.ts (113 líneas)
- src/lib/estPorProdPresentacion.ts (82 líneas)
- src/lib/estPorProdTypes.ts (6 líneas)
- src/lib/estPorProdUnPresentacion.ts (98 líneas)
- src/lib/estProyeccionCalendario.ts (314 líneas)
- src/lib/estProyecciones.ts (1134 líneas)
- src/lib/estProyeccionIngresos.ts (112 líneas)
- src/lib/estVtasAgregar.ts (722 líneas)
- src/lib/estVtasIva.ts (524 líneas)

### 44. src/lib (raiz) (4/13)

- Estado: hecho
- Archivos: 16
- Líneas: 3763
- Líneas revisadas: 3773
- Oportunidades aplicadas: 6
- Líneas borradas por quedar obsoletas: 57
- Dudosos: el plan decía 3763 y el recuento dio 3773 (`factura` 1339 vs 1329); `roundArs2` trata no finitos y `redondear2` no; `unDecimal` de cobertura trata no finitos y `redondearCantidadUnDecimal` no; `nombreClienteFactura` recorta y pasa a mayúsculas sin colapsar espacios; `formatoCuitPdf` devuelve el original si no hay 11 dígitos y `formatearCuitMascara` no; `digitosWhatsapp` trata `null` y `soloDigitos` no; `esTipoComprobanteFiscal` recibe string y `esFacturaTipoFiscal` recibe `FacturaTipo`; `totalLineaConDescuento` hace piso después de los centavos; `saldoPendienteTrasCobro` e `impCobradoDesdeCobros` redondean inline; los logos de aproximación y del comprobante cargan fuentes y tipos distintos; `ETIQUETAS_MES` de `tableroVentas` no lleva el hueco 0; Facturas, Presupuestos y Crear siguen siendo pantallas distintas; Vtas por Prod., Vtas, Ptos y Cobros y Vtas & Proyecciones siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/estVtasMcPct.ts (592 líneas)
- src/lib/estVtasMontoCat.ts (205 líneas)
- src/lib/estVtasOrdenBarras.ts (19 líneas)
- src/lib/estVtasTypes.ts (223 líneas)
- src/lib/exportAproximacionCodigoPdfClient.ts (55 líneas)
- src/lib/exportPxDiffTypes.ts (40 líneas)
- src/lib/factura.ts (1329 líneas)
- src/lib/facturacionRoutes.ts (40 líneas)
- src/lib/facturaComprobantePdfClient.ts (175 líneas)
- src/lib/facturaComprobantePdfEmisor.ts (56 líneas)
- src/lib/facturaComprobantePdfRedes.ts (174 líneas)
- src/lib/facturaComprobanteQr.ts (106 líneas)
- src/lib/facturaFiscal.ts (543 líneas)
- src/lib/facturaFormasPagoPdf.ts (84 líneas)
- src/lib/facturaStockCobertura.ts (95 líneas)
- src/lib/familiaCombinacion.ts (27 líneas)

### 45. src/lib (raiz) (5/13)

- Estado: hecho
- Archivos: 13
- Líneas: 2841
- Líneas revisadas: 2910
- Oportunidades aplicadas: 3
- Líneas borradas por quedar obsoletas: 7
- Dudosos: el plan decía 2841 y el recuento dio 2910 (`fechaArgentina` 384 vs 346; `format` 171 vs 140); `fechaArgentina` usa `padStart`, no `pad2`; `fetchPedidoHistoriaDetalle` no es `fetchApiJson` (Ref. soporte y mensajes por status); `ivaRatioMargenContribucion` e `iibbRatioMargenContribucion` usan alícuotas distintas; `filtrarPagosMargenContribucion` y `filtrarPagosCostosFinancieros` filtran flags distintos; `LogoTiendaColorPdf` y `FacturaComprobantePdfLogo` tienen la misma forma y nombres distintos; `Math.round(porc * 100) / 100` de la serie MC es `redondear2` inline; `mcPondPromedioDeMarcacion` redondea a 1 decimal; `diasCalendarioDesdeHastaIsoYmdArgentina` y `diffCalendarDaysIsoYmdArgentina` no tratan igual el orden de fechas; `nombrePagoNormalizado` no recorta ni colapsa espacios; `normalizarNombreLista` de `pxListasPreciosCategoria` y la descripción de Lista Productos siguen con el cuerpo de `normalizarTextoMayusculasEsAr`; Cobros & Cx Financiero y Margen Contribución siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/fechaArgentina.ts (346 líneas)
- src/lib/fetchPedidoHistoriaDetalle.ts (69 líneas)
- src/lib/filtroCatalogoProducto.ts (2 líneas)
- src/lib/finAnaCosFina.ts (63 líneas)
- src/lib/finAnaCosFinaPagos.ts (196 líneas)
- src/lib/finAnaCosFinaTerminalesMarcas.ts (8 líneas)
- src/lib/finAnaMargenContribucion.ts (739 líneas)
- src/lib/finAnaMcCategorias.ts (354 líneas)
- src/lib/finAnaMcColumnas.ts (226 líneas)
- src/lib/finAnaMcFormulas.ts (59 líneas)
- src/lib/flujoDeFondoFilas.ts (82 líneas)
- src/lib/format.ts (140 líneas)
- src/lib/generarPdfAproximacionCodigoImagen.ts (557 líneas)

### 46. src/lib (raiz) (6/13)

- Estado: hecho
- Archivos: 25
- Líneas: 3727
- Líneas revisadas: 3727
- Oportunidades aplicadas: 3
- Líneas borradas por quedar obsoletas: 0
- Dudosos: el recuento posterior dio 3739 porque los `select` explícitos y los imports sumaron más líneas de las que se sacaron; `partesIsoYmd` no valida el día gregoriano y `parseIsoYmdParts` sí; `etiquetaCondicionIvaArca` recorta y pasa a mayúsculas sin colapsar espacios; `pesosFormaPagoPdf` redondea a centavos y después hace techo al peso; `ivaCreditoDesdeTotalConIva21` redondea al peso entero, no con `redondear2`; `generarPdfAproximacionCodigoImagen` arma el `Uint8Array` sin el chequeo `instanceof ArrayBuffer`; `mktCalendarioPublicaciones` y `mktPublicacionesEstadisticas` usan `padStart`, no `pad2`; `importProgressDb` y `competenciaPreciosProgressDb` tienen estados distintos; Facturas, Presupuestos y Crear, Calendario, Ideas y Objetivos, Lista Prod. Prov. e Imp. Lista PDF siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/generarPdfFacturaComprobante.ts (1628 líneas)
- src/lib/generarPdfPedido.ts (202 líneas)
- src/lib/generarPdfResumenAumentosImport.ts (241 líneas)
- src/lib/gestionProductosRoutes.ts (106 líneas)
- src/lib/globalPtoVtas.ts (89 líneas)
- src/lib/horarioSucursal.ts (66 líneas)
- src/lib/importListaPdf.ts (51 líneas)
- src/lib/importProgressDb.ts (140 líneas)
- src/lib/ingreso.ts (14 líneas)
- src/lib/ivaDesdeTotalBruto21.ts (11 líneas)
- src/lib/listaPreciosFiltros.ts (10 líneas)
- src/lib/listaPreciosPdfMatriz.ts (277 líneas)
- src/lib/listaProductos.ts (61 líneas)
- src/lib/main-app-areas.ts (76 líneas)
- src/lib/marketingRoutes.ts (14 líneas)
- src/lib/mktCalendarioPublicaciones.ts (200 líneas)
- src/lib/mktColoresMarca.ts (62 líneas)
- src/lib/mktContenidoUrlDrive.ts (17 líneas)
- src/lib/mktPublicaciones.ts (39 líneas)
- src/lib/mktPublicacionesCatalogo.ts (7 líneas)
- src/lib/mktPublicacionesEstadisticas.ts (113 líneas)
- src/lib/mktPublicacionesIdeas.ts (20 líneas)
- src/lib/mktPublicacionesObj.ts (103 líneas)
- src/lib/montoArMask.ts (133 líneas)
- src/lib/numeroComprobanteCompra.ts (47 líneas)

### 47. src/lib (raiz) (7/13)

- Estado: hecho
- Archivos: 25
- Líneas: 2046
- Líneas revisadas: 2047
- Oportunidades aplicadas: 2
- Líneas borradas por quedar obsoletas: 5
- Dudosos: el plan decía 2046 y el recuento dio 2047 (`pedidosTintometrico` 44 vs 34; `parseRespuestaIaCoincidencias` 151 vs 160); `parsePrecio` conserva centavos y `parsePrecioArgentino` devuelve pesos enteros; `redondearCantidadComponente` redondea a 4 decimales y la guía pide no usar `cantidadUnDecimal` ahí; `unDecimal` de `ventaMovimientosStock` es el mismo cuerpo que `redondearCantidadUnDecimal`; `unDecimal` de `facturaStockCobertura` trata no finitos; varios listados siguen armando `totalPaginas` y `skip` sin `totalPaginasFromTotal` / `skipForPagina`; `listaPrecios` devuelve 1 página si `pagina` es null; la clave de `pxCompetenciaRows` es `codTienda:idProveedor`, no `idReferenciaPxCompetencia`; `pedidoUrgenteCantidades` importa el tipo desde `TablaPedidoUrgente`; `pxCompetenciaVinculos` importa el tipo desde el servicio; `MIN_CARACTERES` = 3 sigue como constantes distintas; `hayFiltroActivoPxListas` y `hayFiltroExtraPedidoUrgente` no son la misma; `descripcionPedidoTintometrico` sigue siendo `BASE - COD. X`; `fmtPromVtaUnDecimal` muestra siempre 1 decimal y `fmtCantidad` oculta el `,0`; Pedir Mercadería, Px Competencia, Pedidos A Fábrica y Ptos. Vtas. siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/pagination.ts (16 líneas)
- src/lib/parsearImport.ts (163 líneas)
- src/lib/parsePrecioArgentino.ts (69 líneas)
- src/lib/parseRespuestaIaCoincidencias.ts (160 líneas)
- src/lib/pasosFormaPagoCobro.ts (248 líneas)
- src/lib/pdfjsServerLoad.ts (26 líneas)
- src/lib/pedidoAFabricaPromVta.ts (307 líneas)
- src/lib/pedidos.ts (63 líneas)
- src/lib/pedidosTintometrico.ts (34 líneas)
- src/lib/pedidoUrgenteCantidades.ts (43 líneas)
- src/lib/pedidoUrgenteMatchDux.ts (147 líneas)
- src/lib/permisos.ts (177 líneas)
- src/lib/porcentajeCentMask.ts (118 líneas)
- src/lib/precioComparacionPedidoUrgenteReposicion.ts (63 líneas)
- src/lib/prisma.ts (44 líneas)
- src/lib/prodIaDisenoCatalogos.ts (46 líneas)
- src/lib/prodListaTerminacion.ts (8 líneas)
- src/lib/prodProducto.ts (9 líneas)
- src/lib/productoCompuesto.ts (73 líneas)
- src/lib/prodVarioRecepcion.ts (25 líneas)
- src/lib/ptoVtaFactura.ts (36 líneas)
- src/lib/ptoVtaReglas.ts (52 líneas)
- src/lib/pxCompetencia.ts (31 líneas)
- src/lib/pxCompetenciaFiltros.ts (46 líneas)
- src/lib/pxCompetenciaVinculos.ts (42 líneas)

### 48. src/lib (raiz) (8/13)

- Estado: hecho
- Archivos: 25
- Líneas: 1907
- Líneas revisadas: 1920
- Oportunidades aplicadas: 3
- Líneas borradas por quedar obsoletas: 4
- Dudosos: el plan decía 1907 y el recuento dio 1920 (`sesion-arranque` 27 vs 14); `roundMargenPxListaPct` recorta a ≥ 0 y después redondea a 2, no es `redondear2`; `escaparRegex` de formato tintométrico también escapa `/` y `-`; `normalizeSelectSearchText` usa `toLocaleLowerCase("es")` y `normalizeForSearch` usa `toLowerCase`; `SucursalPedido`, `SucursalPreferida`, `SucursalTransf` y `SucursalTransfDepositos` son el mismo union con nombres distintos; `SUCURSAL_LABEL_PEDIDO` va en Title Case y `SUCURSAL_LABEL_TRANSF` en MAYÚSCULAS; `textoMatch` pasa a mayúsculas sin colapsar espacios; la descripción de Lista Productos sigue con el cuerpo inline de `normalizarTextoMayusculasEsAr`; `fmtNumeroTransferenciaInterna` usa `padStart`, no `pad2`; `stockTransferenciasClient` importa tipos desde servicios; `matchColoresEnDescripcion` no tiene uso de runtime; `revalidateListaPrecios` recorre otras rutas; Px Listas y Px Competencia, Calc. Litros y Px Tintométrico, Trans. Depósitos y Control Stock siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/pxListaEnteroMask.ts (41 líneas)
- src/lib/pxListasCompetenciaRef.ts (47 líneas)
- src/lib/pxListasPrecios.ts (35 líneas)
- src/lib/pxListasPreciosCategoria.ts (45 líneas)
- src/lib/pxListasPreciosCelda.ts (199 líneas)
- src/lib/pxListasPreciosExcel.ts (74 líneas)
- src/lib/pxListasPreciosFiltros.ts (27 líneas)
- src/lib/pxListasPreciosFormat.ts (46 líneas)
- src/lib/reposicionCorp.ts (109 líneas)
- src/lib/revalidatePedidosMercaderia.ts (9 líneas)
- src/lib/revalidatePedidoUrgenteTrasCambioIvaSaldo.ts (13 líneas)
- src/lib/seguimientoFiscalAlias.ts (29 líneas)
- src/lib/selectSearch.ts (45 líneas)
- src/lib/sesion.ts (134 líneas)
- src/lib/sesion-arranque.ts (14 líneas)
- src/lib/stockTransferenciaNumero.ts (27 líneas)
- src/lib/stockTransferenciasClient.ts (175 líneas)
- src/lib/sucursalCorporativo.ts (16 líneas)
- src/lib/sucursalPreferida.ts (50 líneas)
- src/lib/sugerirCatalogoProducto.ts (257 líneas)
- src/lib/tiendaCalculosLts.ts (52 líneas)
- src/lib/tintometricoFormatoCod.ts (181 líneas)
- src/lib/transfDepositosControl.ts (230 líneas)
- src/lib/transfDepositosTypes.ts (49 líneas)
- src/lib/types.ts (3 líneas)

### 49. src/lib/raiz a mercadopago (9/13)

- Estado: hecho
- Archivos: 25
- Líneas: 2960
- Líneas revisadas: 3105
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 10
- Dudosos: el plan decía 2960 y el recuento dio 3105 (`ui-classes` 406 vs 261); `unDecimal` de `facturaStockCobertura` trata no finitos y `redondearCantidadUnDecimal` no; `BALANCE_MODAL_TH_DERECHA_CLASS` y `TH_NUM_DERECHA_CLASS` son el mismo string y la guía nombra las dos; `BALANCE_MODAL_CELL_MIN_CLASS` y `CELDA_MIN_CLASS` también; `BALANCE_MODAL_TD_DERECHA_CLASS` suma `font-normal`; `wsfeDummy` trata un `ARCA_ENV` inválido como `homo` y `parseAmbiente` devuelve error; `leerPems` y `leerPemsConstancia` leen nombres ENV distintos; `vwTextPdfFuente` es el blob Base64 de las fuentes; `ventaMovimientosStock` y `facturaStockCobertura` importan el tipo desde el servicio; `useProductoCompuestoTienda` importa `aFilaComponente` desde el componente; `HEADER_ACCIONES_PANEL_CLASS` y otras constantes de `ui-classes` unen con `.join(" ")`; `vtasCobrosRoutes` importa `./appRoutes`; `usuarioSesion` usa `as Record<string, unknown>`; WSAA, WSFEv1 y Constancia, y env vs firma de Mercado Pago, siguen siendo clientes distintos; Facturas, Presupuestos y Crear, Lista Productos y Usuarios, Consulta Técnica y WhatsApp Prueba siguen siendo pantallas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/ui-classes.ts (261 líneas)
- src/lib/usuarios.ts (70 líneas)
- src/lib/usuarioSesion.ts (128 líneas)
- src/lib/utils.ts (6 líneas)
- src/lib/ventaMovimientosStock.ts (194 líneas)
- src/lib/vinculosTiendaUi.ts (90 líneas)
- src/lib/vtasCobrosRoutes.ts (8 líneas)
- src/lib/vwTextPdfFuente.ts (3 líneas)
- src/lib/arca/cms.ts (79 líneas)
- src/lib/arca/constancia.ts (241 líneas)
- src/lib/arca/env.ts (395 líneas)
- src/lib/arca/index.ts (23 líneas)
- src/lib/arca/soap.ts (192 líneas)
- src/lib/arca/types.ts (114 líneas)
- src/lib/arca/wsaa.ts (156 líneas)
- src/lib/arca/wsfev1.ts (390 líneas)
- src/lib/arca/xml.ts (48 líneas)
- src/lib/hooks/useAplicarSucursalPreferidaSiVacia.ts (34 líneas)
- src/lib/hooks/useCatalogosProductoTienda.ts (75 líneas)
- src/lib/hooks/useFiltrosConBusqueda.ts (122 líneas)
- src/lib/hooks/usePosicionIvaComparacionAutoRefresh.ts (58 líneas)
- src/lib/hooks/useProductoCompuestoTienda.ts (144 líneas)
- src/lib/hooks/useTitularesFinancierosTesoreria.ts (33 líneas)
- src/lib/mercadopago/env.ts (31 líneas)
- src/lib/mercadopago/firmaWebhook.ts (65 líneas)

### 50. src/lib/mercadopago a validations (10/13)

- Estado: hecho
- Archivos: 25
- Líneas: 2142
- Líneas revisadas: 2142
- Oportunidades aplicadas: 4
- Líneas borradas por quedar obsoletas: 27
- Dudosos: `fechaIsoYmdSchema` sigue copiado en `tesoreriaMovimientos`, `mktPublicaciones` y `globalPtoVtas`; el `isoYmdSchema` de Envios y de Marketing valida el día gregoriano y el de Comp. Compras no; `nombreCobrosMetodoSchema` y `familiaNombreSchema` conservan el cuerpo de `normalizarTextoMayusculasEsAr`; el nombre de desc. especial usa `toUpperCase`, no `es-AR`; `refineAlMenosUnFiltroCategoria` y `refineAlMenosUnaCondicion` tienen mensajes distintos; IVA e IIBB siguen siendo libros distintos; `guardarRelacionObjetivoBalIvaSchema` solo está en IVA; Comp. Compras, Envios, Feriados, Cuotas, Cajas, Consulta Técnica y Mercado Pago Point siguen siendo contratos distintos; `listarTerminalesPoint` y `crearOrdenPoint` no tienen Action ni UI; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/mercadopago/http.ts (104 líneas)
- src/lib/mercadopago/point.ts (184 líneas)
- src/lib/validations/analisisCatFamilias.ts (101 líneas)
- src/lib/validations/arcaConstancia.ts (10 líneas)
- src/lib/validations/balCxFinanciero.ts (11 líneas)
- src/lib/validations/balCxMercaderia.ts (20 líneas)
- src/lib/validations/balIibb.ts (36 líneas)
- src/lib/validations/balIva.ts (54 líneas)
- src/lib/validations/cajasTesoreria.ts (70 líneas)
- src/lib/validations/cobrosCuota.ts (35 líneas)
- src/lib/validations/cobrosPorSucursal.ts (43 líneas)
- src/lib/validations/common.ts (68 líneas)
- src/lib/validations/comparacionCompetencia.ts (11 líneas)
- src/lib/validations/competenciaPrecios.ts (96 líneas)
- src/lib/validations/consultaTecnica.ts (81 líneas)
- src/lib/validations/controlComprobantes.ts (172 líneas)
- src/lib/validations/cotizacionUsd.ts (9 líneas)
- src/lib/validations/descEspecialReglas.ts (80 líneas)
- src/lib/validations/descPromo.ts (291 líneas)
- src/lib/validations/descuentosListaPrecioReglas.ts (73 líneas)
- src/lib/validations/envios.ts (372 líneas)
- src/lib/validations/estPorProdColores.ts (36 líneas)
- src/lib/validations/estPorProdPresentacion.ts (111 líneas)
- src/lib/validations/estPorProdUnPresentacion.ts (38 líneas)
- src/lib/validations/estProyFeriado.ts (36 líneas)

### 51. src/lib/validations (11/13)

- Estado: hecho
- Archivos: 25
- Líneas: 2075
- Líneas revisadas: 2075
- Oportunidades aplicadas: 8
- Líneas borradas por quedar obsoletas: 40
- Dudosos: `fechaIsoYmdSchema` sigue copiado en `tesoreriaMovimientos`; `urlHttpOpcionalSchema` sigue copiado en `sucursalCatalogo`; el `isoYmdSchema` de Factura usa el mensaje «Fecha inválida.» y no `fechaIsoYmdSchema`; Comp. Compras no valida el día gregoriano; `condicionIvaSchema` de Ptos. Vtas. y `clienteCondicionIvaSchema` de Envios no son idénticos; la URL de Drive es obligatoria y la de Envios tiene otro mensaje; `nombreCatalogoSchema` de Gastos usa `toUpperCase`, no `es-AR`; `iiBb` y `domicilioComercial` de Ptos. Vtas. no colapsan espacios; `comentariosFinBalGastoFinalSchema` no colapsa espacios; `ivaPoliticaFormSchema` usa `toUpperCase`; `crearFinBalGastoFinalSchemaBase` y `editarFinBalGastoFinalSchemaBase` repiten el `superRefine` dentro del mismo archivo; `primerErrorZod` de lista precios saltea strings vacíos; Marketing, Facturas, Presupuestos, Crear, Lista Productos, Ptos. Vtas., Cobros & Cx Financiero, Gastos y Mercado Pago Point siguen siendo contratos distintos; `listarTerminalesPoint` y `crearOrdenPoint` no tienen Action ni UI; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/validations/estVtasMontoCat.ts (68 líneas)
- src/lib/validations/factura.ts (311 líneas)
- src/lib/validations/facturaFiscalObligatoria.ts (17 líneas)
- src/lib/validations/finAnaCosFina.ts (30 líneas)
- src/lib/validations/finAnaCosFinaPago.ts (123 líneas)
- src/lib/validations/finAnaCosFinaTerminalMarca.ts (30 líneas)
- src/lib/validations/finAnaMcCategorias.ts (38 líneas)
- src/lib/validations/finBalGastoMensualBalance.ts (130 líneas)
- src/lib/validations/finBalGastosCatalogo.ts (232 líneas)
- src/lib/validations/globalPersonal.ts (99 líneas)
- src/lib/validations/globalPtoVtas.ts (111 líneas)
- src/lib/validations/importar.ts (28 líneas)
- src/lib/validations/ingreso.ts (36 líneas)
- src/lib/validations/iva.ts (34 líneas)
- src/lib/validations/listaPrecios.ts (168 líneas)
- src/lib/validations/listaProductos.ts (207 líneas)
- src/lib/validations/margenContribucionDesc.ts (51 líneas)
- src/lib/validations/mercadoPagoPoint.ts (82 líneas)
- src/lib/validations/mktColoresMarca.ts (51 líneas)
- src/lib/validations/mktContenidoDriveTipo.ts (24 líneas)
- src/lib/validations/mktContenidoUrlDrive.ts (42 líneas)
- src/lib/validations/mktPublicaciones.ts (49 líneas)
- src/lib/validations/mktPublicacionesCatalogo.ts (24 líneas)
- src/lib/validations/mktPublicacionesIdeas.ts (62 líneas)
- src/lib/validations/mktPublicacionesObj.ts (28 líneas)

### 52. src/lib/validations (12/13)

- Estado: hecho
- Archivos: 25
- Líneas: 1511
- Líneas revisadas: 1511
- Oportunidades aplicadas: 6
- Líneas borradas por quedar obsoletas: 20
- Dudosos: `fechaFacturaIsoSchema` usa otro mensaje y no es `fechaIsoYmdSchema`; el `isoYmdSchema` de Factura usa «Fecha inválida.»; Comp. Compras no valida el día gregoriano; el nombre de Sucursales usa «Ingresá el nombre.» y tope 120; `nombreCobrosMetodoSchema` suma el transform de mayúsculas; `nombreCatalogoSchema` de Gastos usa `toUpperCase`; los flags SI/NO de proveedor se parecen dentro del mismo archivo; `motivoSchema` y `comentarioSchema` de transferencias tienen mensajes distintos; la unión de competidor de Px Listas se repite dentro del mismo archivo; los params de página de Tienda, Stock, Px Listas, Px Competencia y Pedidos no son el mismo objeto; `codTienda` de reposición y de confirmar/reservar stock no es `listaPreciosCodTiendaSchema`; Prisma en Actions de stock y reposición sigue aceptado en §5; Pedir Mercadería, Reposición, Control Stock, Trans. Depósitos, Px Listas, Px Competencia, Proveedores, Sucursales, Cajas, Titulares e IA Diseño siguen siendo contratos distintos; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/validations/parseListaPreciosPdfMatriz.ts (26 líneas)
- src/lib/validations/pedidoAFabrica.ts (31 líneas)
- src/lib/validations/pedidosLectura.ts (23 líneas)
- src/lib/validations/pedidosMutaciones.ts (135 líneas)
- src/lib/validations/prodIaDisenoCatalogos.ts (36 líneas)
- src/lib/validations/prodIaDisenoPromp.ts (56 líneas)
- src/lib/validations/prodIaDisenoPrompVar.ts (53 líneas)
- src/lib/validations/prodPreciosRex.ts (32 líneas)
- src/lib/validations/productoCompuesto.ts (36 líneas)
- src/lib/validations/productoPropioTienda.ts (7 líneas)
- src/lib/validations/proveedor.ts (249 líneas)
- src/lib/validations/ptoVtaFactura.ts (12 líneas)
- src/lib/validations/pxCompetencia.ts (11 líneas)
- src/lib/validations/pxListasPrecios.ts (107 líneas)
- src/lib/validations/reposicion.ts (143 líneas)
- src/lib/validations/seguimientoFiscal.ts (7 líneas)
- src/lib/validations/stock.ts (15 líneas)
- src/lib/validations/stockMovimientos.ts (21 líneas)
- src/lib/validations/stockTransferencias.ts (145 líneas)
- src/lib/validations/sucursalCatalogo.ts (123 líneas)
- src/lib/validations/tesoreriaMovimientos.ts (116 líneas)
- src/lib/validations/tesoreriaTipoCaja.ts (44 líneas)
- src/lib/validations/tesoreriaTitulares.ts (21 líneas)
- src/lib/validations/tienda.ts (20 líneas)
- src/lib/validations/transfDepositos.ts (42 líneas)

### 53. src/lib/validations a whatsapp (13/13)

- Estado: hecho
- Archivos: 12
- Líneas: 928
- Líneas revisadas: 928
- Oportunidades aplicadas: 2
- Líneas borradas por quedar obsoletas: 4
- Dudosos: `completarWhatsappIa` y `completarConsultaTecnica` se parecen dentro del mismo archivo, con topes, logs y reintento distintos; `sinAcento` de `armado` no es `normalizeForSearch`; el fetch de estado en `SincronizarCompetenciaModal` solo lee `running`; `telefonoWhatsappSchema` exige `+` y `telefonoWhatsappCanonico` no; WhatsApp Prueba y Consulta Técnica siguen siendo clientes distintos del mismo HTTP; Mercado Pago y WhatsApp siguen siendo firmas distintas; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- src/lib/validations/ventaMovimientosStock.ts (36 líneas)
- src/lib/validations/whatsappPrueba.ts (35 líneas)
- src/lib/validations/whatsappWebhook.ts (116 líneas)
- src/lib/whatsapp/env.ts (60 líneas)
- src/lib/whatsapp/enviarTexto.ts (98 líneas)
- src/lib/whatsapp/firmaWebhook.ts (27 líneas)
- src/lib/whatsapp/ia/armado.ts (158 líneas)
- src/lib/whatsapp/ia/completar.ts (271 líneas)
- src/lib/whatsapp/ia/env.ts (33 líneas)
- src/lib/whatsapp/ia/limites.ts (20 líneas)
- src/lib/whatsapp/telefono.ts (55 líneas)
- src/lib/whatsapp/tipos.ts (19 líneas)

### 54. src/hooks

- Estado: hecho
- Archivos: 1
- Líneas: 70
- Líneas revisadas: 70
- Oportunidades aplicadas: 0
- Líneas borradas por quedar obsoletas: 0
- Dudosos: el poll no usa `fetchApiJson` porque el status de competencia no es el payload `{ ok, data }`; `ImportStatusIndicator` tiene otro intervalo y otro endpoint

Archivos:

- src/hooks/useCompetenciaSyncStatusPoll.ts (70 líneas)

### 55. src/types

- Estado: hecho
- Archivos: 4
- Líneas: 48
- Líneas revisadas: 48
- Oportunidades aplicadas: 0
- Líneas borradas por quedar obsoletas: 0
- Dudosos: `ProveedorResumen` solo se usa dentro de `producto.types`; `ProductoCompleto` y `ServiceResult` siguen en uso; `qrcode.d.ts` declara el módulo

Archivos:

- src/types/index.ts (2 líneas)
- src/types/producto.types.ts (29 líneas)
- src/types/qrcode.d.ts (10 líneas)
- src/types/service.types.ts (7 líneas)

### 56. scripts + alba-scraper + alba-scraper/src (1/2)

- Estado: hecho
- Archivos: 30
- Líneas: 2315
- Líneas revisadas: 2315
- Oportunidades aplicadas: 5
- Líneas borradas por quedar obsoletas: 127
- Dudosos: `loadEnv` de `prisma.config.ts` parsea distinto; `parseArgs` de los one-shot tienen textos de ayuda distintos; el chequeo de `DATABASE_URL` de ejemplo tiene mensajes distintos; los `main` de create/migrate se parecen, con SQL y log distintos; varios scripts siguen importando `src/lib/db.ts`, que §5 da por reemplazado por Prisma y el archivo no está; la clave de `seed-px-listas-ref-mer-gar` es `codTienda:idProveedor`, no `idReferenciaPxCompetencia`; `catalog.ts` ya usa `utils` del scraper; `db:simulate-api-tienda` apunta a un archivo que no está; `rawUsage` de `audit-schema-usage` se calcula y no se imprime; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- scripts/audit-schema-columns.mjs (75 líneas)
- scripts/audit-schema-usage.mjs (66 líneas)
- scripts/create-lista-precios-proveedores.sql (66 líneas)
- scripts/create-lista-precios-tienda.sql (53 líneas)
- scripts/cx-mercaderia-px-lista-nov-2026.ts (190 líneas)
- scripts/export-db-to-excel.ts (137 líneas)
- scripts/fix-lista-precios-proveedores-columnas.ts (110 líneas)
- scripts/fix-lista-precios-tienda-cod-ext.ts (69 líneas)
- scripts/init-schema.ts (35 líneas)
- scripts/migrate-descripciones-listas.sql (36 líneas)
- scripts/migrate-proveedores-to-prisma.sql (69 líneas)
- scripts/normalize-clientes-cel.ts (90 líneas)
- scripts/purge-huerfanos-prod-tienda.ts (77 líneas)
- scripts/purge-lista-precio-proveedor-sin-vinculo-tienda.ts (139 líneas)
- scripts/purge-prod-ped-merc-reposicion-por-bulto.ts (72 líneas)
- scripts/recalc-desc-especial.ts (17 líneas)
- scripts/recalc-descuentos-lista-precio.ts (17 líneas)
- scripts/run-create-lista-precios.ts (53 líneas)
- scripts/run-create-lista-precios-tienda.ts (53 líneas)
- scripts/run-migrate-descripciones-listas.ts (57 líneas)
- scripts/run-migrate-prisma.ts (57 líneas)
- scripts/seed-prod-competencia.ts (58 líneas)
- scripts/seed-px-listas-ref-mer-gar.ts (370 líneas)
- scripts/test-aplanar-pdf-matriz.ts (74 líneas)
- scripts/test-connection.ts (32 líneas)
- scripts/verify-pedidos-reposicion.ts (68 líneas)
- scripts/alba-scraper/.gitignore (4 líneas)
- scripts/alba-scraper/package.json (20 líneas)
- scripts/alba-scraper/README.md (17 líneas)
- scripts/alba-scraper/src/catalog.ts (134 líneas)

### 57. alba-scraper/src + alba-scraper (2/2)

- Estado: hecho
- Archivos: 11
- Líneas: 1137
- Líneas revisadas: 1137
- Oportunidades aplicadas: 1
- Líneas borradas por quedar obsoletas: 12
- Dudosos: `hexToRgb` del scraper normaliza y puede devolver null, y el de `colorMuestraImagen` no valida; `hexToRgbString` repite el parseo de `hexToRgb` dentro de `utils`; `slugify` usa NFKD y no es `normalizeForSearch`; `writeCsvFile` no crea el directorio y `writeCsv` sí; `familiaVisual` devuelve `Azulado` en las dos ramas del mismo `if`; el comentario de `index.ts` dice salida `../output` y el default es `docs/IA_DISEÑO`; `jpeg-js.d.ts` declara `decode` y el scraper solo usa `encode`; no se corrió el scraper contra Alba; el 3.1 dejó el cuerpo del paso 150 en pendiente aunque el índice y el siguiente dicen cerrado

Archivos:

- scripts/alba-scraper/src/colorScience.ts (246 líneas)
- scripts/alba-scraper/src/config.ts (79 líneas)
- scripts/alba-scraper/src/csv.ts (28 líneas)
- scripts/alba-scraper/src/csvIo.ts (105 líneas)
- scripts/alba-scraper/src/http.ts (114 líneas)
- scripts/alba-scraper/src/images.ts (79 líneas)
- scripts/alba-scraper/src/index.ts (223 líneas)
- scripts/alba-scraper/src/jpeg-js.d.ts (23 líneas)
- scripts/alba-scraper/src/types.ts (104 líneas)
- scripts/alba-scraper/src/utils.ts (121 líneas)
- scripts/alba-scraper/tsconfig.json (15 líneas)

