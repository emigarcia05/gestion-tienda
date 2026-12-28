import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  CUENTA_CORRIENTE_TOKEN_MAX,
  type CuentaCorrientePublicaSesion,
} from "@/lib/cuentaCorrientePublica";
import {
  CLIENTE_CTA_CORRIENTE_PLAZO_DEFAULT,
  compararClientesParaListado,
  compararClientesTypeaheadFactura,
  ETIQUETA_CLIENTE_SIN_NOMBRE,
  etiquetaClienteListado,
  normalizarCelCliente,
  normalizarNombreCliente,
  soloDigitos,
  tokenCoincideClienteSinNombre,
  type ClienteGuardadoItem,
  type ClienteItem,
  type ClienteListaItem,
  type ClienteResumen,
} from "@/lib/envios";
import {
  FACTURA_CLIENTE_CONSUMIDOR_FINAL,
  montoSaldoVencidoVenta,
  type ClienteConSaldoCuentaCorriente,
  type CuentaCorrienteAlcancePintor,
  type CuentaCorrienteClienteDatos,
  type CuentaCorrienteClienteMovimiento,
  type CuentaCorrienteMovimientoTipo,
  type CuentaCorrienteProductoLinea,
} from "@/lib/factura";
import { formatoNroComprobante } from "@/lib/facturaFiscal";
import {
  dateToIsoYmdArgentina,
  isoYmdFromPrismaDateOnly,
} from "@/lib/fechaArgentina";
import { redondear2 } from "@/lib/format";
import type { CrearClienteInput, EditarClienteInput } from "@/lib/validations/envios";
import {
  leftoverClienteCobroDesdeMovimientos,
  listarCobrosDeComprobantes,
  usadoImputadoNcPesosPorIds,
} from "@/services/cobrosComprobante.service";
import {
  guardarDomicilioFiscalEnProyecto,
  mapEnviosDireccionItem,
} from "@/services/enviosDirecciones.service";
import type { ServiceResult } from "@/types/service.types";

const TIPOS_VENTA_CTA_CTE = ["factura_fiscal", "factura_no_fiscal"] as const;
const TIPOS_NC_CTA_CTE = ["nota_credito_fiscal", "nota_credito_no_fiscal"] as const;

const resumenSelect = {
  id: true,
  nombreCompleto: true,
  cel: true,
  esPintor: true,
} as const;

const select = {
  ...resumenSelect,
  pintorAsociadoId: true,
  pintorAsociado: { select: resumenSelect },
  cuit: true,
  condicionIva: true,
  condicionIvaArca: { select: { descripcion: true } },
  ctaCorrientePlazo: true,
  ctaCorrienteMontoMax: true,
  domicilioFiscal: true,
} as const;

function mapResumen(row: ClienteResumen): ClienteResumen {
  return {
    id: row.id,
    nombreCompleto: normalizarNombreCliente(row.nombreCompleto),
    cel: row.cel.trim(),
    esPintor: row.esPintor,
  };
}

function mapRow(row: {
  id: string;
  nombreCompleto: string;
  cel: string;
  esPintor: boolean;
  pintorAsociadoId: string | null;
  pintorAsociado: ClienteResumen | null;
  cuit: string | null;
  condicionIva: number | null;
  condicionIvaArca: { descripcion: string } | null;
  ctaCorrientePlazo: number | null;
  ctaCorrienteMontoMax: { toString(): string } | number | null;
  domicilioFiscal: string | null;
}): ClienteItem {
  return {
    ...mapResumen(row),
    pintorAsociadoId: row.pintorAsociadoId,
    pintorAsociado: row.pintorAsociado ? mapResumen(row.pintorAsociado) : null,
    cuit: row.cuit,
    condicionIva: row.condicionIva,
    condicionIvaDescripcion: row.condicionIvaArca?.descripcion ?? null,
    ctaCorrientePlazo: row.ctaCorrientePlazo,
    ctaCorrienteMontoMax: numeroMontoCtaCorriente(row.ctaCorrienteMontoMax),
    domicilioFiscal: row.domicilioFiscal?.trim() || null,
  };
}

