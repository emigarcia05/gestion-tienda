# Guía Backend — vigente

Stack: **Next.js 16 App Router**, **Prisma 7**, **Zod v4**, **iron-session**. Zona horaria de negocio: **Argentina (UTC−3)**.

**No leas este archivo entero.** Usá la tabla y saltá al § del dominio o principio que estás tocando.

El contrato HTTP de una API externa (ARCA, WhatsApp / Meta, `OPENIA_`, Mercado Pago) no vive acá. Vive en `docs/BACKEND_API_GUIDELINES.md`.

| Qué estás haciendo | Leer |
|--------------------|------|
| Cualquier Action / API route nueva | **Guía para IA** + **§1.2** + patrón **§2.1–2.4** |
| Mutación crítica (borrar, sync, import, API externa) | **§1.2.3** |
| Payload / IDs Zod | **§1.2.2** + **§1.2.4** |
| Error / `ActionResult` | **§1.5** |
| Prisma, Neon, índices | **§1.4** |
| Fecha / hora de negocio | **§1.3** |
| Proveedores / lista precios / descuentos / USD / REX | **§3.1–3.2** |
| Tienda, vínculos, costo, stockeable, compuestos | **§3.3** |
| Stock, transferencias, notificaciones, Cx Merc / Cx Fin | **§3.4** |
| Px Listas / Px Competencia | **§3.5** |
| Comp. Categorías | **§3.6** |
| Pedidos (urgente, reposición, historial, a fábrica, sobrestock) | **§3.7** |
| Finanzas (tesorería, gastos, balance, IVA, IIBB, M.C., cobros) | **§3.8** |
| Estadísticas VENTAS | **§3.9** |
| Marketing (eliminado) | **§3.10** + **§5** |
| Asistente IA | **§3.11** |
| Route Handlers internos | **§3.12** |
| Tipos pintura / rendimientos / tintométrico | **§3.13** |
| Envios | **§3.14** |
| Facturación (persistencia, emisión, cobros, PDF de negocio) | **§3.15** |
| WhatsApp prueba (pantalla, tablas, gates) | **§3.16** |
| Consulta Técnica (pantalla, tablas, gates) | **§3.17** |
| Mercado Pago Point (persistencia y webhook interno) | **§3.18** |
| Cliente OpenAI (`OPENIA_`) | `docs/BACKEND_API_GUIDELINES.md` **§4** + **§3.16** o **§3.17** |
| Prohibido reintroducir | **§5** |
| IA Diseño / scraper / CSV | `docs/AGENTEIA_GUIDELINES.md` |
| UI / estilos / PDF visual | `docs/FRONTEND_GUIDELINES.md` |

---

## Guía para IA

1. **Action** = sesión (`getRol` / `esEditor`) + permiso (`puede` / `PERMISOS`) + Zod (`unknown` + `safeParse`) + delegación a `src/services/`. Devolver `ActionResult`.
2. **Autorización primero.** Antes de parsear o tocar servicios. El layout no autoriza la Action.
3. **Prohibido `any`.** TypeScript estricto.
4. **Sin lógica de negocio pesada ni Prisma en Actions nuevas.** Deuda aceptada en **§5**: no copiar el patrón.
5. **Una sola entrada por operación.** No Action + API route duplicados. Jobs largos (import, scraping) = Route Handler.
6. **Mutaciones críticas:** gate doble módulo + `esEditor()`, salvo excepciones de **§1.2.3**.
7. **IDs:** `cuid` → `prismaCuidSchema`; UUID → `uuidSchema`; mixto → `prismaCuidOrUuidSchema` / `globalSucursalIdSchema` / `prismaIdSchema`; `cod_ext` / `cod_tienda` → esquemas en `@/lib/validations/common`.
8. **Errores:** `{ ok: false, error: string }` controlado. No stack ni SQL al cliente. Loguear en servidor con prefijo `[modulo][fn]`.
9. **TZ:** `@/lib/fechaArgentina`. No `Date#getHours()` ni `toLocaleDateString` sin `timeZone`.
10. **Naming:** Px Competencia = `pxCompetencia*`. Px Listas = `pxListasPrecios*`.
11. **Gates repetidos:** `@/lib/actionGates.ts`. API: `@/lib/apiRouteAuth.ts`.
12. **Errores Zod / ServiceResult:** `@/lib/actionResult.ts` (`firstZodErrorMessage`, `firstZodFlattenErrorMessage`, `firstZodFieldErrorsFindBoolean`, `zodFail`, `fromServiceResult`). No copiar flatten local.
13. **Al cerrar:** actualizar este documento si cambió modelo, servicio, regla o patrón de back. Lint: `npx eslint src --max-warnings 0`.
14. **Cantidad / stock:** `vtas_comprobantes_items.cantidad` y `stock_movimientos.cantidad` son `Decimal(12,1)`. Zod `cantidadUnDecimalPositivaSchema` (`@/lib/cantidadUnDecimal`).

---

## 1. Principios

### 1.1 Server Actions (`src/actions/`)

- `"use server"` al inicio. Exports: **`export async function`**. No re-exportar valores de runtime (strings, Zod, constantes); dispara `invalid-use-server-value`. `export type` sí. Literales compartidos: `src/services/` o `src/lib/`.
- Una Action no llama a otra Action. Extraer al servicio.

### 1.2 Seguridad

#### 1.2.1 Sesión (`src/lib/sesion.ts`)

- **iron-session** vía `getSesion()`, `getRol()`, `getIdPersonalSesion()`, `esEditor()`. `SesionData = { rol, idPersonal? }`. Cookie `gestion-rol`, 8 h.
- **Ingreso** (`/ingresar`): sucursal → usuario → contraseña. La RSC lista usuarios con `listarUsuariosIngreso` (pública; solo usuarios con sucursal **y** ≥1 módulo; devuelve `tieneContrasena`, nunca el hash). Actions en `src/actions/sesion.ts`; lógica en `src/services/ingreso.service.ts`; Zod en `src/lib/validations/ingreso.ts` (min 4 / max 128): `ingresarUsuarioAction`, `crearContrasenaUsuarioAction` (solo si `contrasena IS NULL`, `updateMany` condicional), `cerrarSesionAction` (`destroy`). Al ingresar se guarda `idPersonal` y **`rol = rolDesdeModulosPermitidos`** sobre los **módulos efectivos** (`modulosEfectivosUsuario`): `editor` si esos módulos incluyen `finanzas` (Administrador), si no `simple`. SUPER (`super_usuario`) recibe todos los módulos de `MAIN_APP_AREAS` e ingresa como `editor`. Si cambian los módulos, el rol se recalcula en el próximo ingreso.
- **Middleware** (`src/middleware.ts`): sin cookie `tienda-app-arranque` (sin `maxAge`) borra la cookie iron-session; sin cookie iron-session redirige a `/ingresar` salvo rutas públicas (`/ingresar`, `/cc/*`, `/conductor/*`; `esRutaPublica` en `src/lib/sesion-arranque.ts`). Visor Conductor: cookie httpOnly `tienda-conductor-visor`; con esa cookie cualquier otra ruta redirige al visor, salvo `/ingresar`, que la borra. Visor CC: cookie `tienda-cc-visor`. Pasa el pathname en `x-tienda-pathname`. El layout raíz carga el usuario (`obtenerUsuarioSesion`) y redirige a `/ingresar` si no hay `idPersonal` válido. Rutas `/api/*` fuera del matcher: cada Route Handler autoriza por su guard.
- `getRol()` ante cookie inválida: `"simple"` + log `[sesion][getRol]`.

#### 1.2.2 Checklist por Action (en este orden)

