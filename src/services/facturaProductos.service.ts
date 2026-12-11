import { prisma } from "@/lib/prisma";
import type { Prisma, TerminacionProdLista } from "@prisma/client";
import { esRubroTintometrico } from "@/lib/codColorTintometrico";
import { getProveedoresMercaderia } from "@/services/proveedor.service";
import type { DescPromoEspecialFactura } from "@/lib/descPromo";
import {
  encontrarIdListaGeneralPxListas,
  resolverCategoriaMargenPxListas,
} from "@/lib/pxListasPreciosCategoria";
import { listarDescPromosEspecialesPorCodigos } from "@/services/descPromo.service";
import { listarFinAnaMcCategorias } from "@/services/finAnaMcCategorias.service";
import { ordenEfectivoPorGrupo } from "@/services/analisisCatFamilias.service";
import { mapPxVentaDeLista } from "@/services/prodTiendaPrecios.service";
import {
  buildMapSaldoStockItemsSucursales,
  claveSaldoStock,
} from "@/services/stockMovimientos.service";
import type { ServiceResult } from "@/types";

export interface ProductoFacturaStockSucursal {
  codigo: string;
  nombre: string;
  stock: number;
}

export interface ProductoFacturaBusquedaItem {
  codTienda: string;
  descripcion: string;
  /** Precio lista **1 - GENERAL**; `0` si no hay fila. */
  pxLista: number;
  /** Nombre de `fin_ana_mc_cat` para el `porc_utilidad` publicado de **1 - GENERAL**. Vacío fuera de rango. */
  categoriaMc: string;
  /**
   * Stock de la sucursal del usuario (si se informó `sucursalCodigo`);
   * si no, suma de stocks de todas las sucursales.
   */
  stock: number;
  /** Detalle por sucursal (cada sucursal es depósito). */
  stockPorSucursal: ProductoFacturaStockSucursal[];
  /**
   * Rubro TINTOMETRICO: al elegirlo se piden MARCA COD. + COD. COLOR y px.
   * `idMarca` = marca del producto (solo preselección; el código puede ser de otra marca).
   * `null` = producto común.
   */
  tintometrico: { idMarca: string | null } | null;
  /** FK `prod_lista.id_marca` para excepciones de `desc_promo_reglas`. */
  idMarca: string | null;
  /** FK `prod_lista.id_rubro` para resolver `desc_promo_reglas`. */
  idRubro: string | null;
  /** FK `prod_lista.id_sub_rubro`. */
  idSubRubro: string | null;
  /** `prod_lista.precio_editable`: en el remito el PX. LISTA se tipea. */
  precioEditable: boolean;
  /** Promos de alcance ITEMS (DESC. ESPECIAL) de este código. */
  descEspeciales: DescPromoEspecialFactura[];
  /**
   * Equivalentes de la comparación de Prioridad Vta (mismo color, presentación y terminación),
   * ordenados por M.C. PONDERADO, con la prioridad estratégica como puesto fijo. `null` si no hay al menos dos opciones.
   */
  prioridadVenta: ProductoFacturaPrioridadVenta | null;
}

/** Una opción de la lista de prioridad de venta del buscador. */
export interface ProductoFacturaOpcionPrioridad {
  orden: number;
  codTienda: string;
  descripcion: string;
  pxLista: number;
  stock: number;
  stockPorSucursal: ProductoFacturaStockSucursal[];
  tintometrico: { idMarca: string | null } | null;
  idMarca: string | null;
  idRubro: string | null;
  idSubRubro: string | null;
  precioEditable: boolean;
  descEspeciales: DescPromoEspecialFactura[];
  /** Nombre de `fin_ana_mc_cat` para el `porc_utilidad` publicado de **1 - GENERAL**. */
  categoriaMc: string;
}

export interface ProductoFacturaPrioridadVenta {
  /** Comparación de Prioridad Vta: rubro · subrubro · calidad. */
  categoriaNombre: string;
  opciones: ProductoFacturaOpcionPrioridad[];
}

type FilaEquivalencia = {
  idColor: string | null;
  idPresentacion: string | null;
  terminacion: TerminacionProdLista | null;
};

type FilaPrioridadFactura = {
  combinacionId: string;
  familiaId: string;
  orden: number;
  categoriaNombre: string;
};