function numeroMontoCtaCorriente(
  value: { toString(): string } | number | null | undefined
): number | null {
  if (value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Saldo CC: ventas − cobros reales − NC. Las imputaciones de NC en `imp_cobrado` se reponen para no duplicar. */
export async function saldosCuentaCorrientePorCliente(
  clienteIds: string[]
): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (clienteIds.length === 0) return out;
  const rows = await prisma.comprobanteVta.groupBy({
    by: ["clienteId", "tipoComprobante"],
    where: {
      clienteId: { in: clienteIds },
      estado: { not: "rechazado" },
      tipoComprobante: { in: [...TIPOS_VENTA_CTA_CTE, ...TIPOS_NC_CTA_CTE] },
    },
    _sum: { impTotal: true, impCobrado: true },
  });
  for (const row of rows) {
    if (row.clienteId == null) continue;
    const total = Number(row._sum.impTotal ?? 0);
    if ((TIPOS_NC_CTA_CTE as readonly string[]).includes(row.tipoComprobante)) {
      out.set(row.clienteId, redondear2((out.get(row.clienteId) ?? 0) - total));
      continue;
    }
    const cobrado = Number(row._sum.impCobrado ?? 0);
    out.set(
      row.clienteId,
      redondear2((out.get(row.clienteId) ?? 0) + total - cobrado)
    );
  }
  const ncCobros = await prisma.tesoreriaMovimiento.findMany({
    where: {
      catMovimiento: "NOTA_CREDITO",
      notaCreditoId: { not: null },
      cajaId: null,
      comprobante: {
        clienteId: { in: clienteIds },
        tipoComprobante: { in: [...TIPOS_VENTA_CTA_CTE] },
        estado: { not: "rechazado" },
      },
    },
    select: {
      monto: true,
      comprobante: { select: { clienteId: true } },
    },
  });
  for (const cobro of ncCobros) {
    const clienteId = cobro.comprobante?.clienteId;
    if (!clienteId) continue;
    out.set(clienteId, redondear2((out.get(clienteId) ?? 0) + cobro.monto));
  }
  const anticipos = await prisma.clienteCobro.findMany({
    where: { clienteId: { in: clienteIds } },
    select: {
      clienteId: true,
      montoCents: true,
      imputaciones: {
        where: { comprobanteId: { not: null } },
        select: { monto: true },
      },
    },
  });
  for (const cobro of anticipos) {
    const leftover = leftoverClienteCobroDesdeMovimientos(
      cobro.montoCents,
      cobro.imputaciones
    );
    if (leftover <= 0) continue;
    out.set(cobro.clienteId, redondear2((out.get(cobro.clienteId) ?? 0) - leftover));
  }
  return out;
}

async function conSaldoCuentaCorriente(
  items: Omit<ClienteListaItem, "saldoCuentaCorriente" | "saldoVencidoCuentaCorriente">[]
): Promise<ClienteListaItem[]> {
  const ids = items.map((item) => item.id);
  const [saldos, vencidos] = await Promise.all([
    saldosCuentaCorrientePorCliente(ids),
    saldosVencidosCuentaCorrientePorCliente(ids),
  ]);
  return items.map((item) => ({
    ...item,
    saldoCuentaCorriente: saldos.get(item.id) ?? 0,
    saldoVencidoCuentaCorriente: vencidos.get(item.id) ?? 0,
  }));
}

async function saldosVencidosCuentaCorrientePorCliente(
  clienteIds: string[]
): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (clienteIds.length === 0) return out;
  const hoyIso = dateToIsoYmdArgentina(new Date());
  const ventas = await prisma.comprobanteVta.findMany({
    where: {
      clienteId: { in: clienteIds },
      estado: { not: "rechazado" },
      tipoComprobante: { in: [...TIPOS_VENTA_CTA_CTE] },
      // Sin plazo no vence; las ventas pagadas quedan con `dias_vencimiento` null.
      diasVencimiento: { not: null },
    },
    select: {
      clienteId: true,
      fecha: true,
      diasVencimiento: true,
      impTotal: true,
      impCobrado: true,
    },
  });
  for (const row of ventas) {
    if (!row.clienteId) continue;
    const vencido = montoSaldoVencidoVenta({
      saldoPendiente: redondear2(
        Math.max(0, Number(row.impTotal) - Number(row.impCobrado))
      ),
      fechaIso: isoYmdFromPrismaDateOnly(row.fecha),
      diasVencimiento: row.diasVencimiento,
      hoyIso,
    });
    if (vencido <= 0) continue;
    out.set(row.clienteId, redondear2((out.get(row.clienteId) ?? 0) + vencido));
  }
  return out;
}

/** Clientes con SALDO CC > 0, ordenados de mayor a menor saldo. */
export async function listarClientesConSaldoCuentaCorriente(): Promise<
  ServiceResult<ClienteConSaldoCuentaCorriente[]>
> {
  try {
    const items = await listarClientesConProyectos();
    const conSaldo = items.filter((item) => item.saldoCuentaCorriente > 0.009);
    const data = conSaldo
      .map((item) => ({
        id: item.id,
        etiqueta: etiquetaClienteListado(item),
        saldo: item.saldoCuentaCorriente,
        saldoVencido: item.saldoVencidoCuentaCorriente,
      }))
      .sort((a, b) => {
        if (b.saldo !== a.saldo) return b.saldo - a.saldo;
        return a.etiqueta.localeCompare(b.etiqueta, "es");
      });
    return { success: true, data };
  } catch (error) {
    console.error("[clientes][conSaldo]", error);
    return {
      success: false,
      error: prismaErrorMessage(error, "No se pudo listar clientes con saldo."),
    };
  }
}

function prismaErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: string }).code;
    if (code === "P2025") return "El cliente no existe.";
    if (code === "P2003") {
      return "No se puede eliminar: el cliente está asociado a un envío, a un proyecto, a un comprobante, a un cobro o como pintor de otro cliente.";
    }
  }
  return error instanceof Error ? error.message : fallback;
}

async function resolverPintorAsociadoId(input: {
  id?: string;
  esPintor: boolean;
  pintorAsociadoId?: string | null;
}): Promise<ServiceResult<string | null>> {
  if (input.esPintor) {
    return { success: true, data: null };
  }
  const pintorAsociadoId = input.pintorAsociadoId ?? null;
  if (!pintorAsociadoId) {
    return { success: true, data: null };
  }
  if (input.id && pintorAsociadoId === input.id) {
    return { success: false, error: "El cliente no puede asociarse a sí mismo." };
  }
  const pintor = await prisma.cliente.findUnique({
    where: { id: pintorAsociadoId },
    select: { id: true, esPintor: true },
  });
  if (!pintor) {
    return { success: false, error: "El pintor asociado no existe." };
  }
  if (!pintor.esPintor) {
    return { success: false, error: "El pintor asociado debe tener ES PINTOR." };
  }
  return { success: true, data: pintor.id };
}

async function validarCondicionIvaCliente(
  codigo: number | null | undefined,
  codigoPersistido?: number | null
): Promise<ServiceResult<number | null>> {
  if (codigo == null) return { success: true, data: null };
  const row = await prisma.ptoVentasCodArca.findUnique({
    where: { codigo },
    select: { codigo: true, activo: true },
  });
  if (!row) {
    return { success: false, error: "Seleccioná una condición IVA válida." };
  }
  if (!row.activo && row.codigo !== codigoPersistido) {
    return { success: false, error: "Seleccioná una condición IVA válida." };
  }
  return { success: true, data: row.codigo };
}

function normalizarCuitCliente(cuit: string | null | undefined): string | null {
  if (cuit == null || cuit === "") return null;
  return cuit;
}

/**
 * CUIT único entre clientes. Mismo nombre (sin distinguir mayúsculas) solo si el CEL
 * lo diferencia: obligatorio y distinto al de cada homónimo. Valores ya normalizados.
 */