1. **Autorización:** `getRol()` / helper de `@/lib/actionGates` / `esEditor()` + `puede(rol, PERMISOS.*)`.
2. **Payload `unknown`** + `.safeParse()`. No tipar la firma con `z.infer`. Excepción: `FormData` o un ID `string` suelto, igual con Zod interno.
3. **IDs** según **§1.2.4**.
4. **Delegar** al servicio; `revalidatePath` de rutas canónicas; devolver `ActionResult`.
5. **Sin fugas:** `try/catch` alrededor de Prisma/servicios. Lecturas con shape vacío ante error.

#### 1.2.3 Gate doble: módulo + editor

`puede(rol, PERMISOS.<modulo>…)` **antes** de `esEditor()`.

**Excepciones (simple y editor pueden mutar):**

| Área | Qué |
|------|-----|
| Historial de pedidos | Recepción, marcar registrado, eliminar cabecera, PDF, correlativo NC (`pedidosHistoria.ts`). Lectura: RSC o `GET /api/pedidos-historia/[id]/detalle`. |
| Pedido urgente / tintométrico / enviar / reposición / a fábrica | Upserts de cantidades, PDF generar pedido, reglas reposición (incluye `unidadesPorBulto` → `prod_lista.bulto` vía `guardarBultoProdTienda`). |
| Stock / Trans. Depósitos / Movimientos | Control Stock, Movimientos, transferencias con doble confirmación, notificaciones. Permiso `stock.acceso`. |
| Gasto eventual (Balance · Gastos) | `PERMISOS.ayudaVendedor.cargarGasto` (`requireCargarGastoEventual`). |
| Envios | CRUD envío + PDF (`requireEnvios`). Alta de envío: `requireEnviosOFacturacion`. Catálogo clientes / `clientes_proyectos`: `requireClientesMutacion`. |
| Facturación | Emitir comprobante / CAE, NC y consultar ARCA (`requireFacturacionLectura`). No exige modo editor. |
| Consulta Técnica | Lectura y envío: `requireConsultaTecnicaLectura`. Alta/baja de fichas de recomendación: `requireEditorConsultaTecnica`. |
| Margen de contribución | Guardar DESC. y participación de una columna: `requireFinanzasLectura` (no solo editor). |

**Todo lo demás crítico** (catálogos maestros, finanzas, competencia, lista precios, usuarios, import, scraping, WhatsApp prueba): módulo + `esEditor()`.

#### 1.2.4 IDs Prisma

| Tipo | Schema | Modelos típicos |
|------|--------|-----------------|
| CUID | `prismaCuidSchema` | `Proveedor`, `PedidoHistoria`, gastos, tesorería, competencia, envíos |
| UUID | `uuidSchema` | `ProdPedMerc2`, `prod_rendimientos` |
| Mixto / seed | `prismaCuidOrUuidSchema`, `globalSucursalIdSchema`, `prismaIdSchema` | sucursales (incluye `suc_corporativo`); catálogos con UUID de backfill |
| `cod_ext` | `listaPreciosCodExtSchema` / `listaPreciosCodExtListSchema` | `proveedores_prod_lista` |
| `cod_tienda` | `listaPreciosCodTiendaSchema` | `prod_lista` |
| FK opcional reglas | `prismaIdOptionalNullableSchema` | descuentos (`""` → `null`) |

`proveedorId` en filtros: `prismaCuidSchema.optional()`. Mapas con claves FK: `z.record(prismaCuidSchema, …)` + tope de cardinalidad.

#### 1.2.5 Superficie mínima y ENV

- Action sin call sites → eliminarla (grep del nombre).
- Obligatorios en prod: `SESSION_SECRET` (≥ 32), `DATABASE_URL`. Migraciones: `DIRECT_URL` (`prisma.config.ts`).
- El código también lee, entre otras: `ARCA_*`, `WHATSAPP_*`, `OPENIA_*`, `MERCADOPAGO_*`, `ENVIOS_CONDUCTOR_TOKEN`, `COTIZACION_DOLAR`, `DUX_ID_STOCK_GUAYMALLEN`, `DUX_ID_STOCK_MAIPU`. El contrato de cada API externa va al documento de back API.
- `.env.example` hoy documenta `MERCADOPAGO_ACCESS_TOKEN` y `MERCADOPAGO_WEBHOOK_SECRET`. No commitear secretos.
- La app no consulta la API de DUX ni Google Sheets. No reintroducir esas integraciones.

### 1.3 Integridad y zona horaria

- Todo payload que toque BD: Zod **antes** de usarse. Preferir validar en la Action; en el servicio si se reutiliza.
- **`@/lib/fechaArgentina`**: `TIMEZONE_ARGENTINA = "America/Argentina/Buenos_Aires"`. Días entre calendarios `YYYY-MM-DD`: `diffCalendarDaysIsoYmdArgentina`. Persistencia `@db.Date` desde `YYYY-MM-DD`: `fechaUtcMediodiaDesdeIsoYmd`. `prismaDateOnlyFromIsoYmd` valida el ISO y puede devolver `null`. Lectura de un `Date` `@db.Date`: `isoYmdFromPrismaDateOnly` / `partesFechaUtcDateOnly` (`diaSemana` 1 = lunes … 7 = domingo).
- Solo fecha calendario: `parseIsoYmdParts`, no el TZ del runtime.

### 1.4 Arquitectura

- **Servicios** (`src/services/`): Prisma / SQL / reglas. Las Actions los invocan; no al revés.
- **Prisma / Neon:** `DATABASE_URL` = pooler (`src/lib/prisma.ts`, adapter `@prisma/adapter-pg`, `omit: { globalPersonal: { contrasena: true } }`). Migraciones: `DIRECT_URL` en `prisma.config.ts`. El pooler no sostiene `$transaction` interactiva: writes sueltos de stock van en un `create` anidado (`registrarStockMovimientos` sin `db`). **P3009:** no aplicar más migraciones hasta resolverla. No borrar carpetas de migraciones ya aplicadas. No editar migraciones con `finished_at`. Si el SQL falló por un nombre intermedio: migración idempotente, `prisma migrate resolve --rolled-back <nombre>`, `prisma migrate deploy`.
- **URLs:** `/{área}/{módulo}/{función}` con SSOT `APP_ROUTES` (`src/lib/appRoutes.ts`). Mutaciones: `revalidatePath` solo con constantes derivadas de `APP_ROUTES`. URLs viejas = redirects de `next.config.ts`.
- **`stockeable`:** `prod_lista.habilitado` (`whereProdTiendaStockeable`, `buildMapStockeable`, `isStockeableCodTienda`). Cada sucursal es depósito; el saldo es Σ `stock_movimientos` (INGRESO +, EGRESO −). `getIdDepositoPorSucursalCodigo` / `getStockReal` mapean un id de depósito (default 4565 Guaymallén / 16923 Maipú; override `DUX_ID_STOCK_*`) a la sucursal y leen el ledger local. No llaman a DUX.
- **Vínculo tienda ↔ proveedor:** `proveedores_prod_lista.cod_tienda`. Manual. `prod_lista.cod_ext` no existe.
- **`prod_lista.bulto`:** unidades por bulto (`Int?`). `null` = vacío. CHECK `prod_lista_bulto_positivo`. Persistencia: `tiendaBultos.service.ts`.
- SQL crudo usa los nombres actuales de tabla (`prod_lista`, `proveedores`, `proveedores_prod_lista`, `vtas_comprobantes`, `usuarios`). Al renombrar tabla o columna, revisar `pg_proc.prosrc` de triggers/funciones.

### 1.5 Errores y respuestas

```ts
// Actions — @/lib/types
type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

// Servicios — @/types
type ServiceResult<T = void> = { success: true; data: T } | { success: false; error: string };
```

