/**
 * Pedido A Fáb. — productos de lista del proveedor fábrica + métricas por sucursal.
 */

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PAGE_SIZE, skipForPagina, totalPaginasFromTotal } from "@/lib/pagination";
import { bultoProdTiendaValido } from "@/services/tiendaBultos.service";
import { buildMapCantAPedirAFabricaPorProveedor } from "@/services/pedidosEnvio.service";
import { getIdDepositoPorSucursalCodigo } from "@/services/prodTiendaStock.service";
import { whereCatalogoProdPropio } from "@/services/prodPropiosCatalogos.service";
import {
  buildMapSaldoStockItemsSucursales,
  claveSaldoStock,
} from "@/services/stockMovimientos.service";
import type { ReposicionFormaPedidoFabrica } from "@/lib/validations/reposicion";
import { dateToIsoYmdArgentina } from "@/lib/fechaArgentina";
import {
  ritmosDiariosHabilesProyeccion,
  type HoyProyeccion,
} from "@/lib/estProyecciones";
import { listarVentasEstVtas } from "@/services/estVtas.service";
import { listarEstProyFeriados } from "@/services/estProyFeriado.service";

export type SucursalPedidoAFabrica = {
  id: string;
  codigo: string;
  nombre: string;
  /** ID DUX de depósito (recepción). Cada sucursal es depósito. */
  idDeposito: number | null;
};

export type DatosSucursalProductoPedidoAFabrica = {
  /** Saldo `stock_movimientos`; `null` sin vínculo. */
  stockActual: number | null;
  /**
   * Promedio diario de venta: ritmo por día hábil del ítem.
   * `null` sin vínculo a tienda.
   */
  promVta: number | null;
};

export type ProductoPedidoAFabricaItem = {
  codExt: string;
  /**
   * Vinculado (`proveedores_prod_lista.cod_tienda` → `prod_lista`): `descripcion`.
   * Sin vínculo: `descripcion_proveedor`.
   */
  descripcion: string;
  /** `proveedores_prod_lista.cod_tienda` si hay fila en `prod_lista`; si no, `null`. */
  codTienda: string | null;
  /**
   * Vinculado: unidades de `prod_lista.bulto` (`null` = sin configurar).
   * Sin vínculo: siempre `null` (celda vacía).
   */
  bulto: number | null;
  /** Clave = `sucursal.id`. */
  porSucursal: Record<string, DatosSucursalProductoPedidoAFabrica>;
};

export type FiltrosProductosPedidoAFabrica = {
  marca?: string;
  rubro?: string;
  subRubro?: string;
  q?: string;
  pagina?: number;
  /** `si` = hay `prod_lista`; `no` = sin vínculo; omitido = todos. */
  prodVinculado?: "si" | "no";
  /** `si` = CANT. PED. persistida > 0; `no` = sin cantidad o 0; omitido = todos. */
  pedido?: "si" | "no";
};

export type ProductosPedidoAFabricaResult = {
  sucursales: SucursalPedidoAFabrica[];
  productos: ProductoPedidoAFabricaItem[];
  total: number;
  totalPaginas: number;
  /** Opciones dinámicas (prod_lista vía vínculo del proveedor). */
  marcas: string[];
  rubros: string[];
  subRubros: string[];
  /** Cantidades `A FÁBRICA` persistidas en `prod_ped_merc` (`cod_ext` → cant). */
  cantAPedirByCodExt: Record<string, number>;
  /** Forma pedir de filas A FÁBRICA (`POR_BULTO` | `UNIDADES_FIJAS`). */
  formaPedirByCodExt: Record<string, ReposicionFormaPedidoFabrica>;
};

const VACIO: ProductosPedidoAFabricaResult = {
  sucursales: [],
  productos: [],
  total: 0,
  totalPaginas: 0,
  marcas: [],
  rubros: [],
  subRubros: [],
  cantAPedirByCodExt: {},
  formaPedirByCodExt: {},
};

type CampoFiltroTienda = "marca" | "rubro" | "subRubro";

/** Todas las sucursales (PROM. VTA. / STOCK). Cada sucursal es depósito. */
export async function listarSucursalesParaPedidoAFabrica(): Promise<
  SucursalPedidoAFabrica[]
> {
  const rows = await prisma.sucursal.findMany({
    select: {
      id: true,
      codigo: true,
      nombre: true,
    },
    orderBy: { nombre: "asc" },
  });
  return rows.map((r) => ({
    id: r.id,
    codigo: r.codigo,
    nombre: r.nombre,
    idDeposito: getIdDepositoPorSucursalCodigo(r.codigo),
  }));
}

function emptyPorSucursal(
  sucursales: SucursalPedidoAFabrica[]
): Record<string, DatosSucursalProductoPedidoAFabrica> {
  const out: Record<string, DatosSucursalProductoPedidoAFabrica> = {};
  for (const s of sucursales) {
    out[s.id] = { stockActual: null, promVta: null };
  }
  return out;
}