async function validarDuplicadosCliente(input: {
  id?: string;
  nombreCompleto: string;
  cel: string;
  cuit: string | null;
}): Promise<ServiceResult<void>> {
  const excluirPropio = input.id ? { NOT: { id: input.id } } : {};
  if (input.cuit) {
    const mismoCuit = await prisma.cliente.findFirst({
      where: { cuit: input.cuit, ...excluirPropio },
      select: { nombreCompleto: true, cel: true },
    });
    if (mismoCuit) {
      const nombre = normalizarNombreCliente(mismoCuit.nombreCompleto);
      return {
        success: false,
        error: `Ya existe un cliente con ese CUIT: ${nombre || `${ETIQUETA_CLIENTE_SIN_NOMBRE} (${mismoCuit.cel.trim()})`}.`,
      };
    }
  }

  const homonimos = await prisma.cliente.findMany({
    where: {
      nombreCompleto: { equals: input.nombreCompleto, mode: "insensitive" },
      ...excluirPropio,
    },
    select: { cel: true },
  });
  if (homonimos.length === 0) return { success: true, data: undefined };
  const etiqueta = input.nombreCompleto
    ? `un cliente llamado ${input.nombreCompleto}`
    : `un cliente ${ETIQUETA_CLIENTE_SIN_NOMBRE}`;
  if (input.cel === "") {
    return {
      success: false,
      error: `Ya existe ${etiqueta}. Cargá el CEL para diferenciarlo.`,
    };
  }
  if (homonimos.some((h) => normalizarCelCliente(h.cel) === input.cel)) {
    return {
      success: false,
      error: `Ya existe ${etiqueta} con el mismo CEL.`,
    };
  }
  return { success: true, data: undefined };
}

export async function listarClientes(): Promise<ClienteItem[]> {
  try {
    const rows = await prisma.cliente.findMany({
      orderBy: [{ nombreCompleto: "asc" }, { createdAt: "asc" }],
      select,
    });
    return rows.map(mapRow).sort(compararClientesParaListado);
  } catch (e) {
    console.error("[clientes][listar]", e);
    return [];
  }
}

/** Solo `es_pintor = TRUE` (selector PINTOR ASOCIADO fuera del catálogo completo). */
export async function listarPintores(): Promise<ServiceResult<ClienteItem[]>> {
  try {
    const rows = await prisma.cliente.findMany({
      where: { esPintor: true },
      orderBy: [{ nombreCompleto: "asc" }, { createdAt: "asc" }],
      select,
    });
    return { success: true, data: rows.map(mapRow).sort(compararClientesParaListado) };
  } catch (e) {
    console.error("[clientes][listarPintores]", e);
    return { success: false, error: "No se pudieron cargar los pintores." };
  }
}

export async function listarClientesConProyectos(): Promise<ClienteListaItem[]> {
  try {
    const rows = await prisma.cliente.findMany({
      orderBy: [{ nombreCompleto: "asc" }, { createdAt: "asc" }],
      select: {
        ...select,
        direcciones: {
          select: {
            id: true,
            personaId: true,
            nombreProyecto: true,
            direccion: true,
            distrito: true,
            departamento: true,
            urlMaps: true,
            referencia: true,
          },
          orderBy: [
            { nombreProyecto: "asc" },
            { direccion: "asc" },
            { createdAt: "asc" },
          ],
        },
      },
    });
    const items = await conSaldoCuentaCorriente(
      rows.map((row) => ({
        ...mapRow(row),
        proyectos: row.direcciones.map(mapEnviosDireccionItem),
      }))
    );
    return items.sort(compararClientesParaListado);
  } catch (e) {
    console.error("[clientes][listarConProyectos]", e);
    return [];
  }
}

export async function obtenerClienteListaPorId(
  id: string
): Promise<ClienteListaItem | null> {
  try {
    const row = await prisma.cliente.findUnique({
      where: { id },
      select: {
        ...select,
        direcciones: {
          select: {
            id: true,
            personaId: true,
            nombreProyecto: true,
            direccion: true,
            distrito: true,
            departamento: true,
            urlMaps: true,
            referencia: true,
          },
          orderBy: [
            { nombreProyecto: "asc" },
            { direccion: "asc" },
            { createdAt: "asc" },
          ],
        },
      },
    });
    if (!row) return null;
    const [item] = await conSaldoCuentaCorriente([
      {
        ...mapRow(row),
        proyectos: row.direcciones.map(mapEnviosDireccionItem),
      },
    ]);
    return item ?? null;
  } catch (e) {
    console.error("[clientes][obtenerListaPorId]", e);
    return null;
  }
}

/**
 * Typeahead Factura · Crear / Cuenta Corrientes: tokens AND sobre nombre / CEL / CUIT / pintor asociado / `SIN NOMBRE`.
 * Orden: coincidencia en columna CLIENTE primero; luego asociados (u otros matches) A-Z.
 * Incluye clientes con nombre vacío si tienen CEL (trazables al agregar nombre después).
 */
