/**
 * Ejecución única: noviembre 2026.
 * En FUERA DE LISTA y TINTOMÉTRICO, las filas de Cx Mercadería que quedaron en 0
 * (`sin_costo`, o una NC `venta_original` en 0) pasan a valer el 50 % del precio de
 * lista de esa línea. El descuento de la venta no entra. No toca lotes DESC. POR STOCK
 * ni filas que ya tenían costo de compra.
 *
 * Uso:
 *   npx tsx scripts/cx-mercaderia-px-lista-nov-2026.ts            (simulación)
 *   npx tsx scripts/cx-mercaderia-px-lista-nov-2026.ts --execute  (aplica)
 *
 * La migración `20261129140000_bal_cx_mercaderia_origen_px_lista` tiene que estar aplicada.
 */
import "dotenv/config";

import { prisma } from "../src/lib/prisma";
import { cantidadDesdePrisma } from "../src/lib/cantidadUnDecimal";
import {
  costoTotalDesdeUnitario,
  costoUnitarioDesdePxLista,
  emparejarPxListaPorMovimiento,
  rubroSinCostoCompra,
} from "../src/lib/cxMercaderiaSinCostoCompra";
import { rangoFechaPeriodoCx } from "../src/services/balCxMercaderia.service";

const PERIODO = { mes: 11, anio: 2026 } as const;

async function main(): Promise<void> {
  const execute = process.argv.slice(2).includes("--execute");
  console.log("── Cx Mercadería: 50 % del precio de lista (nov 2026) ──");
  console.log(execute ? "Modo: EJECUCIÓN" : "Modo: simulación (agregá --execute para aplicar)");

  const candidatas = await prisma.balCxMercaderia.findMany({
    where: {
      fecha: rangoFechaPeriodoCx(PERIODO),
      OR: [
        { origenCosto: "SIN_COSTO" },
        { origenCosto: "VENTA_ORIGINAL", tipoMovimiento: "INGRESO", costoUnitario: 0 },
      ],
    },
    select: {
      id: true,
      comprobanteVtaId: true,
      stockMovimientoId: true,
      codItem: true,
      cantidad: true,
      costoTotal: true,
      origenCosto: true,
      tipoMovimiento: true,
      prodTienda: { select: { rubroRelation: { select: { nombre: true } } } },
    },
  });

  const delRubro = candidatas.filter((f) =>
    rubroSinCostoCompra(f.prodTienda.rubroRelation?.nombre)
  );
  const comprobanteIds = [...new Set(delRubro.map((f) => f.comprobanteVtaId))];
  if (comprobanteIds.length === 0) {
    console.log(`Filas en 0 del mes: ${candidatas.length}`);
    console.log("De FUERA DE LISTA / TINTOMÉTRICO: 0");
    return;
  }

  const [comprobantes, movimientos] = await Promise.all([
    prisma.comprobanteVta.findMany({
      where: { id: { in: comprobanteIds } },
      select: {
        id: true,
        items: {
          orderBy: { orden: "asc" },
          select: { orden: true, codTienda: true, cantidad: true, px: true },
        },
      },
    }),
    prisma.stockMovimiento.findMany({
      where: { comprobante: { comprobanteVtaId: { in: comprobanteIds } } },
      select: {
        id: true,
        codItem: true,
        cantidad: true,
        createdAt: true,
        comprobante: { select: { comprobanteVtaId: true } },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
  ]);

  const itemsPorComprobante = new Map(comprobantes.map((c) => [c.id, c.items]));
  const movimientosPorComprobante = new Map<string, typeof movimientos>();
  for (const m of movimientos) {
    const id = m.comprobante.comprobanteVtaId;
    if (!id) continue;
    const lista = movimientosPorComprobante.get(id) ?? [];
    lista.push(m);
    movimientosPorComprobante.set(id, lista);
  }

  const pxPorMovimiento = new Map<string, number>();
  for (const comprobanteId of comprobanteIds) {
    const parcial = emparejarPxListaPorMovimiento(
      (itemsPorComprobante.get(comprobanteId) ?? []).map((item) => ({
        orden: item.orden,
        codTienda: item.codTienda,
        cantidad: cantidadDesdePrisma(item.cantidad),
        px: Number(item.px),
      })),
      (movimientosPorComprobante.get(comprobanteId) ?? []).map((m) => ({
        id: m.id,
        codItem: m.codItem,
        cantidad: cantidadDesdePrisma(m.cantidad),
      }))
    );
    for (const [id, px] of parcial) pxPorMovimiento.set(id, px);
  }

  const cambios: {
    id: string;
    codItem: string;
    rubro: string;
    origen: string;
    tipo: string;
    antes: number;
    costoUnitario: number;
    costoTotal: number;
  }[] = [];
  const sinLinea: string[] = [];

  for (const fila of delRubro) {
    const px = pxPorMovimiento.get(fila.stockMovimientoId);
    const costoUnitario = costoUnitarioDesdePxLista(px ?? 0);
    if (costoUnitario <= 0) {
      sinLinea.push(`${fila.codItem} (${fila.id})`);
      continue;
    }
    const cantidad = cantidadDesdePrisma(fila.cantidad);
    cambios.push({
      id: fila.id,
      codItem: fila.codItem,
      rubro: fila.prodTienda.rubroRelation?.nombre ?? "",
      origen: fila.origenCosto,
      tipo: fila.tipoMovimiento,
      antes: Number(fila.costoTotal),
      costoUnitario,
      costoTotal: costoTotalDesdeUnitario(costoUnitario, cantidad),
    });
  }

  const suma = cambios.reduce((acc, c) => acc + c.costoTotal, 0);
  console.log(`Filas en 0 del mes: ${candidatas.length}`);
  console.log(`De FUERA DE LISTA / TINTOMÉTRICO: ${delRubro.length}`);
  console.log(`A valorizar: ${cambios.length}`);
  console.log(`Sin precio de lista (no se tocan): ${sinLinea.length}`);
  console.log(`Costo total nuevo (sin signo de NC): ${suma.toFixed(2)}`);
  for (const c of cambios.slice(0, 20)) {
    console.log(
      `  ${c.tipo} ${c.codItem} ${c.rubro} ${c.origen} ${c.antes.toFixed(2)} → ${c.costoTotal.toFixed(2)}`
    );
  }
  if (cambios.length > 20) console.log(`  … y ${cambios.length - 20} más`);
  for (const s of sinLinea.slice(0, 20)) console.log(`  sin línea: ${s}`);

  if (!execute || cambios.length === 0) return;

  let aplicados = 0;
  for (const c of cambios) {
    const res = await prisma.balCxMercaderia.updateMany({
      where: {
        id: c.id,
        OR: [
          { origenCosto: "SIN_COSTO" },
          { origenCosto: "VENTA_ORIGINAL", costoUnitario: 0 },
        ],
      },
      data: {
        costoUnitario: c.costoUnitario,
        costoTotal: c.costoTotal,
        origenCosto: "PX_LISTA",
      },
    });
    aplicados += res.count;
  }
  console.log(`Actualizadas: ${aplicados}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