No lanzar al cliente. Traducción `ServiceResult` → `ActionResult`: `@/lib/actionResult.ts`. Error boundaries: `src/app/global-error.tsx` + `error.tsx` por ruta que lea Prisma.

---

## 2. Patrones de código

### 2.1 Action con gate + Zod + servicio

```ts
"use server";

import { revalidatePath } from "next/cache";
import { requireEditorFinanzas } from "@/lib/actionGates";
import { firstZodErrorMessage, fromServiceResult } from "@/lib/actionResult";
import type { ActionResult } from "@/lib/types";
import { crearAlgoSchema } from "@/lib/validations/algo";
import { crearAlgo } from "@/services/algo.service";

export async function crearAlgoAction(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;

  const parsed = crearAlgoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }

  try {
    const out = fromServiceResult(await crearAlgo(parsed.data));
    if (!out.ok) return out;
    revalidatePath("/ruta-canonica");
    return out;
  } catch (e) {
    console.error("[crearAlgoAction]", e);
    return { ok: false, error: "No se pudo crear." };
  }
}
```

`FormData`: armar `raw` desde `formData.get(...)` y `safeParse`. El gate de módulo va **antes** del parse.

### 2.2 Lectura sensible (permiso + Zod + shape vacío)

Preferir **RSC → servicio** cuando el cliente no invoca la lectura. Px Listas carga el listado desde el RSC (`getPxListasPreciosPageDataFromDb`); las Actions del módulo son mutaciones/export. El shape vacío de permiso/Zod **no** ejecuta Prisma.

### 2.3 Zod típico

Esquemas en `src/lib/validations/<dominio>.ts`. Comunes en `@/lib/validations/common`.

### 2.4 Helpers de gate

| Helper | Dónde |
|--------|--------|
| `requireEditorFinanzas` / `requireFinanzasLectura` / `requireCargarGastoEventual` | `@/lib/actionGates.ts` |
| `requireFacturacionLectura` | idem |
| `requireEditorEstadisticas` / `requireEstadisticasLectura` | idem |
| `requireEditorAsistenteIa` / `requireAsistenteIaLectura` | idem |
| `requireGestionReglasDescuentos` | idem |
| `requireTiendaLectura` / `requireEditorTienda` | idem |
| `requireDescPromosLectura` / `requireEditorDescPromos` | idem |
| `requireEditorReposicionCorp` | idem |
| `requireEnvios` / `requireEnviosOFacturacion` / `requireClientesMutacion` | idem |
| `requireConsultaTecnicaLectura` / `requireEditorConsultaTecnica` | idem |
| `requireEditorWhatsappPrueba` | idem |
| `guardCompetenciaPreciosSyncEsEditor`, `guardListaPreciosImportarEsEditor`, `guardPedidosLectura`, `guardFacturacionLectura`, `guardStockAcceso`, `guardFacturacionOStockLectura`, `guardClientesMutacion`, `guardEnviosLectura`, `guardConsultaTecnicaLectura`, `guardPxListasAcceso` | `@/lib/apiRouteAuth.ts` |

GET de estado y POST del mismo job: **mismo guard**.

---

## 3. Dominios

### 3.1 Proveedores y usuarios

**`proveedores`** (`Proveedor`): `id` cuid. `id_proveedor_dux` único (varios `NULL` OK). FK de `fin_compras_comprobante.id_proveedor` (`onDelete: Restrict`).

| Campo | Regla |
|-------|--------|
| `proveedor_mercaderia` | Default alta `false`. Con NO, el resto del formulario de mercadería no es obligatorio. Con SI, plazo 1, tiempo de entrega, coeficiente tintométrico y WhatsApp son obligatorios. Filtros de COMPRAS y PROVEEDORES → solo `true`. El modal no pide `id_proveedor_dux`; en edición se conserva el valor guardado. |
| `es_fabrica` | Opt-in. Pedido A Fáb. + retención historial 60/14 días. Si es `true`, `pedido_urgente` queda `false` (CHECK `proveedores_es_fabrica_pedido_urgente_check`). |
| `pedido_urgente` | Default `false`; solo se edita si `proveedor_mercaderia` es SI y `es_fabrica` es NO. `true`: sale en Pedir Mercadería y admite REPOSICIÓN y URGENTE. |
| `tiempo_entrega_en_dias` | Integer nullable 0–999. |
| `coeficiente_tintometrico` | `> 0`, hasta 6 decimales. Edición masiva: `actualizarCoeficientesTintometricosAction` (`stock.acceso` + editor). |
| `plazo_pago_1_dias` … `plazo_pago_4_dias` | 1.º obligatorio solo si mercadería (alta: default 30). 2–4 opcionales, crecientes. `PLAZOS_PAGO_DIAS_PERMITIDOS` = 0, 30, 60, 90, 120, 150. `fecha_venc = fecha_comp + dias`. Vencido desde el día siguiente (`fecha_venc < hoy`). Cuotas iguales; pagos FIFO. |
| `iva` | Enum `IvaProveedor`: `SIEMPRE` \| `NUNCA` \| `PREGUNTA`. Zod: `@/lib/validations/iva.ts`. |
| `prefijo` | Opcional; 3 letras A-Z o `null`. |

CRUD: `src/actions/proveedores.ts` + `proveedor.service.ts`. Mutaciones: `PERMISOS.proveedores.acciones.nuevoProveedor`. Eliminar: `deleteProveedor` (respeta FK).

**`usuarios`** (Prisma `GlobalPersonal` `@@map("usuarios")`): PK `id_personal`. `id_dux` TEXT unique si informado. Alta nueva: `id_dux` opcional, no se copia el PK. `sucursal_por_defecto` + `modulos_permitidos` (ids de `MainAppAreaId`: `gestion-productos` \| `finanzas` \| `area-finanzas`) + `titular_financiero` + `super_usuario`. SUPER = todos los módulos de `MAIN_APP_AREAS`; resolver con `modulosEfectivosUsuario`. Sin SUPER: ≥1 módulo. **`contrasena`**: solo hash scrypt (`src/lib/contrasena.ts`, formato `scrypt$N$r$p$salt$hash`, `timingSafeEqual`); null = sin contraseña. El cliente Prisma la omite por defecto; leerla solo en servidor y mapear a `tieneContrasena`. Restablecer / alta / update / baja: `usuarios.acceso` + editor. Baja rechazada si el nombre figura como `tesoreria_cajas.titular`. FKs de otras tablas: `personal_id` → `usuarios.id_personal`. **`vista_tablero`**: `gerente` \| `vendedor` (default `gerente`). En `/ventas`, `vendedor` oculta Ventas globales.

**Sucursales** (`/administrador/usuarios/sucursales`): `direccion` TEXT nullable; `maps` URL http/https o null; teléfono = `whatsapp`; `horario` JSONB (`lunVie` / `sabado` / `domingo`: `cerrado` \| `corrido` \| `cortado`). Lectura `listarSucursalesCatalogo`. Mutación `actualizarSucursalCatalogoAction` / `eliminarSucursalCatalogoAction` (`usuarios.acceso` + editor; id `globalSucursalIdSchema`). No cambia `codigo`. Borrar con FK → «No se puede borrar: la sucursal está en uso.» Sin alta desde esta pantalla.

### 3.2 Lista de precios proveedor

Tabla `proveedores_prod_lista` (`ListaPrecioProveedor`). PK `cod_ext`. `px_compra_final_sin_iva` es **GENERATED**.