export async function buscarClientesParaFactura(params: {
  q: string;
  take?: number;
}): Promise<ServiceResult<{ items: ClienteListaItem[] }>> {
  const tokens = params.q
    .trim()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) {
    return { success: true, data: { items: [] } };
  }
  const take = Math.min(10, Math.max(1, Math.floor(Number(params.take) || 10)));
  const takePool = Math.min(80, Math.max(take * 8, 40));

  try {
    const where: Prisma.ClienteWhereInput = {
      AND: [
        {
          OR: [
            { nombreCompleto: { not: "" } },
            { AND: [{ nombreCompleto: "" }, { cel: { not: "" } }] },
          ],
        },
        ...tokens.map((t) => {
          const digitos = soloDigitos(t);
          const or: Prisma.ClienteWhereInput[] = [
            { nombreCompleto: { contains: t, mode: "insensitive" } },
            {
              pintorAsociado: {
                nombreCompleto: { contains: t, mode: "insensitive" },
              },
            },
          ];
          if (digitos.length > 0) {
            or.push({ cel: { contains: digitos } });
            or.push({ cuit: { contains: digitos } });
          }
          if (tokenCoincideClienteSinNombre(t)) {
            or.push({ AND: [{ nombreCompleto: "" }, { cel: { not: "" } }] });
          }
          return { OR: or };
        }),
      ],
    };
    const rows = await prisma.cliente.findMany({
      where,
      orderBy: [{ nombreCompleto: "asc" }, { createdAt: "asc" }],
      take: takePool,
      select: {
        ...select,
        direcciones: {
          select: {
            id: true,
            personaId: true,
            nombreProyecto: true,
            direccion: true,
            distrito: true,
            departamento: true,
            urlMaps: true,
            referencia: true,
          },
          orderBy: [
            { nombreProyecto: "asc" },
            { direccion: "asc" },
            { createdAt: "asc" },
          ],
        },
      },
    });
    return {
      success: true,
      data: {
        items: (
          await conSaldoCuentaCorriente(
            rows.map((row) => ({
              ...mapRow(row),
              proyectos: row.direcciones.map(mapEnviosDireccionItem),
            }))
          )
        ).sort(compararClientesTypeaheadFactura(tokens)).slice(0, take),
      },
    };
  } catch (e) {
    console.error("[clientes][buscarFactura]", e);
    return { success: false, error: "No se pudo buscar clientes." };
  }
}

export async function crearCliente(
  input: CrearClienteInput
): Promise<ServiceResult<ClienteGuardadoItem>> {
  try {
    const pintor = await resolverPintorAsociadoId(input);
    if (!pintor.success) return pintor;
    const condicion = await validarCondicionIvaCliente(input.condicionIva ?? null);
    if (!condicion.success) return condicion;
    const nombreCompleto = normalizarNombreCliente(input.nombreCompleto);
    const cel = normalizarCelCliente(input.cel);
    const cuit = normalizarCuitCliente(input.cuit ?? null);
    const duplicado = await validarDuplicadosCliente({ nombreCompleto, cel, cuit });
    if (!duplicado.success) return duplicado;
    const { row, proyectoDomicilioFiscal } = await prisma.$transaction(async (tx) => {
      const creado = await tx.cliente.create({
        data: {
          nombreCompleto,
          cel,
          esPintor: input.esPintor,
          pintorAsociadoId: pintor.data,
          cuit,
          condicionIva: condicion.data,
          ctaCorrientePlazo:
            input.ctaCorrientePlazo ?? CLIENTE_CTA_CORRIENTE_PLAZO_DEFAULT,
          ctaCorrienteMontoMax: input.ctaCorrienteMontoMax ?? null,
          domicilioFiscal: input.domicilioFiscal,
        },
        select,
      });
      const proyecto = await guardarDomicilioFiscalEnProyecto(
        tx,
        creado.id,
        input.domicilioFiscal
      );
      return { row: creado, proyectoDomicilioFiscal: proyecto };
    });
    return { success: true, data: { ...mapRow(row), proyectoDomicilioFiscal } };
  } catch (error) {
    console.error("[clientes][crear]", error);
    return { success: false, error: prismaErrorMessage(error, "No se pudo crear el cliente.") };
  }
}

export async function editarCliente(
  input: EditarClienteInput
): Promise<ServiceResult<ClienteGuardadoItem>> {
  try {
    const usada = await prisma.enviosFinal.findFirst({
      where: input.esPintor ? { clienteFinalId: input.id } : { pintorId: input.id },
      select: { id: true },
    });
    if (usada) {
      return {
        success: false,
        error:
          "No se puede cambiar ES PINTOR: el cliente ya está asociado a un envío con el rol actual.",
      };
    }
    if (!input.esPintor) {
      const asociadoComoPintor = await prisma.cliente.findFirst({
        where: { pintorAsociadoId: input.id },
        select: { id: true },
      });
      if (asociadoComoPintor) {
        return {
          success: false,
          error: "No se puede desmarcar ES PINTOR: hay clientes que lo tienen como pintor asociado.",
        };
      }
    }
    const pintor = await resolverPintorAsociadoId(input);
    if (!pintor.success) return pintor;
    const existente = await prisma.cliente.findUnique({
      where: { id: input.id },
      select: { condicionIva: true, nombreCompleto: true, cel: true, cuit: true },
    });
    if (!existente) {
      return { success: false, error: "El cliente no existe." };
    }
    const nombreNuevo = normalizarNombreCliente(input.nombreCompleto);
    const celNuevo = normalizarCelCliente(input.cel);
    const cuitNuevo =
      input.cuit !== undefined ? normalizarCuitCliente(input.cuit) : existente.cuit;
    const cambiaIdentidad =
      nombreNuevo !== normalizarNombreCliente(existente.nombreCompleto) ||
      celNuevo !== normalizarCelCliente(existente.cel) ||
      cuitNuevo !== existente.cuit;
    if (cambiaIdentidad) {
      const duplicado = await validarDuplicadosCliente({
        id: input.id,
        nombreCompleto: nombreNuevo,
        cel: celNuevo,
        cuit: cuitNuevo,
      });
      if (!duplicado.success) return duplicado;
    }
    const data: {
      nombreCompleto: string;
      cel: string;
      esPintor: boolean;
      pintorAsociadoId: string | null;
      cuit?: string | null;
      condicionIva?: number | null;
      ctaCorrientePlazo?: number | null;
      ctaCorrienteMontoMax?: number | null;
      domicilioFiscal?: string | null;
    } = {
      nombreCompleto: nombreNuevo,
      cel: celNuevo,
      esPintor: input.esPintor,
      pintorAsociadoId: pintor.data,
    };
    if (input.cuit !== undefined) {
      data.cuit = normalizarCuitCliente(input.cuit);
    }
    if (input.condicionIva !== undefined) {
      const condicion = await validarCondicionIvaCliente(
        input.condicionIva,
        existente.condicionIva
      );
      if (!condicion.success) return condicion;
      data.condicionIva = condicion.data;
    }
    if (input.ctaCorrientePlazo !== undefined) {
      data.ctaCorrientePlazo = input.ctaCorrientePlazo;
    }
    if (input.ctaCorrienteMontoMax !== undefined) {
      data.ctaCorrienteMontoMax = input.ctaCorrienteMontoMax;
    }
    const cuitPersistido = data.cuit !== undefined ? data.cuit : existente.cuit;
    if (cuitPersistido == null || cuitPersistido !== existente.cuit) {
      data.domicilioFiscal = input.domicilioFiscal;
    } else if (input.domicilioFiscal) {
      data.domicilioFiscal = input.domicilioFiscal;
    }
    const { row, proyectoDomicilioFiscal } = await prisma.$transaction(async (tx) => {
      const actualizado = await tx.cliente.update({
        where: { id: input.id },
        data,
        select,
      });
      const proyecto = await guardarDomicilioFiscalEnProyecto(
        tx,
        actualizado.id,
        input.domicilioFiscal
      );
      return { row: actualizado, proyectoDomicilioFiscal: proyecto };
    });
    return { success: true, data: { ...mapRow(row), proyectoDomicilioFiscal } };
  } catch (error) {
    console.error("[clientes][editar]", error);
    return { success: false, error: prismaErrorMessage(error, "No se pudo actualizar el cliente.") };
  }
}