type FilaBusquedaPrioridad = FilaEquivalencia & {
  codTienda: string;
  familiaId: string | null;
  descripcionTienda: string | null;
  idMarca: string | null;
  idRubro: string | null;
  idSubRubro: string | null;
  precioEditable: boolean;
  rubroRelation: { nombre: string } | null;
};

type GrupoPrioridadResuelto = {
  categoriaNombre: string;
  opciones: Array<CandidatoPrioridadFactura & { orden: number }>;
};

type CandidatoPrioridadFactura = {
  codTienda: string;
  descripcion: string;
  familiaId: string;
  idMarca: string | null;
  idRubro: string | null;
  idSubRubro: string | null;
  precioEditable: boolean;
  rubroNombre: string | null;
};

async function mapCategoriaMcPublicada(
  codigos: string[],
  idLista: number | null,
): Promise<Map<string, string>> {
  const salida = new Map<string, string>();
  if (codigos.length === 0 || idLista == null) return salida;
  const [filas, categorias] = await Promise.all([
    prisma.prodPropioListaPrecio.findMany({
      where: { codTienda: { in: codigos }, idLista, porcUtilidad: { not: null } },
      select: { codTienda: true, porcUtilidad: true },
    }),
    listarFinAnaMcCategorias(),
  ]);
  for (const fila of filas) {
    if (fila.porcUtilidad == null) continue;
    salida.set(
      fila.codTienda,
      resolverCategoriaMargenPxListas(Number(fila.porcUtilidad), categorias),
    );
  }
  return salida;
}

function claveEquivalenciaFactura(fila: FilaEquivalencia): string {
  return `${fila.idColor ?? ""}\0${fila.idPresentacion ?? ""}\0${fila.terminacion ?? ""}`;
}

function filtroEquivalenciaFactura(
  familiaId: string,
  fila: FilaEquivalencia
): Prisma.ProdPropioWhereInput {
  return {
    familiaId,
    idColor: fila.idColor,
    idPresentacion: fila.idPresentacion,
    terminacion: fila.terminacion,
    habilitado: true,
  };
}

function candidatoDesdeBusqueda(row: FilaBusquedaPrioridad): CandidatoPrioridadFactura | null {
  const descripcion = (row.descripcionTienda ?? "").trim();
  if (!row.familiaId || !descripcion) return null;
  return {
    codTienda: row.codTienda,
    descripcion,
    familiaId: row.familiaId,
    idMarca: row.idMarca,
    idRubro: row.idRubro,
    idSubRubro: row.idSubRubro,
    precioEditable: row.precioEditable,
    rubroNombre: row.rubroRelation?.nombre ?? null,
  };
}

function claveCombinacionFactura(idRubro: string, idSubRubro: string, idCalidad: string): string {
  return `${idRubro}\0${idSubRubro}\0${idCalidad}`;
}

/**
 * Para cada ítem buscado, los equivalentes de su comparación de Prioridad Vta
 * (mismo color, presentación y terminación; vacío coincide con vacío),
 * ordenados por M.C. PONDERADO, con la prioridad estratégica como puesto fijo.
 * Hace falta al menos otra opción.
 */