- Lectura: `getListaPreciosConOpcionesAction` — `listaPrecios` o `sugeridos` si `opciones.soloPxSugerido`. Mapear `px_vta_sugerido` → `pxVtaSugerido`.
- Edición masiva fila / SET: `actualizarListaPreciosMasivoAction`. `{ ids, data }` o `{ filtros, data }`. No acepta `dto_*` ni `cx_transporte`. Sí `pxListaProveedor` entero ≥ 0, `pxPromoFijo`, `descripcionProveedor` (solo con `ids` de un único `cod_ext`). El import CSV pisa `descripcion_proveedor`.
- Variación: `aplicarVariacionPxListaMasivaAction` (`edicionMasiva` + editor). `px_lista_proveedor * (1 + variacion/100)` con piso 0. Preview: `contarProductosVariacionPxListaAction`.
- Borrar ítem: `eliminarListaPrecioAction` `{ codExt }`.
- Import CSV: **solo** `POST /api/import-lista-precios` (`guardListaPreciosImportarEsEditor`). Status: mismo guard; sin permiso → 200 + idle. Al terminar, `upsertListaPrecios` guarda en `import_progress.result_resumen` los `prod_lista` cuyo `costo_compra_cod_ext` cambió de costo. `GET /api/import-lista-precios/resumen-pdf` arma el PDF (204 si no hay ninguno).
- **Importar Lista PDF:** parse `POST /api/parse-lista-precios-pdf` (solo lectura). Previsualizar `previsualizarImportListaPdfAction`: clave = descripción normalizada; **VINCULADO** = `precioRex.descripcion` coincide; **SUGERIDO** = sin `id_precio_rex` y la descripción coincide con la clave de presentación; **SIN_VINCULO** = resto. `listaSinPrecio` trae `claveSugerida` por similitud; la sugerencia no se aplica sola. Aplicar `aplicarImportListaPdfAction`: upsert REX + `id_precio_rex` + `px_lista_proveedor`. Vínculo a mano `guardarVinculoListaPdfAction`: escribe el FK **sin** cambiar el precio; `clave: null` limpia el FK. Gate: importar lista + editor.

**Descuentos dimensionales** (`proveedores_precios_reglas`): `dto_*` / `cx_transporte` los escribe solo el motor (`descuentosListaPrecioReglas.service.ts`). `valor` 0–100, hasta 2 decimales. Gana mayor especificidad. Anti-empate al guardar. Recalc: `npm run db:recalc-descuentos-lista-precio`. Actions: `requireGestionReglasDescuentos`. Rubros de reglas: `listarRubrosCatalogoReglasDesdeProdTienda`. Marcas de filtro: `listarNombresMarcaDistinctProdTienda`.

**Desc. específico** (`desc_especial`): por `cod_ext` UNIQUE. Suma al `dtoTotal`. `descEspecialReglas.service.ts`.

**Px Promo Fijo** (`px_promo_fijo`): nullable, misma moneda que la lista. Si hay valor, `px_compra_final_sin_iva` = `px_promo_fijo × (cotizacion_dolar si px_dolares, si no 1) × (1 + cx_transporte/100)`. Alta/baja: modal Descuentos Aplicados (`pxPromoFijo`). Update de cotización solo a filas `px_dolares = true`.

**USD:** singleton `cotizacion_usd` id `USD`. `cotizacionUsd.service.ts`. `COTIZACION_DOLAR` solo fallback si no hay fila.

**REX** (`prod_precios_rex`): UNIQUE `(id_proveedor, descripcion)`. Vínculo N:1 (`id_precio_rex`). Lo escribe Importar Lista PDF.

### 3.3 Catálogo propio, costo, compuestos

Tablas vigentes: `prod_lista` (`ProdPropio`), `prod_listas_precios_nombres`, `prod_lista_precios`, `prod_lista_precios_edicion`. Campos de relación Prisma siguen `prodTienda` / `prodTiendas`. Columna SQL de descripción: `descripcion` (campo Prisma `descripcionTienda`).

**Catálogos:** `prod_rubros`, `prod_sub_rubros`, `prod_marcas`, `prod_marcas_linea`, `prod_colores`, `prod_presentaciones`, `prod_un_medida`. `prod_lista` referencia por FK; no hay columnas de texto espejo `rubro` / `sub_rubro` / `marca`. `id_sub_rubro` + `id_rubro` = FK compuesta. `terminacion` = enum `TerminacionProdLista` (`BRILLANTE` / `SATINADO` / `MATE`) o null.

**`prod_familias`:** identidad por `id`. `familia_nombre` único, 1–120, MAYÚSCULAS. Ficha = solo `ficha_url`. La familia es rubro + sub-rubro + marca + línea (`clave`; vacíos = `-`). `asegurarFamiliaCombinacion` al guardar un ítem. Sin rubro o sin marca no hay familia. Gestionar Familias solo edita `ficha_url`. Consulta Técnica usa clave `FLIA {id}`; sin familia, `ITEM {cod_tienda}`.

Filtros por nombre: `whereCatalogoProdPropio` en `prodPropiosCatalogos.service.ts`. No usar `distinct` sobre texto de `prod_lista`.

Lista Productos: `/administrador/productos/lista-productos`. `/administrador/productos/cx-compra` redirige ahí. Lectura/edición: `requireTiendaLectura` / `requireEditorTienda`.

- `getTiendaPageData`: filtros `q`, rubro, marca, línea, color, presentación, `vinculado` (`sin` = FK null). Deshabilitados ocultos.
- Vínculos: `vinculos.ts`. `vincularProductos` (1–50 `cod_ext`) / `desvincularProducto` + editor. Rechaza producto propio, dos líneas del mismo proveedor o una ya vinculada. Tras el lote: `sincronizarCostoTiendaTrasVinculos`.
- **Costo SSOT:** `costo_compra_cod_ext` → `px_compra_final_sin_iva`. `costo_manual` solo si no hay vínculos. Resolución: `resolverCostoCompraTienda` / `mapCostoCompraPorCodTienda`. CX elegido → px del proveedor (0 si la línea está deshabilitada); si no hay CX → `costo_manual`; varios vínculos sin CX → 0. Sin promedio. Compuesto → Σ (cantidad × costo del componente). `CX_PROD_SELECCION_PROM` (`"prom"`) = sin CX elegido.
- `establecerCostoManualTiendaAction`: rechaza si hay vínculos.
- **Compuesto:** `es_producto_compuesto` + `prod_lista_compuestos` (`cantidad` `Decimal(14,4)` > 0, hasta 4 decimales; no usar `cantidadUnDecimal`). CHECK compuesto ≠ componente. Siempre PROD. PROPIO. Sin anidamiento. `insertarComponentesCompuesto`. Costo = `costoProductoCompuesto`. La venta escribe ledger del `cod_tienda` de la línea; no descuenta componentes.
- **BULTO:** `prod_lista.bulto`. Reposición `POR_BULTO`: `cantConf × bulto`; sin bulto válido → 0.
- Producto propio: `es_producto_propio`; no marcar si hay vínculos.
- Excel de catálogo: solo **Exportar Excel** de Px Listas (`GET /api/px-listas/exportar`) y el script `scripts/export-db-to-excel.ts`. No reintroducir Act. Cx., Act. Px. ni Exp. Lista.
- **Alta en lote** `crearProductosTiendaLoteAction`: 1–100 ítems, `$transaction` 60 s. `cod_tienda` = `MAX(cod_tienda::bigint) + 1` con `pg_advisory_xact_lock(72431001)`. `id_rubro` e `id_marca` obligatorios. Propio ⇒ `codExtVinculo` null; no propio ⇒ vínculo obligatorio. Compuesto ⇒ propio + ≥ 1 componente ya existente.
- **Editar** no toca vínculos, CX ni producto propio.
- **Borrar:** si hay historia (stock, transferencias, pedidos, comprobantes, componente de kit) → `habilitado = false` y `deshabilitadoPor`. Sin historia: borra reglas de reposición y la fila. Consultas «para operar» agregan `habilitado: true`. Informes no filtran.
- Marcas: renombrar actualiza `proveedores_prod_lista.marca` (las reglas matchean por nombre). Baja bloqueada con productos o reglas. Líneas: únicas por marca; `prod_lista.id_marca_linea` opcional.
- Rubros / sub-rubros: renombrar rubro actualiza `proveedores_prod_lista.rubro`. Baja de rubro bloqueada con productos o reglas.
- Edición masiva Lista Productos: mismo filtro que la grilla; solo campos enviados; línea de la marca resultante; sub-rubro del rubro resultante.