export async function eliminarCliente(id: string): Promise<ServiceResult<{ id: string }>> {
  try {
    await prisma.cliente.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (error) {
    console.error("[clientes][eliminar]", error);
    return { success: false, error: prismaErrorMessage(error, "No se pudo eliminar el cliente.") };
  }
}

type LedgerEvento = {
  id: string;
  tipo: CuentaCorrienteMovimientoTipo;
  fechaIso: string;
  createdAtIso: string;
  comprobanteId: string;
  nroComprobante: string;
  detalle: string;
  monto: number;
  saldoComprobante: number;
  sortMs: number;
  tipoOrden: number;
  /** false = fila informativa (p. ej. cobro marcado cuenta corriente); no mueve el saldo. */
  afectaSaldo: boolean;
  cuentaComoPago: boolean;
  ventaVencida?: boolean;
  proyectoId: string | null;
};

function detalleCobroLedger(cobro: {
  pagoNombre: string;
  entidadNombre: string;
  cuotaEtiqueta: string | null;
  metodoNombre?: string | null;
}): string {
  const entidad = cobro.entidadNombre.trim();
  const detalle = entidad
    ? `${cobro.pagoNombre} - ${entidad}`
    : cobro.pagoNombre;
  return [detalle, cobro.cuotaEtiqueta?.trim(), cobro.metodoNombre?.trim()]
    .filter(Boolean)
    .join(" · ");
}

function tipoMovimientoDesdeTipoComprobante(
  tipoComprobante: string
): CuentaCorrienteMovimientoTipo | null {
  if ((TIPOS_VENTA_CTA_CTE as readonly string[]).includes(tipoComprobante)) {
    return "venta";
  }
  if ((TIPOS_NC_CTA_CTE as readonly string[]).includes(tipoComprobante)) {
    return "nota_credito";
  }
  return null;
}

function signoMovimientoCc(tipo: CuentaCorrienteMovimientoTipo): number {
  return tipo === "venta" ? 1 : -1;
}

async function armarLineasProductosCuentaCorriente(
  rows: {
    id: string;
    tipoComprobante: string;
    fecha: Date;
    createdAt: Date;
    proyectoId: string | null;
  }[]
): Promise<CuentaCorrienteProductoLinea[]> {
  const cabeceras = new Map<
    string,
    {
      tipo: CuentaCorrienteProductoLinea["tipo"];
      fechaIso: string;
      createdAtIso: string;
      proyectoId: string | null;
    }
  >();
  for (const row of rows) {
    const tipo = tipoMovimientoDesdeTipoComprobante(row.tipoComprobante);
    if (tipo !== "venta" && tipo !== "nota_credito") continue;
    cabeceras.set(row.id, {
      tipo,
      fechaIso: isoYmdFromPrismaDateOnly(row.fecha),
      createdAtIso: row.createdAt.toISOString(),
      proyectoId: row.proyectoId,
    });
  }
  const ids = [...cabeceras.keys()];
  if (ids.length === 0) return [];

  const items = await prisma.comprobanteVtaItem.findMany({
    where: { comprobanteId: { in: ids } },
    orderBy: [{ comprobanteId: "asc" }, { orden: "asc" }],
    select: {
      id: true,
      comprobanteId: true,
      descripcion: true,
      cantidad: true,
      codTienda: true,
    },
  });
  const codigos = [...new Set(items.map((i) => i.codTienda).filter(Boolean))];
  const tiendaRows =
    codigos.length === 0
      ? []
      : await prisma.prodPropio.findMany({
          where: { codTienda: { in: codigos } },
          select: {
            codTienda: true,
            marcaRelation: { select: { nombre: true } },
            rubroRelation: { select: { nombre: true } },
          },
        });
  const metaPorCod = new Map(
    tiendaRows.map((t) => {
      const marca = (t.marcaRelation?.nombre ?? "").trim();
      const rubro = (t.rubroRelation?.nombre ?? "").trim();
      return [t.codTienda, { marca, rubro }] as const;
    })
  );

  const out: CuentaCorrienteProductoLinea[] = [];
  for (const item of items) {
    const cab = cabeceras.get(item.comprobanteId);
    if (!cab) continue;
    const meta = metaPorCod.get(item.codTienda);
    out.push({
      id: item.id,
      comprobanteId: item.comprobanteId,
      fechaIso: cab.fechaIso,
      createdAtIso: cab.createdAtIso,
      tipo: cab.tipo,
      descripcion: item.descripcion,
      cantidad: Number(item.cantidad),
      marca: meta?.marca ?? "",
      rubro: meta?.rubro ?? "",
      proyectoId: cab.proyectoId,
    });
  }
  out.sort((a, b) => {
    if (a.fechaIso !== b.fechaIso) return a.fechaIso < b.fechaIso ? -1 : 1;
    if (a.createdAtIso !== b.createdAtIso) {
      return a.createdAtIso < b.createdAtIso ? -1 : 1;
    }
    if (a.tipo !== b.tipo) return a.tipo === "venta" ? -1 : 1;
    return a.descripcion.localeCompare(b.descripcion, "es-AR");
  });
  return out;
}

/** Ventas/NC del cliente: FK, CUIT del receptor o mismo nombre (incl. CONSUMIDOR FINAL). */
export function whereComprobantesCuentaCorriente(
  cliente: ClienteListaItem
): Prisma.ComprobanteVtaWhereInput {
  const or: Prisma.ComprobanteVtaWhereInput[] = [{ clienteId: cliente.id }];
  const cuit = soloDigitos(cliente.cuit ?? "");
  if (cuit.length > 0) {
    or.push({ receptorDocNro: cuit });
    const cuitRaw = cliente.cuit?.trim();
    if (cuitRaw && cuitRaw !== cuit) {
      or.push({ receptorDocNro: cuitRaw });
    }
  }
  const nombres = new Set<string>();
  const nombreCatalogo = normalizarNombreCliente(cliente.nombreCompleto);
  if (nombreCatalogo) nombres.add(nombreCatalogo);
  const etiqueta = etiquetaClienteListado(cliente).trim();
  if (etiqueta) nombres.add(etiqueta);
  if (
    nombreCatalogo === FACTURA_CLIENTE_CONSUMIDOR_FINAL ||
    etiqueta.toLocaleUpperCase("es-AR") === FACTURA_CLIENTE_CONSUMIDOR_FINAL
  ) {
    nombres.add(FACTURA_CLIENTE_CONSUMIDOR_FINAL);
  }
  for (const nombre of nombres) {
    or.push({
      receptorNombre: { equals: nombre, mode: "insensitive" },
    });
  }
  return { OR: or };
}

/**
 * Historial de cuenta corriente: VENTA, NOTA CRÉDITO y COBRO.
 * Comprobantes por `cliente_id`, CUIT o `receptor_nombre`. Cobros: todas las
 * movimientos de `tesoreria_movimientos` (COBRO / imputación NC) de esas ventas.
 * `saldoCc` se acumula de más antiguo a más reciente y el array se invierte
 * (más reciente primero) para la tabla.
 */
export async function obtenerCuentaCorrienteCliente(
  clienteId: string
): Promise<ServiceResult<CuentaCorrienteClienteDatos>> {
  try {
    const cliente = await obtenerClienteListaPorId(clienteId);
    if (!cliente) {
      return { success: false, error: "El cliente no existe." };
    }

    const alcancePintor = await alcancePintorDeCliente(cliente);
    const tiposLedger = [...TIPOS_VENTA_CTA_CTE, ...TIPOS_NC_CTA_CTE];
    const rows = await prisma.comprobanteVta.findMany({
      where: {
        AND: [
          whereComprobantesCuentaCorriente(cliente),
          {
            estado: { not: "rechazado" },
            tipoComprobante: { in: tiposLedger },
          },
        ],
      },
      select: {
        id: true,
        tipoComprobante: true,
        fecha: true,
        createdAt: true,
        ptoVenta: true,
        cbteNro: true,
        impTotal: true,
        impCobrado: true,
        diasVencimiento: true,
        proyectoId: true,
      },
    });

    const idsVenta = rows
      .filter((row) => tipoMovimientoDesdeTipoComprobante(row.tipoComprobante) === "venta")
      .map((row) => row.id);
    const idsNc = rows
      .filter(
        (row) =>
          tipoMovimientoDesdeTipoComprobante(row.tipoComprobante) ===
          "nota_credito"
      )
      .map((row) => row.id);
    const [cobrosPorComprobante, cobrosCliente, usadoNcPorId] = await Promise.all([
      listarCobrosDeComprobantes(idsVenta),
      prisma.clienteCobro.findMany({
        where: { clienteId: cliente.id },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          pagoNombre: true,
          entidadNombre: true,
          cuotaEtiqueta: true,
          metodoNombre: true,
          montoCents: true,
          createdAt: true,
          imputaciones: {
            where: { comprobanteId: { not: null } },
            select: { monto: true },
          },
        },
      }),
      usadoImputadoNcPesosPorIds(idsNc),
    ]);

    const eventos: LedgerEvento[] = [];
    const hoyIso = dateToIsoYmdArgentina(new Date());
    for (const row of rows) {
      const tipo = tipoMovimientoDesdeTipoComprobante(row.tipoComprobante);
      if (!tipo) continue;
      const nroComprobante = formatoNroComprobante(row.ptoVenta, row.cbteNro);
      const fechaIso = isoYmdFromPrismaDateOnly(row.fecha);
      const proyectoId = row.proyectoId;
      const impTotal = redondear2(Number(row.impTotal));
      const impCobrado = redondear2(Number(row.impCobrado));
      const saldoComprobante =
        tipo === "venta"
          ? redondear2(Math.max(0, impTotal - impCobrado))
          : redondear2(
              Math.max(
                0,
                impTotal - impCobrado - (usadoNcPorId.get(row.id) ?? 0)
              )
            );
      eventos.push({
        id: row.id,
        tipo,
        fechaIso,
        createdAtIso: row.createdAt.toISOString(),
        comprobanteId: row.id,
        nroComprobante,
        detalle: nroComprobante,
        monto: impTotal,
        saldoComprobante,
        sortMs: row.createdAt.getTime(),
        tipoOrden: tipo === "venta" ? 0 : 2,
        afectaSaldo: true,
        cuentaComoPago: false,
        ventaVencida:
          tipo === "venta"
            ? montoSaldoVencidoVenta({
                saldoPendiente: saldoComprobante,
                fechaIso,
                diasVencimiento: row.diasVencimiento,
                hoyIso,
              }) > 0
            : undefined,
        proyectoId,
      });
      if (tipo !== "venta") continue;

      const cobrosDeVenta = (cobrosPorComprobante.get(row.id) ?? []).filter(
        (c) => c.montoCents > 0 && c.clienteCobroId == null
      );
      for (const cobro of cobrosDeVenta) {
        const esNcCobro = cobro.notaCreditoId != null;
        eventos.push({
          id: cobro.id,
          tipo: "cobro",
          fechaIso: dateToIsoYmdArgentina(cobro.createdAt),
          createdAtIso: cobro.createdAt.toISOString(),
          comprobanteId: row.id,
          nroComprobante,
          detalle: detalleCobroLedger(cobro),
          monto: redondear2(cobro.montoCents / 100),
          saldoComprobante: 0,
          sortMs: cobro.createdAt.getTime(),
          tipoOrden: 1,
          afectaSaldo: !cobro.esCuentaCorriente && !esNcCobro,
          cuentaComoPago: !cobro.esCuentaCorriente,
          proyectoId,
        });
      }
      const cobradoFilas = redondear2(
        (cobrosPorComprobante.get(row.id) ?? [])
          .filter((c) => c.montoCents > 0 && !c.esCuentaCorriente)
          .reduce((acc, c) => acc + c.montoCents / 100, 0)
      );
      const restoCobrado = redondear2(impCobrado - cobradoFilas);
      if (restoCobrado > 0.009) {
        eventos.push({
          id: `imp-cobrado-${row.id}`,
          tipo: "cobro",
          fechaIso,
          createdAtIso: row.createdAt.toISOString(),
          comprobanteId: row.id,
          nroComprobante,
          detalle: nroComprobante,
          monto: restoCobrado,
          saldoComprobante: 0,
          sortMs: row.createdAt.getTime() + 1,
          tipoOrden: 1,
          afectaSaldo: true,
          cuentaComoPago: true,
          proyectoId,
        });
      }
    }

    for (const cobro of cobrosCliente) {
      if (cobro.montoCents <= 0) continue;
      eventos.push({
        id: cobro.id,
        tipo: "cobro",
        fechaIso: dateToIsoYmdArgentina(cobro.createdAt),
        createdAtIso: cobro.createdAt.toISOString(),
        comprobanteId: "",
        nroComprobante: "",
        detalle: detalleCobroLedger(cobro),
        monto: redondear2(cobro.montoCents / 100),
        saldoComprobante: leftoverClienteCobroDesdeMovimientos(
          cobro.montoCents,
          cobro.imputaciones
        ),
        sortMs: cobro.createdAt.getTime(),
        tipoOrden: 1,
        afectaSaldo: true,
        cuentaComoPago: true,
        proyectoId: null,
      });
    }

    eventos.sort((a, b) => {
      if (a.fechaIso !== b.fechaIso) return a.fechaIso < b.fechaIso ? -1 : 1;
      if (a.sortMs !== b.sortMs) return a.sortMs - b.sortMs;
      if (a.tipoOrden !== b.tipoOrden) return a.tipoOrden - b.tipoOrden;
      return a.id < b.id ? -1 : 1;
    });

    const productos = await armarLineasProductosCuentaCorriente(rows);

    let saldo = 0;
    const movimientos: CuentaCorrienteClienteMovimiento[] = eventos.map((ev) => {
      if (ev.afectaSaldo) {
        saldo = redondear2(saldo + signoMovimientoCc(ev.tipo) * ev.monto);
      }
      return {
        id: ev.id,
        tipo: ev.tipo,
        fechaIso: ev.fechaIso,
        createdAtIso: ev.createdAtIso,
        comprobanteId: ev.comprobanteId,
        nroComprobante: ev.nroComprobante,
        detalle: ev.detalle,
        monto: ev.monto,
        saldoComprobante: ev.saldoComprobante,
        saldoCc: saldo,
        afectaSaldo: ev.afectaSaldo,
        cuentaComoPago: ev.cuentaComoPago,
        ventaVencida: ev.ventaVencida,
        proyectoId: ev.proyectoId,
      };
    });
    movimientos.reverse();

    return {
      success: true,
      data: { cliente, movimientos, productos, alcancePintor },
    };
  } catch (error) {
    console.error("[clientes][cuentaCorriente]", error);
    return {
      success: false,
      error: prismaErrorMessage(error, "No se pudo cargar la cuenta corriente."),
    };
  }
}