async function resolverPrioridadVentaPorCod(
  rows: FilaBusquedaPrioridad[]
): Promise<Map<string, GrupoPrioridadResuelto>> {
  const vacio = new Map<string, GrupoPrioridadResuelto>();
  const conFamilia = rows.filter((row) => row.familiaId != null);
  if (conFamilia.length === 0) return vacio;

  const familiaIds = [...new Set(conFamilia.map((row) => row.familiaId as string))];
  const familiasBuscadas = await prisma.prodFamilia.findMany({
    where: {
      id: { in: familiaIds },
      idCalidad: { not: null },
      idSubRubro: { not: null },
    },
    select: {
      id: true,
      idRubro: true,
      idSubRubro: true,
      idCalidad: true,
    },
  });
  if (familiasBuscadas.length === 0) return vacio;

  const triples = new Map<string, { idRubro: string; idSubRubro: string; idCalidad: string }>();
  for (const familia of familiasBuscadas) {
    if (!familia.idSubRubro || !familia.idCalidad) continue;
    const clave = claveCombinacionFactura(familia.idRubro, familia.idSubRubro, familia.idCalidad);
    triples.set(clave, {
      idRubro: familia.idRubro,
      idSubRubro: familia.idSubRubro,
      idCalidad: familia.idCalidad,
    });
  }
  if (triples.size === 0) return vacio;

  const combinaciones = await prisma.analisisCatCombinacion.findMany({
    where: { OR: [...triples.values()] },
    select: {
      id: true,
      idRubro: true,
      idSubRubro: true,
      idCalidad: true,
      rubro: { select: { nombre: true } },
      subRubro: { select: { nombre: true } },
      calidad: { select: { nombre: true } },
    },
  });
  if (combinaciones.length === 0) return vacio;

  const combinacionesCompletas = combinaciones.filter(
    (combo): combo is typeof combo & { idSubRubro: string; idCalidad: string } =>
      combo.idSubRubro != null && combo.idCalidad != null,
  );
  if (combinacionesCompletas.length === 0) return vacio;
  const comboPorClave = new Map(
    combinacionesCompletas.map((combo) => [
      claveCombinacionFactura(combo.idRubro, combo.idSubRubro, combo.idCalidad),
      combo,
    ]),
  );
  const familias = await prisma.prodFamilia.findMany({
    where: {
      OR: combinacionesCompletas.map((combo) => ({
        idRubro: combo.idRubro,
        idSubRubro: combo.idSubRubro,
        idCalidad: combo.idCalidad,
      })),
    },
    select: {
      id: true,
      idRubro: true,
      idSubRubro: true,
      idCalidad: true,
      ordenPrioridad: true,
    },
  });
  const familiasPorCombo = new Map<string, { id: string; prioridadEstrategica: number | null }[]>();
  for (const familia of familias) {
    if (!familia.idSubRubro || !familia.idCalidad) continue;
    const combo = comboPorClave.get(
      claveCombinacionFactura(familia.idRubro, familia.idSubRubro, familia.idCalidad),
    );
    if (!combo) continue;
    const lista = familiasPorCombo.get(combo.id) ?? [];
    lista.push({ id: familia.id, prioridadEstrategica: familia.ordenPrioridad });
    familiasPorCombo.set(combo.id, lista);
  }
  const ordenPorFamilia = await ordenEfectivoPorGrupo([...familiasPorCombo.values()]);
  const porComparacion = new Map<string, FilaPrioridadFactura[]>();
  for (const familia of familias) {
    if (!familia.idSubRubro || !familia.idCalidad) continue;
    const orden = ordenPorFamilia.get(familia.id);
    if (orden == null) continue;
    const combo = comboPorClave.get(
      claveCombinacionFactura(familia.idRubro, familia.idSubRubro, familia.idCalidad),
    );
    if (!combo) continue;
    const lista = porComparacion.get(combo.id) ?? [];
    lista.push({
      combinacionId: combo.id,
      familiaId: familia.id,
      orden,
      categoriaNombre: [combo.rubro.nombre, combo.subRubro?.nombre, combo.calidad?.nombre]
        .filter((parte): parte is string => Boolean(parte))
        .join(" · "),
    });
    porComparacion.set(combo.id, lista);
  }

  const or: Prisma.ProdPropioWhereInput[] = [];
  const orVistos = new Set<string>();
  for (const row of conFamilia) {
    const familiaId = row.familiaId as string;
    for (const filas of porComparacion.values()) {
      if (!filas.some((fila) => fila.familiaId === familiaId)) continue;
      for (const fila of filas) {
        if (fila.familiaId === familiaId) continue;
        const clave = `${fila.familiaId}\0${claveEquivalenciaFactura(row)}`;
        if (orVistos.has(clave)) continue;
        orVistos.add(clave);
        or.push(filtroEquivalenciaFactura(fila.familiaId, row));
      }
    }
  }

  const porFamiliaClave = new Map<string, CandidatoPrioridadFactura[]>();
  if (or.length > 0) {
    const candidatos = await prisma.prodPropio.findMany({
      where: {
        AND: [
          { OR: or },
          { descripcionTienda: { not: null } },
          { descripcionTienda: { not: "" } },
        ],
      },
      select: {
        codTienda: true,
        descripcionTienda: true,
        familiaId: true,
        idColor: true,
        idPresentacion: true,
        terminacion: true,
        idMarca: true,
        idRubro: true,
        idSubRubro: true,
        precioEditable: true,
        rubroRelation: { select: { nombre: true } },
      },
      orderBy: [{ descripcionTienda: "asc" }, { codTienda: "asc" }],
    });
    for (const candidato of candidatos) {
      if (!candidato.familiaId) continue;
      const descripcion = (candidato.descripcionTienda ?? "").trim();
      if (!descripcion) continue;
      const armado: CandidatoPrioridadFactura = {
        codTienda: candidato.codTienda,
        descripcion,
        familiaId: candidato.familiaId,
        idMarca: candidato.idMarca,
        idRubro: candidato.idRubro,
        idSubRubro: candidato.idSubRubro,
        precioEditable: candidato.precioEditable,
        rubroNombre: candidato.rubroRelation?.nombre ?? null,
      };
      const clave = `${candidato.familiaId}\0${claveEquivalenciaFactura(candidato)}`;
      const lista = porFamiliaClave.get(clave) ?? [];
      lista.push(armado);
      porFamiliaClave.set(clave, lista);
    }
  }

  const elegidos = new Map<string, GrupoPrioridadResuelto>();
  for (const row of conFamilia) {
    const propio = candidatoDesdeBusqueda(row);
    if (!propio) continue;
    const familiaId = propio.familiaId;
    const claveEq = claveEquivalenciaFactura(row);
    let mejor: GrupoPrioridadResuelto | null = null;
    let ordenPropioMejor = -1;

    for (const filas of porComparacion.values()) {
      const propia = filas.find((fila) => fila.familiaId === familiaId);
      if (!propia) continue;
      const opciones: GrupoPrioridadResuelto["opciones"] = [];
      for (const fila of filas) {
        const candidato =
          fila.familiaId === familiaId
            ? propio
            : (porFamiliaClave.get(`${fila.familiaId}\0${claveEq}`)?.[0] ?? null);
        if (!candidato) continue;
        opciones.push({ ...candidato, orden: fila.orden });
      }
      opciones.sort((a, b) => a.orden - b.orden || a.descripcion.localeCompare(b.descripcion, "es"));
      if (opciones.length < 2) continue;
      if (
        mejor == null ||
        opciones.length > mejor.opciones.length ||
        (opciones.length === mejor.opciones.length && propia.orden > ordenPropioMejor)
      ) {
        mejor = { categoriaNombre: propia.categoriaNombre, opciones };
        ordenPropioMejor = propia.orden;
      }
    }
    if (mejor) elegidos.set(row.codTienda, mejor);
  }
  return elegidos;
}