### 3.4 Stock, transferencias, notificaciones, libros de costo

- Cada sucursal es depósito. No reintroducir `stock_depositos`, `prod_tienda_stock`, `sucursales.id_deposito`.
- **`stock_comprobantes`:** `venta` \| `nota_credito` \| `compra` \| `ajuste_stock` \| `transferencia_entre_depositos` \| `nota_credito_compra`. NC de compra = egreso. Transferencia: `sucursal` origen, `sucursal_destino` destino. `comprobante_vta_id` UNIQUE. `pedido_historia_id` / `proveedor_id` en recepción.
- **`stock_movimientos`:** ledger. `cantidad` siempre positiva; el signo lo da `tipo_movimiento`. CHECK tipo↔categoría. `usuario_id` = quien registró. Servicio `stockMovimientos.service.ts`. Listado: `GET /api/stock/movimientos?sucursalCodigo=` (`guardStockAcceso`). Venta autorizada desde `2026-10-04T00:00:00Z`: `aplicarStockDesdeComprobanteVta` (idempotente por `stock_aplicado`). Presupuesto no escribe ledger.
- **`bal_cx_mercaderia`:** 1–2 filas por línea de venta/NC. Escritura solo desde `registrarCxMercaderiaDeStockEnTx`. Costo: primero lotes DESC. POR STOCK; el resto `resolverCostoCompraTiendaConOrigen`; si `sin_costo` y rubro FUERA DE LISTA o TINTOMÉTRICO, 50 % de `vtas_comprobantes_items.px` (`px_lista`, `CX_MERCADERIA_PORC_PX_LISTA`). NC: primero lotes de la venta asociada; el resto promedio de EGRESOS sin lote (`venta_original`). Lectura: `listarCxMercVendData`.
- **`bal_cx_financiero`:** 1 fila por movimiento de cobro/devolución NC con `costo_financiero` > 0. Escritura: `sincronizarCxFinancieroDeMovimientos`. Un sitio nuevo que cree o reasigne cobros con comprobante **debe** llamarla. Lectura: `listarCxFinCobrosData`.
- **Control Stock:** saldo de la sucursal del usuario. Confirmar Ajuste = `POST /api/stock/ajustes`. `prod_lista.ultima_exportacion_excel` no se lee ni escribe.
- **Trans. Depósitos:** historial `GET /api/stock/transferencias`. Catálogo del modal: `GET /api/stock/transf-depositos`. Saldos fuera de página: `GET /api/stock/transf-depositos/saldos` (máx. 200 códigos). Crear: `POST /api/stock/transferencias`. Cada ítem registra ledger cuando ambos coinciden en esa cantidad. No hay rechazo. Rectificar cierra la versión y abre `N° 0001-2`. El emisor de la versión abierta puede eliminarla; el receptor pone 0 si no recibió. Una sola abierta por par origen → destino: el emisor suma ítems (`sumarATransferenciaAbierta`); si la abierta la emitió la otra punta → error. El par inverso es otro par.
- **`notificaciones`:** lectura compartida por sucursal. `resuelta_at` cierra la tarea; `leida_at` solo saca el cartel de una importante. Urgente flota y vuelve cada 1 minuto hasta resolverse. Importante flota una vez. Lectura no flota (hoy no hay ninguna). `transf_rechazada` se muestra como ACEPTÓ TRANS. Reservar stock crea `stock_reservar` y **no** `TRANSF_PENDIENTE`. Confirmar stock: `GET|POST /api/notificaciones/[id]/confirmar-stock`. Nuevos módulos: valor al enum + FK opcional, no tablas por módulo.

Prioridad y catálogo de tareas: EMITIÓ / CORRIGIÓ / ACEPTÓ TRANS. = Importante; PIDE CONFIRMAR / CONFIRMA / CORRIGE STOCK = Urgente; PIDE RESERVAR = Importante.

### 3.5 Px Listas y Px Competencia

**Px Listas:** valor persistido = **PORC. UTILIDAD**. PX de grilla y Ventas = `pxVentaVigente` (costo × (1 + porc/100) × 1.21). Si no hay porcentaje, se usa la foto de `precio`. Staging `prod_lista_precios_edicion`. Escritura solo en lote: `guardarPxListasCambiosAction` (máx. 2000). **Guardar Cambios** publica `prod_lista_precios_edicion` → `prod_lista_precios` en todos los ítems con diferencia. Si costo es 0 no hay porcentaje: se guarda el importe. Competidor REF. de GENERAL se persiste al Guardar Cambios. CATEGORÍA M.C filtra el PORC. UTILIDAD de **1 - GENERAL**. Listado: no consulta productos hasta `hayFiltroActivoPxListas` (desplegable o `q` ≥ 3). Exportar Excel: habilitados, sin filtro. Actions `pxListasPrecios.ts` (`cxPxTienda.acceso`).

**Px Competencia:** `getPxCompetenciaPageData`. Precio: sugerido del proveedor del competidor si existe, si no scraping. URL de vínculo: si no empieza con `http`, anteponer `https://`. Sync masivo: `POST /api/sync-competencia-precios`. `prod_competencia.prefijo`: 3 letras A-Z o null, único.

### 3.6 Comp. Categorías

**Comp. Para Vta.** compara familias. **Comp. Para Compra** usa `prod_comp_compra_item` (`combinacion_id` + `cod_ext` + `presentacion_id`). Índice único `NULLS NOT DISTINCT` sobre atributos. Calidad: catálogo fijo `prod_calidad`. PORC. UTILIDAD y M.C. PONDERADO no se persisten: promedio por presentación pesado por volumen, lista **1 - GENERAL**. Prioridad del comprobante: puesto por M.C. PONDERADO; `prod_familias.orden_prioridad` es prioridad estratégica. Actions `analisisCatFamilias.ts`.

### 3.7 Pedidos

Permiso `PERMISOS.pedidos.acceso`. Ítems vivos: `prod_ped_merc` (`ProdPedMerc2`, UUID).