function nuevoTokenCuentaCorriente(): string {
  return randomBytes(32).toString("base64url").slice(0, CUENTA_CORRIENTE_TOKEN_MAX);
}

async function listarClientesAlcancePorTitular(
  titular: ClienteListaItem
): Promise<ClienteListaItem[]> {
  if (!titular.esPintor) return [titular];
  const asociados = await prisma.cliente.findMany({
    where: { pintorAsociadoId: titular.id },
    select: { id: true },
  });
  const filas: ClienteListaItem[] = [titular];
  for (const row of asociados) {
    const item = await obtenerClienteListaPorId(row.id);
    if (item) filas.push(item);
  }
  return filas;
}

async function resolverTitularPorToken(
  token: string
): Promise<ServiceResult<ClienteListaItem>> {
  const row = await prisma.cliente.findUnique({
    where: { tokenCuentaCorriente: token },
    select: { id: true },
  });
  if (!row) {
    return { success: false, error: "El link no es válido." };
  }
  const titular = await obtenerClienteListaPorId(row.id);
  if (!titular) {
    return { success: false, error: "El link no es válido." };
  }
  return { success: true, data: titular };
}

function sesionDesdeAlcance(
  titular: ClienteListaItem,
  alcance: readonly ClienteListaItem[]
): CuentaCorrientePublicaSesion {
  const titularCuenta = {
    id: titular.id,
    etiqueta: etiquetaClienteListado(titular),
  };
  const resto = alcance
    .filter((c) => c.id !== titular.id)
    .map((c) => ({
      id: c.id,
      etiqueta: etiquetaClienteListado(c),
    }))
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));
  return {
    titularId: titular.id,
    cuentas: [titularCuenta, ...resto],
  };
}