function armarOpcionPrioridad(
  candidato: CandidatoPrioridadFactura & { orden: number },
  pxPorCod: Map<string, number>,
  categoriaMcPorCod: Map<string, string>,
  saldos: Map<string, number>,
  especialesPorCod: Map<string, DescPromoEspecialFactura[]>,
  sucursales: { id: string; codigo: string; nombre: string }[],
  sucursalCodigo: string | null
): ProductoFacturaOpcionPrioridad {
  const stockPorSucursal = sucursales.map((s) => ({
    codigo: s.codigo,
    nombre: s.nombre,
    stock: saldos.get(claveSaldoStock(candidato.codTienda, s.id)) ?? 0,
  }));
  const stockUsuario =
    sucursalCodigo != null
      ? stockPorSucursal.find((x) => x.codigo === sucursalCodigo)?.stock
      : undefined;
  const stock = stockUsuario ?? stockPorSucursal.reduce((acc, x) => acc + x.stock, 0);
  return {
    codTienda: candidato.codTienda,
    descripcion: candidato.descripcion,
    pxLista: pxPorCod.get(candidato.codTienda) ?? 0,
    categoriaMc: categoriaMcPorCod.get(candidato.codTienda) ?? "",
    stock,
    stockPorSucursal,
    tintometrico: esRubroTintometrico(candidato.rubroNombre)
      ? { idMarca: candidato.idMarca }
      : null,
    idMarca: candidato.idMarca,
    idRubro: candidato.idRubro,
    idSubRubro: candidato.idSubRubro,
    precioEditable: candidato.precioEditable,
    descEspeciales: especialesPorCod.get(candidato.codTienda) ?? [],
    orden: candidato.orden,
  };
}