- Pedir Mercadería unifica Urgente + Reposición + Generar Pedido. Sucursal de lectura = `sucursalPorDefecto`. Filtro `pedido`: `todos` \| `tintometrico` \| `urgente` \| `reposicion` \| `reposicion_conf`. `cantPedirReposicionMerc2` exige `stock <= punto` y respeta `reposicion_omitir_pedido`. Todo caller de esa función debe seleccionar y pasar `reposicionOmitirPedido`.
- **REPOSICION CORP.** (`prod_ped_reposicion_corp`): se resuelve al leer (`resolverReglaReposicionEfectiva`). Punto efectivo = max(corp, suc). Upsert corp crea filas en sucursales `pedido = true` que no tengan fila.
- Reposición: formas `UNIDADES_MAX` \| `POR_BULTO` \| `UNIDADES_FIJAS`. Vendedor: solo UNIDADES_MAX + POR_BULTO. Pedido A Fáb.: POR_BULTO + UNIDADES_FIJAS. No reintroducir `CANT_MAX` / `CANT_FIJA_POR_BULTO`.
- **CANT. A PEDIR** (`cantPedirReposicionMerc2`): si `omitida` o no stockeable (`prod_lista.habilitado`) → 0. Si `stock > punto` → 0. `UNIDADES_MAX` → `cantConf − stock`. `UNIDADES_FIJAS` → `cantConf`. `POR_BULTO` → `cantConf × bulto` (`cantConfReposicionAUnidades`; sin bulto válido → 0). La regla efectiva de sucursal + corp la arma `cantPedirReposicionEfectiva`.
- **Generar pedido** (`generarPdfEnviarPedidoAction`, `pedidos.acceso`; sucursal `guaymallen` \| `maipu` habilitada): no persiste snapshot hasta pasar los cortes. Si `tipos` incluye REPOSICION y hay filas REPOSICIÓN vinculadas al proveedor elegido, con CANT. A PEDIR efectiva `> 0`, cuyo proveedor de menor costo comparable (`elegirListaPrecioProveedorReposicion`; saldo IVA de `sumarIvaSaldoParaReposicion`) no es el elegido → `REPOSICION_PROVEEDOR_PRIORITARIO_REQUIERE_CONFIRMACION:{n}` **antes** del sobrestock. Confirmar: `confirmarReposicionProveedorPrioritario` + `itemsReposicionProveedorPrioritario`. Modal: `getReposicionProveedorPrioritarioParaModalAction`.
- **Sobrestock (otra sucursal):** no hay columna persistida. Servicio `getSobreStockOtraSucursalParaPedidoEnviar` (`sobreStock.service.ts`) sobre las mismas filas de `getItemsYProveedorParaEnviar`. Solo líneas con `cod_tienda` que existan en `prod_lista` y sean stockeables. Stock = ledger de la **otra** sucursal (`buildMapStockPorDeposito`). Tope = filas REPOSICIÓN de la otra sucursal con `reposicion_cod_tienda`; el proveedor de esa fila lo resuelve `elegirListaPrecioProveedorReposicion`. Prioridad del tope: mismo proveedor del pedido → fila con `reposicion_cant_conf > 0` → primera fila. Si la otra sucursal no tiene fila y la línea del pedido es REPOSICIÓN con `reposicion_cant_conf > 0`, se usa ese tope. Se evalúa solo si hay fila REPOSICIÓN en la otra sucursal **o** tope de la línea del pedido `> 0`. Reglas: tope `> 0` → sobrestock si `stock > tope` (exceso = `stock − tope`); sin tope `> 0` → sobrestock si `stock > 0` (exceso = stock; `topeReposicion` = `null`). Ítems: `origenDeteccion` = `OTRA_SUCURSAL`. El campo `codExt` de la respuesta lleva el `cod_tienda` de la línea. Si hay ítems y no vino `confirmarSobreStock` → `SOBRESTOCK_REQUIERE_CONFIRMACION:{n}` **antes** del snapshot. Modal: `getSobreStockReposicionParaModalAction`. Confirmar: `confirmarSobreStock: true`. `ajustesSobreStock` (`idItemPedidoEnvio` + `cantPedir` entero ≥ 0) escribe la cantidad en `prod_ped_merc` (`urgente_cant_pedir` / `tintometrio_cant_pedir` / `reposicion_cant_pedir` según el tipo) **antes** de rearmar las filas.
- **Historial:** `ABIERTO` \| `RECEPCIONADO` (UI: EMITIDO / RECEPCIONADO). Snapshot: una fila por `cod_ext`. UNIQUE `(pedido_historia_id, cod_ext)`. Retención: fábrica 60 días / resto 14; no se purgan pedidos con `fin_compras_comprobante`.
- **Recepción:** `guardarRecepcionPedidoHistoriaAction` + `marcarPedidoHistoriaRegistradoAction`. Exigen `personalId`. Recepción directa: cabecera ABIERTA sin ítems si mercadería y hay `id_proveedor_dux` / `id_dux`. Stock: `sincronizarStockRecepcionPedido` (faltante = COMPRA ingreso; sobrante = AJUSTE egreso). Comprobante de compra: FACTURA o COMPROBANTE_COMPRA; número manual `0000-00000000`. NC: fiscal = número del usuario; no fiscal = correlativo `prod_ped_ult_comp`. `cant_recibida` y total admiten negativo.
- **Pedido A Fáb.:** PROM. VTA. = ritmo por día hábil (`ritmosDiariosHabilesProyeccion`). Domingo y feriado cerrado = 0; sábado y feriado a medio día = 0,5.

### 3.8 Finanzas

Lectura: `finanzas.acceso`. Mutaciones de catálogo/tesorería/IVA: + editor.

**Comprobantes de compra** (`fin_compras_comprobante`): los escribe Confirmar Recepción y la NC de compra. Plan de pago y FIFO en `comprobanteCuotasPlazoPago.ts` / `vencimientosPorFecha.service.ts`. Pago CC proveedores: siempre de un proveedor; origen = caja (`tipo_valor` ≠ CHEQUE y disponible > 0 o `emite_cheque`); alternativa eCheq. NC por bonificación: un comprobante, sin stock ni tesorería; hereda `fiscal`. Flujo De Fondo: INGRESOS = `monto_acreditado` de INGRESO con `fecha_acreditacion` ese día.

**`ptos_vtas`:** PK cuid. `pto_venta` CHAR(5). `condicion_iva` = `iva_condicion_cod_arca.codigo`. `titular` = `tesoreria_titulares.nombre`. N:M `pto_vta_sucursales` (mín. 1). Editar borra solo sucursales quitadas. No borrar si hay comprobantes de venta. Textos de consulta: `PTO_VTA_REGLAS`. Emisión fiscal: `ptoVtaFacturaDeSucursalPersonal` según `sucursal_ptos_vtas_factura` (grupo `A` \| `BC`; RI → `A`). Sin configuración, pto. inactivo o grupo `A` con emisor no RI → no se emite.

**Factura fiscal obligatoria:** restante = monto − Σ factura fiscal + Σ NC fiscal desde `fac_obligatoria_desde`. Si el tipo es no fiscal y el pto. del titular tiene restante > 0, se emite fiscal sin aviso. Respaldo: si el fiscal forzado falla sin `intentoPersistido`, o con rechazo definitivo de ARCA (se borra el intento), se emite el no fiscal. Si ARCA no respondió, se devuelve el error.

**Tesorería:** saldo SSOT = Σ `tesoreria_movimientos.monto_acreditado` con signo, `fecha_acreditacion` ≤ hoy. `tesoreria_cajas.monto` es caché. CHEQUE no lleva sucursal. Unique de cajas solo en SQL (índices parciales). Transferencia: dos filas, mismo `transferencia_grupo_id`. Cobro: `monto` bruto entero; `monto_acreditado` = neto tras Cx Fin; snapshot `costo_financiero`. Si `fecha_acreditacion_variable` o el vínculo `es_cheque`, usa `fechaAcreditacionIso`. Alias del vínculo: el cobro busca forma × entidad × sucursal × alias.

**Cheques en cartera:** tabla `tesoreria_cheques`. `cobros_vinc_cajas.es_cheque` es por sucursal. Caja destino debe tener `recibe_cheque`. Estados `EN_CARTERA` \| `DEPOSITADO` \| `ENTREGADO_PROVEEDOR`. No se borran a mano movimientos con `cheque_id`.

**eCheq emitidos:** `tesoreria_cheques_emitidos`. EGRESO con `fecha_acreditacion` = fecha de pago. Anular solo EMITIDO con pago > hoy. `eliminarMovimientoTesoreria` rechaza movimientos con `cheque_emitido_id`.