/**
 * Pintor primero y asociados A-Z. Null si no es pintor o no tiene asociados.
 * El nombre del pintor queda en la lista para volver a sus proyectos.
 */
async function alcancePintorDeCliente(
  titular: ClienteListaItem
): Promise<CuentaCorrienteAlcancePintor[] | null> {
  if (!titular.esPintor) return null;
  const asociados = await prisma.cliente.findMany({
    where: { pintorAsociadoId: titular.id },
    select: {
      id: true,
      nombreCompleto: true,
      cel: true,
      esPintor: true,
    },
    orderBy: [{ nombreCompleto: "asc" }, { id: "asc" }],
  });
  if (asociados.length === 0) return null;
  const resto = asociados
    .map((row) => ({
      id: row.id,
      etiqueta: etiquetaClienteListado(row),
    }))
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));
  return [
    { id: titular.id, etiqueta: etiquetaClienteListado(titular) },
    ...resto,
  ];
}

export async function obtenerOCrearTokenCuentaCorriente(
  clienteId: string
): Promise<ServiceResult<{ token: string }>> {
  try {
    const existente = await prisma.cliente.findUnique({
      where: { id: clienteId },
      select: { id: true, tokenCuentaCorriente: true },
    });
    if (!existente) {
      return { success: false, error: "El cliente no existe." };
    }
    if (existente.tokenCuentaCorriente) {
      return { success: true, data: { token: existente.tokenCuentaCorriente } };
    }
    for (let i = 0; i < 5; i += 1) {
      const token = nuevoTokenCuentaCorriente();
      try {
        await prisma.cliente.update({
          where: { id: clienteId },
          data: { tokenCuentaCorriente: token },
        });
        return { success: true, data: { token } };
      } catch (error) {
        console.error("[clientes][tokenCuentaCorriente][retry]", error);
      }
    }
    return { success: false, error: "No se pudo generar el link." };
  } catch (error) {
    console.error("[clientes][tokenCuentaCorriente]", error);
    return {
      success: false,
      error: prismaErrorMessage(error, "No se pudo generar el link."),
    };
  }
}