function hoyProyeccionArgentina(ahora: Date = new Date()): HoyProyeccion {
  const iso = dateToIsoYmdArgentina(ahora);
  const [anio, mes, dia] = iso.split("-").map(Number);
  return { anio: anio ?? 0, mes: mes ?? 0, dia: dia ?? 1 };
}

/**
 * PROM. VTA. diario por `codTienda` + sucursal.
 * Ritmo por día hábil: mes en curso hasta hoy / días hábiles transcurridos.
 * Si el ítem no vendió, usa el mes anterior.
 */
async function buildMapPromVtaDiaria(
  codTiendas: string[],
  sucursalIds: string[]
): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (codTiendas.length === 0 || sucursalIds.length === 0) return out;

  const hoy = hoyProyeccionArgentina();
  const [ventas, feriados] = await Promise.all([
    listarVentasEstVtas(),
    listarEstProyFeriados(),
  ]);
  const codSet = new Set(codTiendas);
  const sucSet = new Set(sucursalIds);

  for (const fila of ritmosDiariosHabilesProyeccion({ ventas, hoy, feriados })) {
    if (!codSet.has(fila.codTienda) || !sucSet.has(fila.sucursalId)) continue;
    out.set(`${fila.codTienda}\0${fila.sucursalId}`, fila.ritmoDiario);
  }
  return out;
}

/** Búsqueda por descripción tienda (vínculo) o descripción proveedor. */
function filtroTextoDescripcion(
  q: string
): Prisma.ListaPrecioProveedorWhereInput | undefined {
  const tokens = q.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return undefined;
  return {
    AND: tokens.map((token) => ({
      OR: [
        {
          descripcionProveedor: {
            contains: token,
            mode: "insensitive" as const,
          },
        },
        {
          prodTienda: {
            is: {
              descripcionTienda: {
                contains: token,
                mode: "insensitive" as const,
              },
            },
          },
        },
      ],
    })),
  };
}

function buildWhereLista(
  proveedorId: string,
  filtros: FiltrosProductosPedidoAFabrica,
  exclude?: CampoFiltroTienda,
  /** `cod_ext` con CANT. PED. persistida > 0 (solo si hay filtro **PEDIDO**). */
  pedidoCodExts?: string[]
): Prisma.ListaPrecioProveedorWhereInput {
  const parts: Prisma.ListaPrecioProveedorWhereInput[] = [
    { idProveedor: proveedorId, habilitado: true },
  ];

  const tiendaAnd: Prisma.ProdPropioWhereInput[] = [];
  const marca = filtros.marca?.trim() ?? "";
  const rubro = filtros.rubro?.trim() ?? "";
  const subRubro = filtros.subRubro?.trim() ?? "";
  tiendaAnd.push(
    ...whereCatalogoProdPropio({
      marca: exclude !== "marca" ? marca : "",
      rubro: exclude !== "rubro" ? rubro : "",
      subRubro: exclude !== "subRubro" ? subRubro : "",
    })
  );
  if (tiendaAnd.length > 0) {
    parts.push({ prodTienda: { is: { AND: tiendaAnd } } });
  }

  const texto = filtroTextoDescripcion(filtros.q ?? "");
  if (texto) parts.push(texto);

  if (filtros.prodVinculado === "si") {
    parts.push({ prodTienda: { isNot: null } });
  } else if (filtros.prodVinculado === "no") {
    parts.push({ prodTienda: { is: null } });
  }

  if (filtros.pedido === "si") {
    parts.push({ codExt: { in: pedidoCodExts ?? [] } });
  } else if (filtros.pedido === "no") {
    parts.push({ codExt: { notIn: pedidoCodExts ?? [] } });
  }

  return parts.length === 1 ? parts[0]! : { AND: parts };
}