**Descuentos promo** (`cobro_desc_promo`): `modo_alcance` INCLUYE/EXCLUYE; `alcance` MARCA/RUBRO/MARCA_RUBRO/ITEMS. POR STOCK exige INCLUYE + ITEMS. Prioridad 1 = máxima. `duracion` BASE/FECHA/STOCK. `tipo_desc` DESCUENTO / CUOTAS_SIN_INTERES / DEVOLUCION. No hay estado VIGENTE: el que existe aplica; POR FECHA fuera de rango también; si deja de servir, se borra. STOCK solo si algún ítem tiene saldo > 0. La venta puede superar el saldo. Consumo en `registrarCxMercaderiaDeStockEnTx`.

**Gastos:** `bal_gasto_tipo` → `bal_gasto_rubro` → `bal_gasto_cat` → `bal_gasto` → `bal_gasto_mensual`. Montos INTEGER en pesos.

**Balance mensual:** solo lectura. Ventas = suma de comprobantes (`ventasMensuales.service.ts`, piso `VENTAS_MENSUALES_DESDE_ISO` = `2026-10-26`). CORPORATIVO no es columna. Costos variables = gastos VARIABLE + libros (`balanceMensualLibros.service.ts`): Cx Merc, Cx Fin, IVA (débito de ventas, reparto según ventas), IIBB (igual). Gastos reemplazados por libro no suman. UI: FRONTEND.

**IVA `bal_iva`:** una fila por movimiento. Orígenes VENTA / COMPRA_MERCADERIA / GASTO / CX_FINANCIERO / AJUSTE / PAGO_ARCA. Sync en `balIvaSync.service.ts`, misma transacción que el origen. VENTA solo fiscal + pto. RI + autorizado con CAE. Saldo de comparación de pedidos = `calcularSaldoAcumuladoBalIva()`. Saldo > 0 → Pedir Mercadería compara costos sin IVA; ≤ 0 → con IVA.

**IIBB `bal_iibb`:** solo débito. VENTA = (total × cotización / 1,21) × 4 % (`IIBB_DIVISOR_IVA` / `IIBB_ALICUOTA`). AJUSTE y PAGO_ARCA (`PAGO_IIBB`).

**Formas de pago:** `cobros_forma_pago.acepta_cuotas` existe. Guardar con `alias` o `acepta_cuotas` exige ≥ 1 entidad. Cuotas y métodos: `cobros_cuota_vinculos` + `cobros_cuota_vinculo_metodos`. `cobros_metodos` es catálogo global (incluye OTRO). Matriz `cobros_cx_fin`. `cobros_vinc_cajas`: unique parcial con alias; `genera_iva_credito` define S/ IVA vs C/ IVA al cobrar.

**Seguimiento Fiscal:** una fila por titular. COBRO = bruto de cobros del mes cuyo vínculo tiene `seguimiento_fiscal`. Varios alias del mismo trío se distinguen por la caja destino del movimiento. VTAS. FISCALES por `ptos_vtas.titular`. Alias PRIORITARIO: titular con mayor `vtas − cobro` si > 0.

**M.C.:** categorías `fin_ana_mc_cat` sobre PORC. UTILIDAD de 1 - GENERAL. `margen_contribucion_desc` por `cx_fin_id`. Marcación `fin_ana_mc_marcacion`. Guardar descuento de M.C.: `requireFinanzasLectura` (no solo editor).

### 3.9 Estadísticas

Vtas por Prod. `/administrador/estadisticas/ventas`; Vtas, Ptos y Cobros `/administrador/estadisticas/vtas-ptos-cobros`; Vtas & Proyecciones `/administrador/estadisticas/proyecciones`. Permiso `estadisticasProductos.acceso`. Catálogos de colores / presentaciones / unidades siguen; mutación + editor. Datos válidos de proyección desde noviembre 2026 (`MES_DATOS_VALIDOS_PROYECCION`). Ritmo por día hábil. Feriados: `est_proy_feriados`. `listarVentasEstVtas` suma cantidades de comprobantes autorizados. Cat. monto: `est_vtas_cat_montos`, rangos `[desde, hasta)` continuos.

### 3.10 Marketing

Área eliminada. No hay pantallas `/marketing`, Actions `mkt*`, permiso `marketing.acceso` ni tablas `mkt_*`. Quien solo tenía el id `marketing` en `usuarios.modulos_permitidos` pasa a `gestion-productos`. URLs `/marketing` y `/marketing/:path*` redirigen a `/ventas`. Ver **§5**.

### 3.11 Asistente IA

`asistenteIa.acceso`. CRUD prompts/catálogos: `requireEditorAsistenteIa`. Tablas `prod_ia_diseno_promp`, `prod_ia_diseno_promp_var`, `prod_ia_diseno_catalogo`. Runtime de imagen/cuentagotas es cliente. Capas/CSV: `docs/AGENTEIA_GUIDELINES.md`.

### 3.12 Route Handlers internos

Rutas nuevas: `@/lib/apiRouteJson` + cliente `@/lib/apiFetchJson`. Guards en `apiRouteAuth`.

Internas: import lista, parse PDF, sync competencia, detalle historial, stock (movimientos, ajustes, comprobantes, transferencias, catálogo), notificaciones, detalle comprobante venta, PDF envío, export Px Listas, adjuntos e imagen de Consulta Técnica.

ARCA health / constancia, webhook WhatsApp y webhook Mercado Pago: el Route Handler y el guard viven en la app; el contrato HTTP de la API externa va al documento de back API.

### 3.13 Tipos de pintura y tintométrico

`prod_rendimientos` sin modelo Prisma. CRUD raw SQL en `tiposPinturaRendimientos.ts`. Lectura `tienda.tintoLts`; mutaciones + editor.

`prod_marcas.cod_tintometrico` + `formato_cod_tintometrico` (máscara `@/lib/tintometricoFormatoCod`). La marca del COD. COLOR es independiente de la marca del producto. Persistencia por línea: `vtas_comprobantes_items.cod_color`, `prod_ped_merc.tintometrico_cod_color`, `prod_ped_historial_merc.cod_color`. Helpers `@/lib/codColorTintometrico`.

### 3.14 Envios

`/ventas/envios/programados` y `/ventas/envios/conductor`. Permiso `envios.acceso` (simple y editor). Conductor: pendientes `entregado = false` y `fecha_envio` ≤ mañana AR. Link público `/conductor/{token}`: `ENVIOS_CONDUCTOR_TOKEN` o HMAC de `SESSION_SECRET`. Al abrir Programados: `purgarEnviosFinalAntiguosProgramados` (`fecha_envio <= hoyAR-7d`).

`clientes`: CUIT único; mismo nombre solo si el CEL diferencia; `es_pintor`; `pintor_asociado` solo si no es pintor. `clientes_proyectos`: al menos un dato. `envios`: sucursal con `pedido = true`; hasta dos clientes (final no pintor, pintor sí); dirección del cliente o del pintor.

CC pública `/cc/{token}`: `clientes.token_cuenta_corriente`. Actions `cuentaCorrientePublica.ts` (el token es la credencial).

### 3.15 Facturación

Área Ventas. Permiso `facturacion.acceso`. Gate `requireFacturacionLectura`.

Tablero `/ventas`: `obtenerTableroVentas`. Vista `gerente` \| `vendedor`. Misma canasta de ventas que el balance.

Cobros de factura = `tesoreria_movimientos`. Importes de línea: `floor` al peso (`totalLineaConDescuento`). Cobros / pagos: `montoPesoEnteroCentsSchema`. NC de bonificación de proveedor conserva centavos.