export async function resolverSesionCuentaCorrientePublica(
  token: string
): Promise<ServiceResult<CuentaCorrientePublicaSesion>> {
  try {
    const titularRes = await resolverTitularPorToken(token);
    if (!titularRes.success) return titularRes;
    const alcance = await listarClientesAlcancePorTitular(titularRes.data);
    return { success: true, data: sesionDesdeAlcance(titularRes.data, alcance) };
  } catch (error) {
    console.error("[clientes][cuentaCorrientePublica]", error);
    return {
      success: false,
      error: prismaErrorMessage(error, "El link no es válido."),
    };
  }
}

export async function obtenerCuentaCorrientePublica(
  token: string,
  clienteId: string
): Promise<ServiceResult<CuentaCorrienteClienteDatos>> {
  try {
    const titularRes = await resolverTitularPorToken(token);
    if (!titularRes.success) return titularRes;
    const alcance = await listarClientesAlcancePorTitular(titularRes.data);
    if (!alcance.some((c) => c.id === clienteId)) {
      return { success: false, error: "No se pudo cargar la cuenta corriente." };
    }
    return obtenerCuentaCorrienteCliente(clienteId);
  } catch (error) {
    console.error("[clientes][cuentaCorrientePublica][ledger]", error);
    return {
      success: false,
      error: prismaErrorMessage(error, "No se pudo cargar la cuenta corriente."),
    };
  }
}

export async function assertComprobanteCuentaCorrientePublica(
  token: string,
  comprobanteId: string
): Promise<ServiceResult<void>> {
  try {
    const titularRes = await resolverTitularPorToken(token);
    if (!titularRes.success) return titularRes;
    const alcance = await listarClientesAlcancePorTitular(titularRes.data);
    const or = alcance.flatMap((c) => {
      const w = whereComprobantesCuentaCorriente(c);
      return Array.isArray(w.OR) ? w.OR : [];
    });
    const row = await prisma.comprobanteVta.findFirst({
      where: { id: comprobanteId, OR: or },
      select: { id: true },
    });
    if (!row) {
      return { success: false, error: "No se pudo leer el comprobante." };
    }
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[clientes][cuentaCorrientePublica][comprobante]", error);
    return {
      success: false,
      error: prismaErrorMessage(error, "No se pudo leer el comprobante."),
    };
  }
}

export async function assertCobroCuentaCorrientePublica(
  token: string,
  cobroId: string
): Promise<ServiceResult<void>> {
  try {
    const cobroVta = await prisma.tesoreriaMovimiento.findFirst({
      where: {
        id: cobroId,
        comprobanteId: { not: null },
        catMovimiento: { in: ["COBRO", "NOTA_CREDITO"] },
      },
      select: { comprobanteId: true },
    });
    if (cobroVta?.comprobanteId) {
      return assertComprobanteCuentaCorrientePublica(token, cobroVta.comprobanteId);
    }
    const cobroCliente = await prisma.clienteCobro.findUnique({
      where: { id: cobroId },
      select: { clienteId: true },
    });
    if (!cobroCliente) {
      return { success: false, error: "No se pudo leer el cobro." };
    }
    const titularRes = await resolverTitularPorToken(token);
    if (!titularRes.success) return titularRes;
    const alcance = await listarClientesAlcancePorTitular(titularRes.data);
    if (!alcance.some((c) => c.id === cobroCliente.clienteId)) {
      return { success: false, error: "No se pudo leer el cobro." };
    }
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[clientes][cuentaCorrientePublica][cobro]", error);
    return {
      success: false,
      error: prismaErrorMessage(error, "No se pudo leer el cobro."),
    };
  }
}