function normalizeTokens(q: string): string[] {
  return q
    .trim()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Busca en `prod_lista` por descripción: cada token debe aparecer (`contains`, insensitive).
 * Máx. `take` (Factura typeahead: 10). Incluye PX **1 - GENERAL** + stock por sucursal.
 */
export async function buscarProductosParaFactura(params: {
  q: string;
  take?: number;
  /** Código sucursal del usuario (p. ej. guaymallen); define la columna Stock. */
  sucursalCodigo?: string | null;
  /** Igualdad con `prod_lista.rubro`. Vacío = sin filtro. */
  rubro?: string | null;
  /** Igualdad con `prod_lista.sub_rubro`. Vacío = sin filtro. */
  subRubro?: string | null;
  /** Igualdad con `prod_lista.marca`. Vacío = sin filtro. */
  marca?: string | null;
  /**
   * Tope de filas. Typeahead: 10 (default). Búsqueda avanzada: 100.
   */
  takeMax?: number;
}): Promise<ServiceResult<{ items: ProductoFacturaBusquedaItem[] }>> {
  const tokens = normalizeTokens(params.q);
  const rubro = params.rubro?.trim() || null;
  const subRubro = params.subRubro?.trim() || null;
  const marca = params.marca?.trim() || null;
  if (tokens.length === 0 && !rubro && !subRubro && !marca) {
    return { success: true, data: { items: [] } };
  }

  const takeMax = Math.min(100, Math.max(1, Math.floor(Number(params.takeMax) || 10)));
  const take = Math.min(takeMax, Math.max(1, Math.floor(Number(params.take) || takeMax)));
  const sucursalCodigo = params.sucursalCodigo?.trim().toLowerCase() || null;

  try {
    const [listas, sucursales] = await Promise.all([
      prisma.prodPropioListaPrecioNombre.findMany({
        select: { idLista: true, nombreLista: true },
      }),
      prisma.sucursal.findMany({
        select: { id: true, codigo: true, nombre: true },
        orderBy: { nombre: "asc" },
      }),
    ]);
    const idListaGeneral = encontrarIdListaGeneralPxListas(listas);

    const and: Prisma.ProdPropioWhereInput[] = [
      { habilitado: true },
      { descripcionTienda: { not: null } },
      { descripcionTienda: { not: "" } },
    ];
    if (tokens.length > 0) {
      and.push({
        AND: tokens.map((t) => ({
          descripcionTienda: { contains: t, mode: "insensitive" as const },
        })),
      });
    }
    if (rubro) and.push({ rubroRelation: { nombre: { equals: rubro, mode: "insensitive" } } });
    if (subRubro) and.push({ subRubroRelation: { nombre: { equals: subRubro, mode: "insensitive" } } });
    if (marca) and.push({ marcaRelation: { nombre: { equals: marca, mode: "insensitive" } } });

    const where: Prisma.ProdPropioWhereInput = { AND: and };

    const rows = await prisma.prodPropio.findMany({
      where,
      select: {
        codTienda: true,
        descripcionTienda: true,
        familiaId: true,
        idColor: true,
        idPresentacion: true,
        terminacion: true,
        idRubro: true,
        idSubRubro: true,
        rubroRelation: { select: { nombre: true } },
        idMarca: true,
        precioEditable: true,
      },
      orderBy: [{ descripcionTienda: "asc" }, { codTienda: "asc" }],
      take,
    });

    const prioridadPorCod = await resolverPrioridadVentaPorCod(rows);
    const codigos = [
      ...new Set([
        ...rows.map((r) => r.codTienda),
        ...[...prioridadPorCod.values()].flatMap((grupo) =>
          grupo.opciones.map((opcion) => opcion.codTienda)
        ),
      ]),
    ];
    const [pxPorCod, categoriaMcPorCod] = await Promise.all([
      codigos.length > 0 && idListaGeneral != null
        ? mapPxVentaDeLista(codigos, idListaGeneral)
        : Promise.resolve(new Map<string, number>()),
      mapCategoriaMcPublicada(codigos, idListaGeneral),
    ]);

    const [saldos, especialesPorCod] = await Promise.all([
      buildMapSaldoStockItemsSucursales(
        codigos,
        sucursales.map((s) => s.id)
      ),
      listarDescPromosEspecialesPorCodigos(codigos),
    ]);

    const items: ProductoFacturaBusquedaItem[] = rows.map((r) => {
      const stockPorSucursal: ProductoFacturaStockSucursal[] =
        sucursales.map((s) => ({
          codigo: s.codigo,
          nombre: s.nombre,
          stock: saldos.get(claveSaldoStock(r.codTienda, s.id)) ?? 0,
        }));

      const stockUsuario =
        sucursalCodigo != null
          ? stockPorSucursal.find((x) => x.codigo === sucursalCodigo)?.stock
          : undefined;
      const stock =
        stockUsuario ??
        stockPorSucursal.reduce((acc, x) => acc + x.stock, 0);

      const grupo = prioridadPorCod.get(r.codTienda) ?? null;
      const prioridadVenta = grupo
        ? {
            categoriaNombre: grupo.categoriaNombre,
            opciones: grupo.opciones.map((opcion) =>
              armarOpcionPrioridad(
                opcion,
                pxPorCod,
                categoriaMcPorCod,
                saldos,
                especialesPorCod,
                sucursales,
                sucursalCodigo
              )
            ),
          }
        : null;

      return {
        codTienda: r.codTienda,
        descripcion: (r.descripcionTienda ?? "").trim(),
        pxLista: pxPorCod.get(r.codTienda) ?? 0,
        categoriaMc: categoriaMcPorCod.get(r.codTienda) ?? "",
        stock,
        stockPorSucursal,
        tintometrico: esRubroTintometrico(r.rubroRelation?.nombre)
          ? { idMarca: r.idMarca }
          : null,
        idMarca: r.idMarca,
        idRubro: r.idRubro,
        idSubRubro: r.idSubRubro,
        precioEditable: r.precioEditable,
        descEspeciales: especialesPorCod.get(r.codTienda) ?? [],
        prioridadVenta,
      };
    });

    return { success: true, data: { items } };
  } catch (e) {
    const msg =
      e instanceof Error ? e.message : "Error al buscar productos para factura.";
    console.error("[facturacion][buscarProductosParaFactura]", e);
    return { success: false, error: msg };
  }
}

/** Un ítem de `prod_lista` por código exacto (Px Sugeridos carga el 1503). */
export async function obtenerProductoFacturaPorCodTienda(
  codTienda: string
): Promise<ServiceResult<ProductoFacturaBusquedaItem>> {
  const cod = codTienda.trim();
  if (!cod) return { success: false, error: "Falta el código de tienda." };

  try {
    const [listas, sucursales, row] = await Promise.all([
      prisma.prodPropioListaPrecioNombre.findMany({
        select: { idLista: true, nombreLista: true },
      }),
      prisma.sucursal.findMany({
        select: { id: true, codigo: true, nombre: true },
        orderBy: { nombre: "asc" },
      }),
      prisma.prodPropio.findUnique({
        where: { codTienda: cod },
        select: {
          codTienda: true,
          descripcionTienda: true,
          idRubro: true,
          idSubRubro: true,
          rubroRelation: { select: { nombre: true } },
          idMarca: true,
          precioEditable: true,
        },
      }),
    ]);
    const descripcion = (row?.descripcionTienda ?? "").trim();
    if (!row || !descripcion) {
      return { success: false, error: `No se encontró el producto ${cod}.` };
    }

    const idListaGeneral = encontrarIdListaGeneralPxListas(listas);
    const pxPorCod =
      idListaGeneral == null ? new Map<string, number>() : await mapPxVentaDeLista([cod], idListaGeneral);
    const pxLista = pxPorCod.get(cod) ?? 0;

    const [saldos, especialesPorCod, categoriaMcPorCod] = await Promise.all([
      buildMapSaldoStockItemsSucursales(
        [cod],
        sucursales.map((s) => s.id)
      ),
      listarDescPromosEspecialesPorCodigos([cod]),
      mapCategoriaMcPublicada([cod], idListaGeneral),
    ]);
    const stockPorSucursal: ProductoFacturaStockSucursal[] = sucursales.map((s) => ({
      codigo: s.codigo,
      nombre: s.nombre,
      stock: saldos.get(claveSaldoStock(cod, s.id)) ?? 0,
    }));

    return {
      success: true,
      data: {
        codTienda: row.codTienda,
        descripcion,
        pxLista,
        categoriaMc: categoriaMcPorCod.get(cod) ?? "",
        stock: stockPorSucursal.reduce((acc, x) => acc + x.stock, 0),
        stockPorSucursal,
        tintometrico: esRubroTintometrico(row.rubroRelation?.nombre)
          ? { idMarca: row.idMarca }
          : null,
        idMarca: row.idMarca,
        idRubro: row.idRubro,
        idSubRubro: row.idSubRubro,
        precioEditable: row.precioEditable,
        descEspeciales: especialesPorCod.get(cod) ?? [],
        prioridadVenta: null,
      },
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error al cargar el producto.";
    console.error("[facturacion][obtenerProductoFacturaPorCodTienda]", e);
    return { success: false, error: msg };
  }
}

export interface CatalogoPxSugeridosFactura {
  proveedores: { id: string; nombre: string; prefijo: string }[];
  marcas: { id: string; nombre: string }[];
}

/** Proveedores de mercadería y marcas para el modal Px Sugeridos de Crear. */
export async function listarCatalogoPxSugeridosFactura(): Promise<
  ServiceResult<CatalogoPxSugeridosFactura>
> {
  try {
    const [proveedores, marcas] = await Promise.all([
      getProveedoresMercaderia(),
      prisma.marca.findMany({
        orderBy: { nombre: "asc" },
        select: { id: true, nombre: true },
      }),
    ]);
    return {
      success: true,
      data: {
        proveedores: proveedores.map((p) => ({
          id: p.id,
          nombre: p.nombre,
          prefijo: p.prefijo,
        })),
        marcas,
      },
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "No se pudo abrir Px Sugeridos.";
    console.error("[facturacion][listarCatalogoPxSugeridosFactura]", e);
    return { success: false, error: msg };
  }
}

/** Stock por sucursal de los ítems ya cargados en el remito de Crear. */
export async function listarStockSucursalesItemsFactura(
  codTiendas: readonly string[]
): Promise<
  ServiceResult<{ items: { codTienda: string; stockPorSucursal: ProductoFacturaStockSucursal[] }[] }>
> {
  const codigos = [...new Set(codTiendas.map((c) => c.trim()).filter(Boolean))];
  if (codigos.length === 0) return { success: true, data: { items: [] } };

  try {
    const sucursales = await prisma.sucursal.findMany({
      select: { id: true, codigo: true, nombre: true },
      orderBy: { nombre: "asc" },
    });
    const saldos = await buildMapSaldoStockItemsSucursales(
      codigos,
      sucursales.map((s) => s.id)
    );
    const items = codigos.map((codTienda) => ({
      codTienda,
      stockPorSucursal: sucursales.map((s) => ({
        codigo: s.codigo,
        nombre: s.nombre,
        stock: saldos.get(claveSaldoStock(codTienda, s.id)) ?? 0,
      })),
    }));
    return { success: true, data: { items } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error al consultar el stock por sucursal.";
    console.error("[facturacion][listarStockSucursalesItemsFactura]", e);
    return { success: false, error: msg };
  }
}

/** Marca / rubro / sub-rubro actuales de `prod_lista` para aplicar promos al duplicar o NC. */
export async function rubrosPorCodigosTienda(
  codigos: readonly string[]
): Promise<
  Map<
    string,
    {
      idMarca: string | null;
      idRubro: string | null;
      idSubRubro: string | null;
      precioEditable: boolean;
    }
  >
> {
  const unicos = [...new Set(codigos.map((c) => c.trim()).filter(Boolean))];
  const out = new Map<
    string,
    {
      idMarca: string | null;
      idRubro: string | null;
      idSubRubro: string | null;
      precioEditable: boolean;
    }
  >();
  if (unicos.length === 0) return out;
  const rows = await prisma.prodPropio.findMany({
    where: { codTienda: { in: unicos } },
    select: { codTienda: true, idMarca: true, idRubro: true, idSubRubro: true, precioEditable: true },
  });
  for (const r of rows) {
    out.set(r.codTienda, {
      idMarca: r.idMarca,
      idRubro: r.idRubro,
      idSubRubro: r.idSubRubro,
      precioEditable: r.precioEditable,
    });
  }
  return out;
}