Persistencia: `vtas_comprobantes` + ítems + `vtas_comprobantes_historial_arca`. Receptor = snapshot + `cliente_id` / `proyecto_id` / `personal_id` opcionales. Stock: venta y NC autorizadas. `imp_cobrado` = suma de cobros. No se elige NOTA DE CRÉDITO como forma de pago al emitir.

`tipo_comprobante`: `presupuesto` (sin stock, sin ARCA) \| `factura_no_fiscal` (letra X, salida) \| `factura_fiscal` (A/B/C, salida) \| `nota_credito_no_fiscal` \| `nota_credito_fiscal` (ingreso).

Sucursal autorizada: crear usa `sucursal_por_defecto` de la sesión. El resto exige sucursal vinculada al pto. del comprobante.

Emisión fiscal: reglas de receptor, tope CF (`topeCfSinDocDesdeEnv`: legal 10.000.000; `ARCA_CF_MAX_SIN_DOC` puede bajarlo, no subirlo), Factura A exige domicilio. Contrato SOAP/WSAA/WSFE/constancia: documento de back API. Flujo de servicio: validar emisor → receptor → persistir borrador → último autorizado + 1 → solicitar CAE → guardar. Idempotencia: si ya hay CAE no reenviar.

PDF de negocio: datos de `obtenerFacturaComprobantePdfDatos`; formas de pago en `formas_pago_pdf`; `desc_formas_pago`; `mostrar_formas_pago`; `formato_presupuesto` `clasico` \| `opciones` (máx. 5 ítems, `PRESUPUESTO_OPCIONES_MAX_ITEMS`). Px sugerido de Crear usa `COD_TIENDA_LINEA_PX_SUGERIDO` (`1503`). Layout visual: FRONTEND.

Descuento Crear: fuentes `porcentaje` \| `total_fac` \| `promo_forma_pago`. Alcance ITEMS no se lista en el modal de forma de pago.

### 3.16 WhatsApp prueba

`/administrador/whatsapp/prueba`. Solo editor. Tabla `whatsapp_prueba_mensajes`. El remitente es el phone number ID de entorno, no `sucursales.whatsapp`. Capas: `src/lib/whatsapp/` → `whatsappPrueba.service.ts` → Actions. Sugerencia: `sugerirRespuestaWhatsappIa`; no envía el WhatsApp. Lee `whatsapp_ia_contexto` activo. Borradores en `whatsapp_ia_sugerencias`. No inventar precios, stock ni datos técnicos; si falta, `[COMPLETAR]`. Webhook `GET`/`POST /api/whatsapp/webhook` sin sesión. Contrato Graph / firma / ENV: `docs/BACKEND_API_GUIDELINES.md` **§3**. Cliente del modelo: `docs/BACKEND_API_GUIDELINES.md` **§4**.

### 3.17 Consulta Técnica

`/ventas/ventas/consulta-tecnica`. Simple y editor. Hilos `consulta_tecnica_conversaciones` (`TECNICA` \| `FICHA_ITEM` \| `RECOMENDAR` \| `MANUAL`). El servicio abre hilos `TECNICA` y `FICHA_ITEM`. Mensajes hasta 2000. Foto jpeg/png/webp hasta 4 MB; listado no lee bytes. Purga hilos de más de 7 días al abrir. Fichas compartidas `consulta_tecnica_fichas` clave `FLIA {id}` o `ITEM {cod_tienda}`; reuso 30 días. Recomendaciones marca+rubro: `consulta_tecnica_recomendaciones`; alta/baja editor. `RECOMENDAR` y `MANUAL` están en el CHECK; el servicio no abre hilos de esos tipos. Cliente del modelo y búsqueda web: `docs/BACKEND_API_GUIDELINES.md` **§4**.

### 3.18 Mercado Pago Point

Una cuenta. El `terminal_id` no se persiste. Entidad `MERCADOPAGO` en `cobros_entidades` es catálogo de costo financiero, no el token. Cliente `src/lib/mercadopago/`; servicio `mercadoPagoPoint.service.ts`. No hay Action ni pantalla. El webhook `POST /api/mercadopago/webhook` no escribe tesorería. Contrato HTTP, firma y ENV: documento de back API.

---

## 4. Checklist de autocorrección

- [ ] ¿Auth primero + permiso correcto de `PERMISOS`?
- [ ] ¿Mutación crítica con `esEditor()`, o está en **§1.2.3**?
- [ ] ¿Payload `unknown` + `safeParse`? ¿IDs con el schema del modelo?
- [ ] ¿Lógica en `src/services/`? ¿Sin Action→Action?
- [ ] ¿`ActionResult` / shape vacío, sin stack/SQL?
- [ ] ¿Una sola entrada (Action **o** API)?
- [ ] ¿`revalidatePath` de la ruta canónica?
- [ ] ¿Fechas con `@/lib/fechaArgentina`?
- [ ] ¿Este § de dominio actualizado si cambió el contrato?
- [ ] `npx eslint src --max-warnings 0`
- [ ] Si tocaste Actions: grep del nombre exportado fuera de `src/actions/`

---

## 5. Anti-patrones — no reintroducir

| Prohibido | Vigente |
|-----------|---------|
| `src/actions/productos.ts`, `editarProducto` / `aplicarCampoMasivo` | `listaPrecios.ts` · `actualizarListaPreciosMasivoAction` |
| Import lista por Action | `POST /api/import-lista-precios` |
| Sync DUX / GET `/items` / `duxApi.ts` | Catálogo y costos en la app |
| Consultas a Google Sheets | Sin integración Sheets |
| `prod_tienda_stock` / `stock_depositos` / `sucursales.id_deposito` | Sucursal = depósito; ledger `stock_movimientos` |
| `prod_tienda_bultos` | `prod_lista.bulto` |
| `CANT_MAX` / `CANT_FIJA_*` en `reposicion_forma_pedido` | `UNIDADES_MAX` / `POR_BULTO` / `UNIDADES_FIJAS` |
| Pool `pg` suelto | Prisma |
| Re-exportar constantes desde `"use server"` | `src/lib/` / `src/services/` |
| WhatsApp no oficial (Baileys, QR, whatsapp-web.js) | Cloud API en `src/lib/whatsapp/` |
| `fin_vtas_cobros` / sync cobros DUX | Cobros en `tesoreria_movimientos` |
| `comprobantes_vtas*` | `vtas_comprobantes*` |
| `clientes.tipo` | `clientes.es_pintor` |
| `est_por_prod` / Carga de Datos de Estadísticas | VENTAS desde comprobantes |
| Act. Cx. / Act. Px. / Exp. Lista | Sin esas exportaciones |
| `activarModoEditor` / `ADMINISTRADOR_PASSWORD` | Ingreso por usuario; rol desde módulos |
| `entidad_obligatoria` en formas de pago | N:M opcional; `acepta_cuotas` en la forma |
| `presupuesto_formas_pago_texto` | Snapshot `formas_pago_pdf` |
| Área Marketing, id `marketing`, rutas `/marketing`, Actions/servicios `mkt*`, tablas `mkt_*` | Área eliminada; `/marketing` redirige a `/ventas` |

**Deuda aceptada (no copiar en código nuevo):** Prisma / SQL inline en `tienda.ts`, `stock.ts`, `reposicion.ts`, `vinculos.ts`, `tiposPinturaRendimientos.ts`. Firmas tipadas (no `unknown`) en listados legacy: al tocarlas, pasar a `unknown` + Zod.

---

## 6. Herramientas

```bash
npm run db:audit-schema
npm run db:audit-schema-columns
npm run db:purge-reposicion-por-bulto
npx eslint src --max-warnings 0
```