async function opcionesCampoTienda(
  whereLista: Prisma.ListaPrecioProveedorWhereInput,
  campo: CampoFiltroTienda
): Promise<string[]> {
  const campoNoNulo: Prisma.ProdPropioWhereInput =
    campo === "marca"
      ? { idMarca: { not: null } }
      : campo === "rubro"
        ? { idRubro: { not: null } }
        : { idSubRubro: { not: null } };
  const selectNombreCatalogo =
    campo === "marca"
      ? { marcaRelation: { select: { nombre: true } } }
      : campo === "rubro"
        ? { rubroRelation: { select: { nombre: true } } }
        : { subRubroRelation: { select: { nombre: true } } };
  const rows = await prisma.listaPrecioProveedor.findMany({
    where: {
      AND: [
        whereLista,
        { codTiendaVinculo: { not: null } },
        { prodTienda: { is: campoNoNulo } },
      ],
    },
    select: {
      prodTienda: { select: selectNombreCatalogo },
    },
  });
  const set = new Set<string>();
  for (const r of rows) {
    const v =
      campo === "marca"
        ? r.prodTienda?.marcaRelation?.nombre?.trim()
        : campo === "rubro"
          ? r.prodTienda?.rubroRelation?.nombre?.trim()
          : r.prodTienda?.subRubroRelation?.nombre?.trim();
    if (v) set.add(v);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * Lista productos de `proveedores_prod_lista` del proveedor, solo si `es_fabrica = true`.
 * Vínculo con tienda: `proveedores_prod_lista.cod_tienda` → `prod_lista.cod_tienda`.
 * Descripción: vinculada → `descripcion`; si no → `descripcion_proveedor`.
 * BULTO: vinculado → `prod_lista.bulto`; si no → vacío.
 * Solo filas `habilitado = true`. Filtros opcionales: marca / rubro / sub_rubro (tienda) + q + **PROD. VINCULADO** + **PEDIDO** (CANT. PED. persistida > 0).
 * Por cada sucursal: **PROM. VTA.** y STOCK / UN. ACT. del ledger `stock_movimientos`.
 */
export async function listarProductosPorProveedorFabrica(
  proveedorId: string,
  filtros: FiltrosProductosPedidoAFabrica = {}
): Promise<ProductosPedidoAFabricaResult> {
  const proveedor = await prisma.proveedor.findFirst({
    where: { id: proveedorId, esFabrica: true },
    select: { id: true },
  });
  if (!proveedor) return VACIO;

  const pagina = filtros.pagina ?? 1;
  const sucursales = await listarSucursalesParaPedidoAFabrica();
  const estadoPedidoPromise = buildMapCantAPedirAFabricaPorProveedor(proveedorId);

  let pedidoCodExts: string[] | undefined;
  if (filtros.pedido === "si" || filtros.pedido === "no") {
    const estado = await estadoPedidoPromise;
    pedidoCodExts = Object.keys(estado.cantAPedirByCodExt);
  }

  const whereItems = buildWhereLista(
    proveedorId,
    filtros,
    undefined,
    pedidoCodExts
  );
  const whereMarcas = buildWhereLista(proveedorId, filtros, "marca", pedidoCodExts);
  const whereRubros = buildWhereLista(proveedorId, filtros, "rubro", pedidoCodExts);
  const whereSubRubros = buildWhereLista(
    proveedorId,
    filtros,
    "subRubro",
    pedidoCodExts
  );

  const [total, filas, marcas, rubros, subRubros, estadoPedido] =
    await Promise.all([
    prisma.listaPrecioProveedor.count({ where: whereItems }),
    prisma.listaPrecioProveedor.findMany({
      where: whereItems,
      select: {
        codExt: true,
        descripcionProveedor: true,
        codTiendaVinculo: true,
        prodTienda: {
          select: {
            descripcionTienda: true,
            bulto: true,
          },
        },
      },
      orderBy: { descripcionProveedor: "asc" },
      skip: skipForPagina(pagina),
      take: PAGE_SIZE,
    }),
    opcionesCampoTienda(whereMarcas, "marca"),
    opcionesCampoTienda(whereRubros, "rubro"),
    opcionesCampoTienda(whereSubRubros, "subRubro"),
    estadoPedidoPromise,
  ]);

  const codTiendas = [
    ...new Set(
      filas
        .map((f) => f.codTiendaVinculo?.trim())
        .filter((c): c is string => Boolean(c))
    ),
  ];

  const [promMap, saldos] = await Promise.all([
    buildMapPromVtaDiaria(
      codTiendas,
      sucursales.map((s) => s.id)
    ),
    buildMapSaldoStockItemsSucursales(
      codTiendas,
      sucursales.map((s) => s.id)
    ),
  ]);

  const productos: ProductoPedidoAFabricaItem[] = filas.map((f) => {
    const vinculado = f.prodTienda != null;
    const codTienda = vinculado
      ? (f.codTiendaVinculo?.trim() || null)
      : null;
    const descripcion = vinculado
      ? (f.prodTienda?.descripcionTienda?.trim() ?? "")
      : f.descripcionProveedor;
    const bulto = vinculado ? bultoProdTiendaValido(f.prodTienda?.bulto) : null;
    const porSucursal = emptyPorSucursal(sucursales);
    if (codTienda) {
      for (const s of sucursales) {
        const stockActual =
          saldos.get(claveSaldoStock(codTienda, s.id)) ?? 0;
        const key = `${codTienda}\0${s.id}`;
        const promVta = promMap.has(key) ? (promMap.get(key) as number) : 0;
        porSucursal[s.id] = { stockActual, promVta };
      }
    }
    return {
      codExt: f.codExt,
      descripcion,
      codTienda,
      bulto,
      porSucursal,
    };
  });

  return {
    sucursales,
    productos,
    total,
    totalPaginas: totalPaginasFromTotal(total),
    marcas,
    rubros,
    subRubros,
    cantAPedirByCodExt: estadoPedido.cantAPedirByCodExt,
    formaPedirByCodExt: estadoPedido.formaPedirByCodExt,
  };
}
