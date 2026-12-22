/**
 * Generación de PDF de comprobante (Factura · Crear) con jsPDF.
 * Cliente o servidor; sin persistencia.
 *
 * Bloques: ENCABEZADO fijo (logo 40 % | letra 20 % | datos empresa 40 %, los tres al borde superior) → CLIENTE → DETALLE → TOTAL.
 */

import { jsPDF } from "jspdf";
import { VWTEXT_BOLD_BASE64, VWTEXT_REGULAR_BASE64 } from "@/lib/vwTextPdfFuente";
import { descripcionConCodColor } from "@/lib/codColorTintometrico";
import {
  esFacturaTipoFiscal,
  esFacturaTipoVenta,
  type FormatoPresupuesto,
  FACTURA_CLIENTE_CONSUMIDOR_FINAL,
  porcentajeDescuentoGlobal,
  porcentajeDescuentoLinea,
  pxConDescuento,
  resumenTotalesFactura,
  totalLineaConDescuento,
  type FacturaDescuentoEstado,
  type FacturaLineaLocal,
  type FacturaTipo,
} from "@/lib/factura";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import { fmtCantidad, fmtPorcentajeTabla, fmtPrecio } from "@/lib/format";
import {
  formatoCuitPdf,
  type FacturaComprobantePdfEmisor,
  type FacturaComprobantePdfFiscal,
} from "@/lib/facturaComprobantePdfEmisor";
import {
  LEYENDA_A_CONSUMIDOR_FINAL,
  LEYENDA_TRANSPARENCIA_FISCAL,
} from "@/lib/facturaFiscal";
import {
  INSTAGRAM_COMPROBANTE,
  type FacturaComprobantePdfRedes,
  type SucursalPiePdf,
} from "@/lib/facturaComprobantePdfRedes";
import type { LineaFormaPagoPdf } from "@/lib/facturaFormasPagoPdf";

const MARGIN = 14;
/** Recuadro de contacto (Instagram / WhatsApp / sucursal), en mm. */
const PIE_CONTACTO_ALTO = 30;
const PRIMARY = { r: 0, g: 114, b: 187 };
/** Azul suave ya usado en guías (Balance mensual: `#A9D6F1`). */
const PRIMARY_SOFT = { r: 169, g: 214, b: 241 };
const INK = { r: 17, g: 17, b: 17 };

export type { FacturaComprobantePdfEmisor } from "@/lib/facturaComprobantePdfEmisor";
export {
  emisorPdfDesdePtoVta,
  formatoCuitPdf,
} from "@/lib/facturaComprobantePdfEmisor";

export type FacturaComprobantePdfLogo = {
  dataUrl: string;
  naturalW: number;
  naturalH: number;
};

export type FacturaComprobantePdfInput = {
  tipo: FacturaTipo;
  fechaIso: string;
  cliente: string;
  /** CUIT del receptor; se imprime solo si el tipo es fiscal. */
  clienteCuit?: string | null;
  /** Descripción ARCA MAYÚSCULAS; se imprime solo si el tipo es fiscal. */
  clienteCondicionIva?: string | null;
  /** Nombre de proyecto; `null` = no imprimir (un solo proyecto o ninguno). */
  proyectoNombre?: string | null;
  nroComprobante: string;
  comentarios: string;
  lineas: FacturaLineaLocal[];
  descuento: FacturaDescuentoEstado | null;
  cae?: string | null;
  caeVtoIso?: string | null;
  letra?: string | null;
  emisor?: FacturaComprobantePdfEmisor | null;
  logo?: FacturaComprobantePdfLogo | null;
  /** Presente solo si ARCA autorizó el comprobante. */
  fiscal?: FacturaComprobantePdfFiscal | null;
  /** `sucursales.whatsapp` de la sucursal del comprobante. */
  whatsapp?: string | null;
  /** Dirección, Maps y horario de esa sucursal. El QR lo arma el cliente. */
  sucursalPie?: SucursalPiePdf | null;
  /** QR de Instagram y WhatsApp. Lo arma el cliente antes de dibujar. */
  redes?: FacturaComprobantePdfRedes | null;
  /**
   * Líneas de «DESCUENTO VÁLIDO ABONANDO CON» del % aplicado.
   * Presupuesto y comprobante de venta. La reimpresión usa este texto.
   */
  formasPagoDescuento?: string | null;
  /** Presupuesto: formas de pago debajo de la tabla de ítems. */
  formasPagoPresupuesto?: LineaFormaPagoPdf[] | null;
  /** Presupuesto con el interruptor apagado: no imprime formas de pago. */
  ocultarFormasPago?: boolean;
  /**
   * Presupuesto `opciones`: encabezado de columnas una vez, luego cada ítem
   * como OPCIÓN N con sus formas de pago (el cliente elige una).
   * `clasico` es la tabla única.
   */
  formatoPresupuesto?: FormatoPresupuesto;
  /**
   * Venta sin descuento: estado de cobro en el hueco izquierdo del pie.
   * Si hay descuento, ese hueco lo ocupa «DESCUENTO VÁLIDO ABONANDO CON».
   */
  estadoCobro?: EstadoCobroComprobantePdf | null;
};

/** Cómo se cobró la venta, para el recuadro del PDF. */
export type EstadoCobroComprobantePdf =
  | { clase: "total"; formaPago: string }
  | { clase: "parcial"; pendiente: number; formasAceptadas: string }
  | { clase: "impago"; formasAceptadas: string };

/** Bloque FORMAS DE PAGO, debajo de la tabla del presupuesto: grilla de 3 columnas. */
const FORMAS_TITULO_H = 7;
const FORMAS_FONT_TITULO = 7.8;
const FORMAS_COLS = 3;
const FORMAS_PAD_X = 1.8;
const FORMAS_PAD_Y = 2;
/** Aire entre el borde superior de la celda y el título. */
const FORMAS_MARGEN_TITULO = 4;
const FORMAS_TITULO_CONTACTO = "DATOS DE CONTACTO";

type FilaCajaFormasPago = { pct: string; texto: string; centrada: boolean; inicio: boolean };

type GrupoCajaFormas = { pct: string; centrada: boolean; textos: string[] };

function filasCajaFormasPago(lineas: readonly LineaFormaPagoPdf[]): {
  titulo: string;
  filas: FilaCajaFormasPago[];
} {
  let titulo = "FORMAS DE PAGO";
  const filas: FilaCajaFormasPago[] = [];
  for (const linea of lineas) {
    if (linea.tipo === "titulo" && linea.texto.trim()) {
      titulo = linea.texto.trim();
    } else if (linea.tipo === "grupo") {
      filas.push({ pct: linea.pct.trim(), texto: linea.texto.trim(), centrada: false, inicio: true });
    } else if (linea.tipo === "simple") {
      const texto = linea.texto.replace(/^&\s*/, "").trim();
      if (texto) filas.push({ pct: "", texto, centrada: true, inicio: true });
    } else if (linea.tipo === "grupoSigue" || linea.tipo === "indentada") {
      const texto = linea.texto.replace(/^&\s*/, "").trim();
      if (texto) filas.push({ pct: "", texto, centrada: false, inicio: false });
    }
  }
  return { titulo, filas };
}

function gruposCajaFormasPago(filas: readonly FilaCajaFormasPago[]): GrupoCajaFormas[] {
  const grupos: GrupoCajaFormas[] = [];
  for (const fila of filas) {
    if (fila.inicio || grupos.length === 0) {
      grupos.push({
        pct: fila.pct,
        centrada: fila.centrada,
        textos: fila.texto ? [fila.texto] : [],
      });
      continue;
    }
    const actual = grupos[grupos.length - 1];
    if (actual && fila.texto) actual.textos.push(fila.texto);
  }
  return grupos;
}

function pctGrupoCaja(grupo: GrupoCajaFormas): number | null {
  const n = Number.parseInt(grupo.pct, 10);
  return grupo.pct.length > 0 && Number.isFinite(n) ? n : null;
}

/** Mayor % primero. Sin % (sin descuento) al final. */
function ordenarGruposCajaFormasPago(grupos: readonly GrupoCajaFormas[]): GrupoCajaFormas[] {
  return grupos
    .map((grupo, indice) => ({ grupo, indice }))
    .sort((a, b) => {
      const pa = pctGrupoCaja(a.grupo);
      const pb = pctGrupoCaja(b.grupo);
      if (pa == null && pb == null) return a.indice - b.indice;
      if (pa == null) return 1;
      if (pb == null) return -1;
      if (pa !== pb) return pb - pa;
      return a.indice - b.indice;
    })
    .map((item) => item.grupo);
}

function dibujarCabezalPie(doc: jsPDF, y: number, contentWidth: number, titulo: string): void {
  doc.setFillColor(PRIMARY.r, PRIMARY.g, PRIMARY.b);
  doc.rect(MARGIN, y, contentWidth, FORMAS_TITULO_H, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(FORMAS_FONT_TITULO);
  const cap = FORMAS_FONT_TITULO * 0.352778 * 0.72;
  doc.text(titulo, MARGIN + contentWidth / 2, y + FORMAS_TITULO_H / 2 + cap / 2, { align: "center" });
}

/** Peso entero. Si quedan centavos, el peso de arriba. */
function pesosFormaPagoPdf(n: number): string {
  const centavos = Math.round(n * 100) / 100;
  const entero = Math.ceil(centavos - 1e-6);
  return `$${fmtPrecio(entero)}`;
}

function cuotaDeLineaFormaPago(texto: string): number | null {
  const match = /(\d+)\s*cuotas?\b/i.exec(texto);
  const n = match ? Number.parseInt(match[1] ?? "", 10) : Number.NaN;
  return Number.isFinite(n) && n > 1 ? n : null;
}

type TrazoCeldaFormaPago = { texto: string; font: "bold" | "normal"; size: number };

type LineaCeldaFormaPago = { trazos: readonly TrazoCeldaFormaPago[] };

function sizeLineaCeldaFormaPago(linea: LineaCeldaFormaPago): number {
  return linea.trazos.reduce((max, trazo) => Math.max(max, trazo.size), 0);
}

function lineaCeldaFormaPago(
  texto: string,
  font: "bold" | "normal",
  size: number
): LineaCeldaFormaPago {
  return { trazos: [{ texto, font, size }] };
}

function pasoCeldaFormaPago(size: number, compacto = false): number {
  return compacto ? Math.max(2.7, size * 0.36) : Math.max(3.15, size * 0.42);
}

function partirCeldaFormaPago(
  doc: jsPDF,
  texto: string,
  font: "bold" | "normal",
  size: number,
  ancho: number
): LineaCeldaFormaPago[] {
  doc.setFont("VWText", font);
  doc.setFontSize(size);
  const partes = doc.splitTextToSize(texto, ancho) as string[];
  const lineas = partes.length > 0 ? partes : [texto];
  return lineas.map((parte) => lineaCeldaFormaPago(parte, font, size));
}

type CeldaFormasPago = {
  titulo: LineaCeldaFormaPago[];
  /** Formas de pago, o las líneas de cuotas. */
  cuerpo: LineaCeldaFormaPago[];
  /** Total con descuento. Vacío en CUOTAS SIN INTERÉS. */
  pie: LineaCeldaFormaPago[];
};

const FORMAS_TITULO_SIZE = 11;

/** Una celda: título, y debajo formas de pago + total, o las cuotas. */
function armarCeldaFormaPago(
  doc: jsPDF,
  grupo: GrupoCajaFormas,
  totalLista: number,
  ancho: number
): CeldaFormasPago {
  const pct = pctGrupoCaja(grupo);
  if (pct != null) {
    const medios = grupo.textos.filter((texto) => texto.length > 0).join(" / ");
    return {
      titulo: partirCeldaFormaPago(doc, `${pct}% Descuento`, "bold", FORMAS_TITULO_SIZE, ancho),
      cuerpo: medios ? partirCeldaFormaPago(doc, medios, "bold", 7.4, ancho) : [],
      pie: [lineaCeldaFormaPago(pesosFormaPagoPdf(totalLista * (1 - pct / 100)), "bold", 11)],
    };
  }
  const cuerpo: LineaCeldaFormaPago[] = [];
  for (const texto of grupo.textos) {
    if (!texto) continue;
    const cuota = cuotaDeLineaFormaPago(texto);
    if (cuota == null) {
      cuerpo.push(...partirCeldaFormaPago(doc, texto, "bold", 8, ancho));
      continue;
    }
    const detalle = `${cuota === 1 ? "Cuota" : "Cuotas"} de ${pesosFormaPagoPdf(totalLista / cuota)}`;
    const numero = String(cuota);
    doc.setFont("VWText", "bold");
    doc.setFontSize(13);
    const anchoNumero = doc.getTextWidth(numero);
    let sizeDetalle = 8;
    while (sizeDetalle > 6.4) {
      doc.setFontSize(sizeDetalle);
      if (anchoNumero + 1.3 + doc.getTextWidth(detalle) <= ancho) break;
      sizeDetalle -= 0.3;
    }
    cuerpo.push({
      trazos: [
        { texto: numero, font: "bold", size: 13 },
        { texto: detalle, font: "bold", size: sizeDetalle },
      ],
    });
  }
  return {
    titulo: partirCeldaFormaPago(doc, "Cuotas Sin Interés", "bold", FORMAS_TITULO_SIZE, ancho),
    cuerpo,
    pie: [],
  };
}

function altoLineasCeldaFormaPago(
  lineas: readonly LineaCeldaFormaPago[],
  compacto = false
): number {
  return lineas.reduce(
    (suma, linea) => suma + pasoCeldaFormaPago(sizeLineaCeldaFormaPago(linea), compacto),
    0
  );
}

type BandasCeldaFormaPago = { titulo: number; medios: number; pie: number; alto: number };

/** La fila comparte la altura de cada banda para que los títulos, las formas y los totales coincidan. */
function bandasFilaFormasPago(
  fila: readonly CeldaFormasPago[],
  compacto = false
): BandasCeldaFormaPago {
  const altoTitulo = Math.max(
    ...fila.map((celda) => altoLineasCeldaFormaPago(celda.titulo, compacto)),
    4
  );
  const descuentos = fila.filter((celda) => celda.pie.length > 0);
  const cuotas = fila.filter((celda) => celda.pie.length === 0);
  const altoMedios =
    descuentos.length > 0
      ? Math.max(...descuentos.map((celda) => altoLineasCeldaFormaPago(celda.cuerpo, compacto)))
      : 0;
  const altoPie =
    descuentos.length > 0
      ? Math.max(...descuentos.map((celda) => altoLineasCeldaFormaPago(celda.pie, compacto)))
      : 0;
  const altoCuotas =
    cuotas.length > 0
      ? Math.max(...cuotas.map((celda) => altoLineasCeldaFormaPago(celda.cuerpo, compacto)))
      : 0;
  let medios = altoMedios;
  let pie = altoPie;
  if (medios + pie < altoCuotas) {
    if (descuentos.length === 0) {
      medios = altoCuotas;
      pie = 0;
    } else {
      medios = altoCuotas - pie;
    }
  }
  const bandaTitulo = altoTitulo + (compacto ? 0.6 : 1.4);
  const bandaMedios = medios + (medios > 0 ? (compacto ? 0.6 : 1.6) : 0);
  const bandaPie = pie + (pie > 0 ? (compacto ? 0.4 : 1.2) : 0);
  const margenTitulo = compacto ? 1.6 : FORMAS_MARGEN_TITULO;
  const padInferior = compacto ? 0.5 : FORMAS_PAD_Y / 2;
  return {
    titulo: bandaTitulo,
    medios: bandaMedios,
    pie: bandaPie,
    alto: bandaTitulo + bandaMedios + bandaPie + margenTitulo + padInferior,
  };
}

/** Un trazo se centra. Varios trazos comparten la línea y la base, con el número más grande. */
function dibujarLineaCeldaFormaPago(
  doc: jsPDF,
  linea: LineaCeldaFormaPago,
  centroX: number,
  yTexto: number
): void {
  const trazos = linea.trazos;
  const primero = trazos[0];
  if (!primero) return;
  if (trazos.length === 1) {
    doc.setFont("VWText", primero.font);
    doc.setFontSize(primero.size);
    doc.text(primero.texto, centroX, yTexto, { align: "center" });
    return;
  }
  const gap = 1.3;
  const anchos = trazos.map((trazo) => {
    doc.setFont("VWText", trazo.font);
    doc.setFontSize(trazo.size);
    return doc.getTextWidth(trazo.texto);
  });
  const total = anchos.reduce((suma, ancho) => suma + ancho, 0) + gap * (trazos.length - 1);
  let x = centroX - total / 2;
  trazos.forEach((trazo, indice) => {
    doc.setFont("VWText", trazo.font);
    doc.setFontSize(trazo.size);
    doc.text(trazo.texto, x, yTexto);
    x += (anchos[indice] ?? 0) + gap;
  });
}

/**
 * FORMAS DE PAGO debajo de la tabla, en filas de 3 columnas.
 * El total a precio de lista queda en el pie de la tabla.
 * `compacto`: presupuesto OPCIONES; sin título FORMAS DE PAGO, con menos aire
 * y solo la línea inferior, que separa una opción de la siguiente.
 */
function dibujarBloqueFormasPago(
  doc: jsPDF,
  lineas: readonly LineaFormaPagoPdf[],
  y0: number,
  contentWidth: number,
  totalLista: number,
  yMax: number,
  compacto = false,
  alNuevaPagina?: () => number
): number {
  const { filas } = filasCajaFormasPago(lineas);
  const grupos = ordenarGruposCajaFormasPago(gruposCajaFormasPago(filas));
  if (grupos.length === 0) return y0;

  const colSlot = contentWidth / FORMAS_COLS;
  const anchoTexto = Math.max(8, colSlot - FORMAS_PAD_X * 2);
  const celdas = grupos.map((grupo) => armarCeldaFormaPago(doc, grupo, totalLista, anchoTexto));
  const margenTitulo = compacto ? 1.6 : FORMAS_MARGEN_TITULO;
  const altoCabezal = compacto ? 0 : FORMAS_TITULO_H;

  let y = y0 + (compacto ? 1.2 : 3);
  let indice = 0;

  function cerrarCaja(yTop: number, yBottom: number, cortes: readonly number[]) {
    doc.setDrawColor(PRIMARY.r, PRIMARY.g, PRIMARY.b);
    if (compacto) {
      doc.setLineWidth(0.35);
      doc.line(MARGIN, yBottom, MARGIN + contentWidth, yBottom);
      return;
    }
    doc.setLineWidth(0.35);
    doc.rect(MARGIN, yTop, contentWidth, yBottom - yTop);
    doc.setLineWidth(0.2);
    for (const corte of cortes) {
      doc.line(MARGIN, corte, MARGIN + contentWidth, corte);
    }
    const yLineas = yTop + altoCabezal;
    for (let columna = 1; columna < FORMAS_COLS; columna += 1) {
      const x = MARGIN + columna * colSlot;
      doc.line(x, yLineas, x, yBottom);
    }
  }

  function dibujarLineasCelda(
    lineas: readonly LineaCeldaFormaPago[],
    centroX: number,
    yTop: number,
    altoBanda: number,
    alinear: "inicio" | "centro"
  ) {
    const alto = altoLineasCeldaFormaPago(lineas, compacto);
    let cursor = alinear === "centro" ? yTop + Math.max(0, (altoBanda - alto) / 2) : yTop;
    doc.setTextColor(INK.r, INK.g, INK.b);
    for (const linea of lineas) {
      const size = sizeLineaCeldaFormaPago(linea);
      const paso = pasoCeldaFormaPago(size, compacto);
      dibujarLineaCeldaFormaPago(doc, linea, centroX, cursor + size * 0.352778 * 0.72);
      cursor += paso;
    }
  }

  function dibujarCelda(celda: CeldaFormasPago, columna: number, yFila: number, bandas: BandasCeldaFormaPago) {
    const centroX = MARGIN + columna * colSlot + colSlot / 2;
    const yTitulo = yFila + margenTitulo;
    dibujarLineasCelda(celda.titulo, centroX, yTitulo, bandas.titulo, "inicio");
    const ySeccion = yTitulo + bandas.titulo;
    if (celda.pie.length > 0) {
      dibujarLineasCelda(celda.cuerpo, centroX, ySeccion, bandas.medios, "centro");
      dibujarLineasCelda(celda.pie, centroX, ySeccion + bandas.medios, bandas.pie, "centro");
      return;
    }
    dibujarLineasCelda(celda.cuerpo, centroX, ySeccion, bandas.medios + bandas.pie, "centro");
  }

  while (indice < celdas.length) {
    const filaInicial = celdas.slice(indice, indice + FORMAS_COLS);
    const altoInicial = bandasFilaFormasPago(filaInicial, compacto).alto;
    if (y + altoCabezal + altoInicial > yMax && y > MARGIN) {
      doc.addPage();
      y = alNuevaPagina ? alNuevaPagina() : MARGIN;
    }
    const yTop = y;
    if (!compacto) {
      dibujarCabezalPie(doc, y, contentWidth, "FORMAS DE PAGO");
      y += FORMAS_TITULO_H;
    }
    const cortes: number[] = [];
    let filasEnCaja = 0;
    while (indice < celdas.length) {
      const fila = celdas.slice(indice, indice + FORMAS_COLS);
      const bandas = bandasFilaFormasPago(fila, compacto);
      if (filasEnCaja > 0 && y + bandas.alto > yMax) break;
      if (filasEnCaja > 0) cortes.push(y);
      fila.forEach((celda, columna) => {
        dibujarCelda(celda, columna, y, bandas);
      });
      y += bandas.alto;
      indice += fila.length;
      filasEnCaja += 1;
    }
    cerrarCaja(yTop, y, cortes);
  }

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.2);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(INK.r, INK.g, INK.b);
  return y;
}

/** Alto mínimo para no dejar el ítem en una hoja y sus formas de pago en la siguiente. */
function altoMinimoBloqueFormasPago(
  doc: jsPDF,
  lineas: readonly LineaFormaPagoPdf[],
  contentWidth: number,
  totalLista: number,
  compacto: boolean
): number {
  const { filas } = filasCajaFormasPago(lineas);
  const grupos = ordenarGruposCajaFormasPago(gruposCajaFormasPago(filas));
  if (grupos.length === 0) return 0;
  const colSlot = contentWidth / FORMAS_COLS;
  const anchoTexto = Math.max(8, colSlot - FORMAS_PAD_X * 2);
  const celdas = grupos
    .slice(0, FORMAS_COLS)
    .map((grupo) => armarCeldaFormaPago(doc, grupo, totalLista, anchoTexto));
  const altoCabezal = compacto ? 0 : FORMAS_TITULO_H;
  return (compacto ? 1.2 : 3) + altoCabezal + bandasFilaFormasPago(celdas, compacto).alto;
}

function textosEstadoCobro(estado: EstadoCobroComprobantePdf): {
  titulo: string;
  lineas: string[];
} {
  if (estado.clase === "total") {
    return {
      titulo: "El comprobante fue abonado en su totalidad",
      lineas: estado.formaPago.trim() ? [estado.formaPago.trim()] : [],
    };
  }
  if (estado.clase === "parcial") {
    return {
      titulo: `Pendiente de abonar $${fmtPrecio(estado.pendiente)}`,
      lineas: [
        "Formas de pago aceptadas:",
        ...(estado.formasAceptadas.trim() ? [estado.formasAceptadas.trim()] : []),
      ],
    };
  }
  return {
    titulo: "Formas de pago aceptadas:",
    lineas: estado.formasAceptadas.trim() ? [estado.formasAceptadas.trim()] : [],
  };
}

function formasPagoDescuentoPdf(input: FacturaComprobantePdfInput): string {
  return input.formasPagoDescuento?.trim() ?? "";
}

function dibujarPieTotales(
  doc: jsPDF,
  input: FacturaComprobantePdfInput,
  resumen: ReturnType<typeof resumenTotalesFactura>,
  yInicio: number,
  contentWidth: number,
  col: {
    cod: number;
    desc: number;
    px: number;
    descPct: number;
    pxDesc: number;
    cant: number;
    total: number;
  },
  yMax: number
): number {
  const totalColCenterX =
    MARGIN +
    col.cod +
    col.desc +
    col.px +
    col.descPct +
    col.pxDesc +
    col.cant +
    col.total / 2;
  const esPresupuesto = input.tipo === "presupuesto";
  const pieConDescuento = esPresupuesto || esFacturaTipoVenta(input.tipo);
  const filas: { etiqueta: string; valor: string }[] = pieConDescuento
    ? [
        { etiqueta: "TOTAL S/ DESC.", valor: `$${fmtPrecio(resumen.totalLista)}` },
        ...(resumen.hayDescuento
          ? [
              {
                etiqueta: `DESC. (${Math.round(resumen.descPctPromedio)}%)`,
                valor: `$${fmtPrecio(resumen.descPesos)}`,
              },
              {
                etiqueta: "TOTAL C/ DESC.",
                valor: `$${fmtPrecio(resumen.totalConDesc)}`,
              },
            ]
          : []),
      ]
    : [
        {
          etiqueta: "TOTAL:",
          valor: `$${fmtPrecio(input.fiscal ? input.fiscal.impTotal : resumen.totalConDesc)}`,
        },
      ];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  const paso = 4.5;
  const altoFilas = 2.4 + filas.length * paso;
  const anchoValores = Math.max(...filas.map((fila) => doc.getTextWidth(fila.valor)));
  const anchoEtiquetas = Math.max(...filas.map((fila) => doc.getTextWidth(fila.etiqueta)));
  const etiquetaX = totalColCenterX - anchoValores / 2 - 1.2;
  const formas =
    (esPresupuesto || esFacturaTipoVenta(input.tipo)) && resumen.hayDescuento
      ? formasPagoDescuentoPdf(input)
      : "";
  const estadoCobro =
    !formas && input.estadoCobro && esFacturaTipoVenta(input.tipo) ? input.estadoCobro : null;
  const cobro = estadoCobro ? textosEstadoCobro(estadoCobro) : null;
  const fontMensaje = 8;
  const pasoMensaje = 3.8;
  const padMensajeX = 2.4;
  const anchoMensaje = Math.max(
    48,
    etiquetaX - anchoEtiquetas - MARGIN - padMensajeX - 4
  );
  let etiquetaMensaje = "DESCUENTO VÁLIDO ABONANDO CON:";
  let lineasTitulo: string[] = [];
  let lineasMensaje: string[] = [];
  if (formas || cobro) {
    doc.setFont("VWText", "bold");
    doc.setFontSize(fontMensaje);
    if (cobro) etiquetaMensaje = cobro.titulo;
    lineasTitulo = doc.splitTextToSize(etiquetaMensaje, anchoMensaje) as string[];
    doc.setFont("VWText", "normal");
    if (cobro) {
      lineasMensaje = cobro.lineas.flatMap(
        (linea) => doc.splitTextToSize(linea, anchoMensaje) as string[]
      );
    } else {
      lineasMensaje = doc.splitTextToSize(formas, anchoMensaje) as string[];
    }
  }
  const altoMensaje =
    lineasTitulo.length > 0
      ? (lineasTitulo.length + lineasMensaje.length) * pasoMensaje + 3
      : 0;
  const barraH = Math.max(altoFilas, altoMensaje);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  let y = yInicio + 2;
  if (y + barraH > yMax) {
    doc.addPage();
    y = MARGIN;
  }

  doc.setFillColor(PRIMARY_SOFT.r, PRIMARY_SOFT.g, PRIMARY_SOFT.b);
  doc.rect(MARGIN, y, contentWidth, barraH, "F");
  doc.setTextColor(INK.r, INK.g, INK.b);
  const yTotales = y + (barraH - filas.length * paso) / 2 + 2.8;
  filas.forEach((fila, idx) => {
    const yy = yTotales + idx * paso;
    doc.text(fila.etiqueta, etiquetaX, yy, { align: "right" });
    doc.text(fila.valor, totalColCenterX, yy, { align: "center" });
  });

  if (lineasTitulo.length > 0) {
    const cap = fontMensaje * 0.352778 * 0.72;
    const altoBloque = (lineasTitulo.length + lineasMensaje.length) * pasoMensaje;
    const yMensaje = y + (barraH - altoBloque) / 2 + pasoMensaje / 2 + cap / 2;
    const xCentro = MARGIN + padMensajeX + anchoMensaje / 2;
    doc.setFont("VWText", "bold");
    doc.setFontSize(fontMensaje);
    lineasTitulo.forEach((linea, indice) => {
      doc.text(linea, xCentro, yMensaje + indice * pasoMensaje, { align: "center" });
    });
    doc.setFont("VWText", "normal");
    lineasMensaje.forEach((linea, indice) => {
      doc.text(linea, xCentro, yMensaje + (lineasTitulo.length + indice) * pasoMensaje, {
        align: "center",
      });
    });
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(INK.r, INK.g, INK.b);
  return y + barraH;
}

function letraComprobantePdf(input: FacturaComprobantePdfInput): string {
  const letra = input.letra?.trim();
  if (letra) return letra.toLocaleUpperCase("es-AR");
  return "X";
}

function tipoComprobantePdfLabel(tipo: FacturaTipo): string {
  if (tipo === "factura_fiscal") return "FACTURA";
  if (tipo === "factura_no_fiscal") return "COMPROBANTE";
  if (tipo === "nota_credito_fiscal" || tipo === "nota_credito_no_fiscal") {
    return "NOTA CREDITO";
  }
  return "PRESUPUESTO";
}

function datoOVacio(raw: string | null | undefined): string {
  return (raw ?? "").trim();
}

export function generarPdfFacturaComprobante(
  input: FacturaComprobantePdfInput
): Uint8Array {
  if (esFacturaTipoFiscal(input.tipo)) {
    if (!input.cae?.trim()) {
      throw new Error("El comprobante fiscal no está autorizado por ARCA.");
    }
    if (!input.fiscal?.qrDataUrl) {
      throw new Error("Falta el código QR del comprobante fiscal.");
    }
  }
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registrarFuenteVwText(doc);
  const contentWidth = 210 - 2 * MARGIN;
  const lineasFormas =
    input.tipo === "presupuesto" && !input.ocultarFormasPago ? (input.formasPagoPresupuesto ?? []) : [];
  const altoContactoPie = input.redes ? PIE_CONTACTO_ALTO : 0;
  const zonaPie = altoContactoPie;
  const topeCuerpo = 297 - MARGIN - zonaPie - 2;
  let y = MARGIN;

  y = dibujarEncabezado(doc, input, y);
  y = dibujarBloqueCliente(doc, input, y, contentWidth);

  const pctGlobal = porcentajeDescuentoGlobal(input.lineas, input.descuento);
  const col = {
    cod: 18,
    desc: 74,
    px: 20,
    descPct: 15,
    pxDesc: 20,
    cant: 10,
    total: 25,
  };
  const headerDetalleH = 11;

  function drawHeader() {
    doc.setFillColor(PRIMARY.r, PRIMARY.g, PRIMARY.b);
    doc.rect(MARGIN, y, contentWidth, headerDetalleH, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    /** 6.5 pt × 1,2. */
    const headerFont = 7.8;
    doc.setFontSize(headerFont);
    const columnas: { lineas: string[]; w: number }[] = [
      { lineas: ["COD."], w: col.cod },
      { lineas: ["DESCRIPCIÓN"], w: col.desc },
      { lineas: ["PRECIO", "LISTA"], w: col.px },
      { lineas: ["DESC."], w: col.descPct },
      { lineas: ["PRECIO", "CON DESC."], w: col.pxDesc },
      { lineas: ["CANT."], w: col.cant },
      { lineas: ["TOTAL"], w: col.total },
    ];
    let x = MARGIN;
    const paso = 4;
    const capH = headerFont * 0.352778 * 0.72;
    const centroY = y + headerDetalleH / 2;
    for (const columna of columnas) {
      const base =
        centroY - ((columna.lineas.length - 1) * paso) / 2 + capH / 2;
      columna.lineas.forEach((linea, i) => {
        doc.text(linea, x + columna.w / 2, base + i * paso, {
          align: "center",
        });
      });
      x += columna.w;
    }
    y += headerDetalleH;
    doc.setTextColor(INK.r, INK.g, INK.b);
    doc.setFont("helvetica", "normal");
  }

  function altoFilaItem(linea: FacturaLineaLocal): number {
    const descLines = doc.splitTextToSize(
      descripcionConCodColor(linea.descripcion, linea.codColor),
      col.desc - 2
    );
    const comentario = linea.comentario.trim();
    const comentarioLines = comentario
      ? doc.splitTextToSize(comentario, col.desc - 2)
      : [];
    return Math.max(6, descLines.length * 3.2 + comentarioLines.length * 3 + 2);
  }

  function dibujarSubtituloOpcion(nro: number): void {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(PRIMARY.r, PRIMARY.g, PRIMARY.b);
    doc.text(`OPCIÓN ${nro}`, MARGIN, y + 3.2);
    y += 4.6;
    doc.setTextColor(INK.r, INK.g, INK.b);
    doc.setFont("helvetica", "normal");
  }

  function dibujarFilaItem(linea: FacturaLineaLocal): void {
    const pct = porcentajeDescuentoLinea(linea, pctGlobal);
    const pxDesc = pxConDescuento(linea.pxLista, pct);
    const total = totalLineaConDescuento(linea, pct);
    const descLines = doc.splitTextToSize(
      descripcionConCodColor(linea.descripcion, linea.codColor),
      col.desc - 2
    );
    const comentario = linea.comentario.trim();
    const comentarioLines = comentario
      ? doc.splitTextToSize(comentario, col.desc - 2)
      : [];
    const rowH = altoFilaItem(linea);

    let x = MARGIN;
    const ty = y + 3.5;
    doc.text(String(linea.codTienda), x + col.cod / 2, ty, { align: "center" });
    x += col.cod;
    doc.text(descLines, x + 1, ty);
    if (comentarioLines.length > 0) {
      doc.setFontSize(6.5);
      doc.setTextColor(80, 80, 80);
      doc.text(comentarioLines, x + 1, ty + descLines.length * 3.2);
      doc.setTextColor(INK.r, INK.g, INK.b);
      doc.setFontSize(7.5);
    }
    x += col.desc;
    doc.text(`$${fmtPrecio(linea.pxLista)}`, x + col.px / 2, ty, { align: "center" });
    x += col.px;
    doc.text(fmtPorcentajeTabla(pct), x + col.descPct / 2, ty, { align: "center" });
    x += col.descPct;
    doc.text(`$${fmtPrecio(pxDesc)}`, x + col.pxDesc / 2, ty, { align: "center" });
    x += col.pxDesc;
    doc.text(fmtCantidad(linea.cantidad), x + col.cant / 2, ty, { align: "center" });
    x += col.cant;
    doc.text(`$${fmtPrecio(total)}`, x + col.total / 2, ty, { align: "center" });
    y += rowH;
  }

  const esOpciones =
    input.tipo === "presupuesto" && input.formatoPresupuesto === "opciones";

  if (esOpciones) {
    drawHeader();
    if (input.lineas.length === 0) {
      doc.setFontSize(9);
      doc.text("Sin ítems.", MARGIN, y + 6);
      y += 8;
    } else {
      let hayOpcionEnPagina = false;
      for (let idx = 0; idx < input.lineas.length; idx += 1) {
        const linea = input.lineas[idx]!;
        const nroOpcion = idx + 1;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        const altoPago =
          lineasFormas.length > 0
            ? altoMinimoBloqueFormasPago(
                doc,
                lineasFormas,
                contentWidth,
                linea.cantidad * linea.pxLista,
                true
              )
            : 0;
        if (hayOpcionEnPagina && y + 4.6 + altoFilaItem(linea) + altoPago > topeCuerpo) {
          doc.addPage();
          y = MARGIN;
          drawHeader();
          hayOpcionEnPagina = false;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
        }
        dibujarSubtituloOpcion(nroOpcion);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        dibujarFilaItem(linea);
        if (lineasFormas.length > 0) {
          y = dibujarBloqueFormasPago(
            doc,
            lineasFormas,
            y,
            contentWidth,
            linea.cantidad * linea.pxLista,
            topeCuerpo,
            true,
            () => {
              y = MARGIN;
              drawHeader();
              dibujarSubtituloOpcion(nroOpcion);
              return y;
            }
          );
        }
        hayOpcionEnPagina = true;
        if (idx < input.lineas.length - 1) y += 3;
      }
    }
  } else {
    drawHeader();

    if (input.lineas.length === 0) {
      doc.setFontSize(9);
      doc.text("Sin ítems.", MARGIN, y + 6);
    } else {
      doc.setFontSize(7.5);
      for (let idx = 0; idx < input.lineas.length; idx += 1) {
        const linea = input.lineas[idx]!;
        if (y > topeCuerpo) {
          doc.addPage();
          y = MARGIN;
          drawHeader();
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
        }
        dibujarFilaItem(linea);
        if (idx < input.lineas.length - 1) {
          doc.setDrawColor(PRIMARY.r, PRIMARY.g, PRIMARY.b);
          doc.setLineWidth(0.2);
          doc.line(MARGIN, y, MARGIN + contentWidth, y);
          doc.setDrawColor(INK.r, INK.g, INK.b);
        }
      }
    }

    const resumen = resumenTotalesFactura(input.lineas, input.descuento);
    y = dibujarPieTotales(doc, input, resumen, y, contentWidth, col, topeCuerpo);
    if (lineasFormas.length > 0) {
      y = dibujarBloqueFormasPago(
        doc,
        lineasFormas,
        y,
        contentWidth,
        resumen.totalLista,
        topeCuerpo
      );
    }
  }

  const fiscal = input.fiscal ?? null;
  if (fiscal?.discriminarIva) {
    const totalColCenterX =
      MARGIN + col.cod + col.desc + col.px + col.descPct + col.pxDesc + col.cant + col.total / 2;
    y = dibujarDiscriminacionIva(doc, fiscal, y, totalColCenterX);
  }

  if (fiscal?.qrDataUrl && input.cae?.trim()) {
    y = dibujarPieFiscal(doc, input, fiscal, y, contentWidth);
  }
  if (input.redes) {
    const bottom = 297 - MARGIN;
    if (y + 2 + altoContactoPie > bottom) doc.addPage();
    dibujarPieRedes(doc, input.redes, y, bottom - altoContactoPie, false);
  }

  const buf = doc.output("arraybuffer");
  return new Uint8Array(
    buf instanceof ArrayBuffer ? buf : (buf as unknown as ArrayBuffer)
  );
}

function dibujarDiscriminacionIva(
  doc: jsPDF,
  fiscal: FacturaComprobantePdfFiscal,
  y0: number,
  totalColCenterX: number
): number {
  const filas: { etiqueta: string; valor: string }[] = [
    { etiqueta: "NETO GRAVADO", valor: `$${fmtPrecio(fiscal.impNeto)}` },
    ...fiscal.alicuotas.map((a) => ({
      etiqueta: `IVA ${fmtPorcentajeTabla(a.alicuota)}`,
      valor: `$${fmtPrecio(a.importe)}`,
    })),
    {
      etiqueta: "OTROS TRIBUTOS",
      valor: `$${fmtPrecio(fiscal.impTrib)}`,
    },
  ];
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  const paso = 4.2;
  const anchoMax = Math.max(...filas.map((fila) => doc.getTextWidth(fila.valor)));
  const etiquetaX = totalColCenterX - anchoMax / 2 - 1.2;
  /** Hueco bajo el pie azul: el texto no entra en el relleno. */
  let y = y0 + 6;
  doc.setTextColor(INK.r, INK.g, INK.b);
  for (const fila of filas) {
    if (y > 272) {
      doc.addPage();
      y = MARGIN;
    }
    doc.setFont("helvetica", "bold");
    doc.text(fila.etiqueta, etiquetaX, y, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.text(fila.valor, totalColCenterX, y, { align: "center" });
    y += paso;
  }
  return y;
}

function registrarFuenteVwText(doc: jsPDF): void {
  doc.addFileToVFS("VWText-Bold.ttf", VWTEXT_BOLD_BASE64);
  doc.addFont("VWText-Bold.ttf", "VWText", "bold");
  doc.addFileToVFS("VWText-Regular.ttf", VWTEXT_REGULAR_BASE64);
  doc.addFont("VWText-Regular.ttf", "VWText", "normal");
}

function dibujarPieRedes(
  doc: jsPDF,
  redes: FacturaComprobantePdfRedes,
  yContenido: number,
  yAnclado?: number,
  conCabezal = false
): void {
  const pageH = 297;
  /** 3 cm de datos; con cabezal, el título va encima y no suma una línea contra formas de pago. */
  const boxH = PIE_CONTACTO_ALTO;
  const altoTotal = boxH + (conCabezal ? FORMAS_TITULO_H : 0);
  const bottom = pageH - MARGIN;
  if (yAnclado == null && yContenido + 4 + altoTotal > bottom) doc.addPage();
  const y = yAnclado ?? bottom - altoTotal;
  const contentWidth = 210 - 2 * MARGIN;
  const colW = contentWidth / 3;
  const boxRight = MARGIN + contentWidth;
  const yCuerpo = y + (conCabezal ? FORMAS_TITULO_H : 0);
  if (conCabezal) dibujarCabezalPie(doc, y, contentWidth, FORMAS_TITULO_CONTACTO);
  doc.setDrawColor(PRIMARY.r, PRIMARY.g, PRIMARY.b);
  doc.setLineWidth(0.4);
  if (!conCabezal) doc.line(MARGIN, y, boxRight, y);
  doc.line(MARGIN, y, MARGIN, yCuerpo + boxH);
  doc.line(boxRight, y, boxRight, yCuerpo + boxH);
  doc.line(MARGIN, yCuerpo + boxH, boxRight, yCuerpo + boxH);
  doc.setLineWidth(0.4);
  doc.line(MARGIN + colW, yCuerpo, MARGIN + colW, yCuerpo + boxH);
  doc.line(MARGIN + colW * 2, yCuerpo, MARGIN + colW * 2, yCuerpo + boxH);
  const ejes = ejesPieRedes(
    doc,
    yCuerpo,
    boxH,
    colW,
    Boolean(redes.instagramQr),
    Boolean(redes.whatsappQr)
  );
  dibujarColumnaRed(
    doc,
    MARGIN,
    yCuerpo,
    colW,
    boxH,
    redes.instagramQr,
    "instagram",
    "Seguinos en INSTAGRAM",
    INSTAGRAM_COMPROBANTE,
    ejes,
    null
  );
  dibujarColumnaRed(
    doc,
    MARGIN + colW,
    yCuerpo,
    colW,
    boxH,
    redes.whatsappQr,
    "whatsapp",
    "Escribinos por WHATSAPP",
    redes.whatsappTexto,
    ejes,
    redes.whatsappIcono
  );
  dibujarColumnaSucursal(
    doc,
    MARGIN + colW * 2,
    yCuerpo,
    colW,
    boxH,
    redes.mapsQr,
    redes.direccion,
    redes.horario
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
}

const PIE_RED_PAD = 2.5;
const PIE_RED_ICONO = 5;
/** Textos del pie de página: 20 % más que 9 / 11 / 6,5 pt. */
const PIE_RED_ESCALA = 1.2;
const PIE_RED_TITULO = 9 * PIE_RED_ESCALA;
const PIE_RED_VALOR = 11 * PIE_RED_ESCALA;
const PIE_RED_VALOR_MIN = 6 * PIE_RED_ESCALA;
const PIE_RED_SUCURSAL = 6.5 * PIE_RED_ESCALA;
const PIE_RED_SUCURSAL_MIN = 4.5 * PIE_RED_ESCALA;
const PIE_RED_LINEA = 3.6 * PIE_RED_ESCALA;

type EjesPieRed = {
  iconCy: number;
  tituloY: number;
  valorY: number;
};

/** Ícono, título y valor de las dos columnas comparten el mismo eje horizontal. */
function ejesPieRedes(
  doc: jsPDF,
  y: number,
  alto: number,
  ancho: number,
  instagramTieneQr: boolean,
  whatsappTieneQr: boolean
): EjesPieRed {
  const igW = anchoTextoRed(ancho, alto, instagramTieneQr);
  const waW = anchoTextoRed(ancho, alto, whatsappTieneQr);
  doc.setFont("VWText", "bold");
  doc.setFontSize(PIE_RED_TITULO);
  const lineas = Math.max(
    doc.splitTextToSize("Seguinos en INSTAGRAM", igW).length,
    doc.splitTextToSize("Escribinos por WHATSAPP", waW).length,
    1
  );
  const tituloAlto = lineas * PIE_RED_LINEA;
  const gap = 1.6;
  const valorAlto = 4.2 * PIE_RED_ESCALA;
  const bloque = PIE_RED_ICONO + gap + tituloAlto + gap + valorAlto;
  const top = y + (alto - bloque) / 2;
  return {
    iconCy: top + PIE_RED_ICONO / 2,
    tituloY: top + PIE_RED_ICONO + gap + 3.1 * PIE_RED_ESCALA,
    valorY: top + PIE_RED_ICONO + gap + tituloAlto + gap + 3.2 * PIE_RED_ESCALA,
  };
}

/** Mismo cuadrado en Instagram, WhatsApp y Maps. */
function tamanoQrPie(alto: number): number {
  return Math.min(24, alto - PIE_RED_PAD * 2);
}

function anchoTextoRed(ancho: number, alto: number, tieneQr: boolean): number {
  const qrSize = tieneQr ? tamanoQrPie(alto) : 0;
  const usado = PIE_RED_PAD + (tieneQr ? qrSize + 2.5 : 0);
  return Math.max(16, ancho - usado - PIE_RED_PAD);
}

function dibujarColumnaRed(
  doc: jsPDF,
  x: number,
  y: number,
  ancho: number,
  alto: number,
  qr: string | null,
  red: "instagram" | "whatsapp",
  titulo: string,
  detalle: string | null,
  ejes: EjesPieRed,
  iconoWhatsapp: string | null
): void {
  const qrSize = qr ? tamanoQrPie(alto) : 0;
  if (qr) {
    doc.addImage(qr, "PNG", x + PIE_RED_PAD, y + (alto - qrSize) / 2, qrSize, qrSize);
  }
  const textX = x + PIE_RED_PAD + (qr ? qrSize + 2.5 : 0);
  const textW = Math.max(16, ancho - (textX - x) - PIE_RED_PAD);
  const centro = textX + textW / 2;
  if (red === "instagram") dibujarIconoInstagram(doc, centro, ejes.iconCy, PIE_RED_ICONO);
  else if (iconoWhatsapp) {
    doc.addImage(
      iconoWhatsapp,
      "PNG",
      centro - PIE_RED_ICONO / 2,
      ejes.iconCy - PIE_RED_ICONO / 2,
      PIE_RED_ICONO,
      PIE_RED_ICONO
    );
  }
  doc.setTextColor(INK.r, INK.g, INK.b);
  doc.setFont("VWText", "bold");
  doc.setFontSize(PIE_RED_TITULO);
  const tituloLineas = doc.splitTextToSize(titulo, textW);
  doc.text(tituloLineas, centro, ejes.tituloY, { align: "center" });
  if (detalle) {
    doc.setFont("VWText", "normal");
    doc.setFontSize(tamanoUnaLinea(doc, detalle, textW, PIE_RED_VALOR, PIE_RED_VALOR_MIN));
    doc.text(detalle, centro, ejes.valorY, { align: "center" });
  }
}

/** Baja el cuerpo hasta que el texto entra en una sola fila. */
function tamanoUnaLinea(
  doc: jsPDF,
  texto: string,
  ancho: number,
  inicial: number,
  minimo = 6
): number {
  let size = inicial;
  doc.setFont("VWText", "normal");
  while (size > minimo) {
    doc.setFontSize(size);
    if (doc.getTextWidth(texto) <= ancho) return size;
    size -= 0.25;
  }
  return minimo;
}

/** Tercera columna: QR de Maps a la izquierda; dirección y horarios centrados a la derecha. */
function dibujarColumnaSucursal(
  doc: jsPDF,
  x: number,
  y: number,
  ancho: number,
  alto: number,
  qr: string | null,
  direccion: string | null,
  horario: string | null
): void {
  const qrSize = qr ? tamanoQrPie(alto) : 0;
  if (qr) {
    doc.addImage(qr, "PNG", x + PIE_RED_PAD, y + (alto - qrSize) / 2, qrSize, qrSize);
  }
  const textX = x + PIE_RED_PAD + (qr ? qrSize + 2.5 : 0);
  const textW = Math.max(14, ancho - (textX - x) - PIE_RED_PAD);
  const centro = textX + textW / 2;
  doc.setTextColor(INK.r, INK.g, INK.b);

  const direccionTexto = (direccion ?? "").trim();
  doc.setFont("VWText", "normal");
  doc.setFontSize(PIE_RED_SUCURSAL);
  const lineasDireccion = direccionTexto
    ? (doc.splitTextToSize(direccionTexto, textW) as string[]).slice(0, 3)
    : [];
  const dias = (horario ?? "")
    .split("\n")
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0);
  const fontDia =
    dias.length > 0
      ? Math.min(
          ...dias.map((dia) => tamanoUnaLinea(doc, dia, textW, PIE_RED_SUCURSAL, PIE_RED_SUCURSAL_MIN))
        )
      : PIE_RED_SUCURSAL;

  const altoLabel = 3.2 * PIE_RED_ESCALA;
  const altoLinea = 2.7 * PIE_RED_ESCALA;
  const gap = 1.5;
  let altoBloque = 0;
  if (lineasDireccion.length > 0) {
    altoBloque += altoLabel + lineasDireccion.length * altoLinea;
  }
  if (dias.length > 0) {
    if (altoBloque > 0) altoBloque += gap;
    altoBloque += altoLabel + dias.length * altoLinea;
  }
  if (altoBloque === 0) return;

  let cursor = y + Math.max(3.2 * PIE_RED_ESCALA, (alto - altoBloque) / 2) + 2.2 * PIE_RED_ESCALA;
  const label = (titulo: string) => {
    doc.setFont("VWText", "bold");
    doc.setFontSize(PIE_RED_SUCURSAL);
    doc.text(titulo, centro, cursor, { align: "center" });
    cursor += altoLabel;
  };
  if (lineasDireccion.length > 0) {
    label("DIRECCIÓN");
    doc.setFont("VWText", "normal");
    doc.setFontSize(PIE_RED_SUCURSAL);
    for (const linea of lineasDireccion) {
      doc.text(linea, centro, cursor, { align: "center" });
      cursor += altoLinea;
    }
  }
  if (dias.length > 0) {
    if (lineasDireccion.length > 0) cursor += gap;
    label("HORARIOS");
    doc.setFont("VWText", "normal");
    doc.setFontSize(fontDia);
    for (const dia of dias) {
      doc.text(dia, centro, cursor, { align: "center" });
      cursor += altoLinea;
    }
  }
}

function dibujarIconoInstagram(doc: jsPDF, cx: number, cy: number, size: number): void {
  const x = cx - size / 2;
  const y = cy - size / 2;
  doc.setDrawColor(INK.r, INK.g, INK.b);
  doc.setFillColor(INK.r, INK.g, INK.b);
  doc.setLineWidth(0.35);
  doc.roundedRect(x, y, size, size, size * 0.22, size * 0.22);
  doc.circle(cx, cy + size * 0.04, size * 0.22);
  doc.circle(cx + size * 0.28, cy - size * 0.26, size * 0.07, "F");
}

function dibujarPieFiscal(
  doc: jsPDF,
  input: FacturaComprobantePdfInput,
  fiscal: FacturaComprobantePdfFiscal,
  y0: number,
  contentWidth: number
): number {
  const qrSize = 32;
  const bloqueTransparencia = fiscal.transparenciaFiscal ? 16 : 0;
  const bloqueH = qrSize + bloqueTransparencia + 4;
  let y = y0 + 4;
  if (y + bloqueH > 280) {
    doc.addPage();
    y = MARGIN;
  }
  const qr = fiscal.qrDataUrl;
  if (qr) {
    doc.addImage(qr, "PNG", MARGIN, y, qrSize, qrSize);
  }
  const textX = MARGIN + qrSize + 4;
  const cae = input.cae?.trim() ?? "";
  const vto = input.caeVtoIso ? formatIsoYmdDdMmYyyyArgentina(input.caeVtoIso) : "";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(INK.r, INK.g, INK.b);
  doc.text(`CAE: ${cae}`, textX, y + 8);
  doc.text(`Vto. CAE: ${vto}`, textX, y + 14);
  y += qrSize + 3;
  if (fiscal.transparenciaFiscal) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    const titulo = doc.splitTextToSize(LEYENDA_TRANSPARENCIA_FISCAL, contentWidth);
    doc.text(titulo, MARGIN, y);
    const lineasTitulo = Array.isArray(titulo) ? titulo.length : 1;
    y += lineasTitulo * 3.6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`IVA Contenido: $${fmtPrecio(fiscal.impIva)}`, MARGIN, y);
    y += 3.8;
    doc.text(
      `Otros Impuestos Nacionales Indirectos: $${fmtPrecio(fiscal.impTrib)}`,
      MARGIN,
      y
    );
    y += 4;
  }
  return y;
}

function dibujarDatoEtiquetaValor(
  doc: jsPDF,
  etiqueta: string,
  valor: string,
  x: number,
  y: number,
  maxW: number,
  unaLinea = true
): number {
  const gap = 1.2;
  const label = `${etiqueta}:`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(INK.r, INK.g, INK.b);
  doc.text(label, x, y);
  const labelW = doc.getTextWidth(label);
  doc.setFont("helvetica", "normal");
  const valorW = Math.max(8, maxW - labelW - gap);
  const lines = doc.splitTextToSize(valor, valorW);
  const arr = Array.isArray(lines) ? lines : [lines];
  const dibujo = unaLinea ? arr.slice(0, 1) : arr;
  doc.text(dibujo, x + labelW + gap, y);
  return Math.max(4.2, dibujo.length * 3.6);
}

function dibujarBloqueCliente(
  doc: jsPDF,
  input: FacturaComprobantePdfInput,
  y0: number,
  contentWidth: number
): number {
  const fiscal = esFacturaTipoFiscal(input.tipo);
  const cliente = input.cliente.trim() || FACTURA_CLIENTE_CONSUMIDOR_FINAL;
  const proyecto = datoOVacio(input.proyectoNombre);
  const colW = contentWidth / 2;
  const col1X = MARGIN;
  const col2X = MARGIN + colW;
  const filaGap = 1.2;

  let yCol1 = y0;
  const hCliente = dibujarDatoEtiquetaValor(
    doc,
    "CLIENTE",
    cliente,
    col1X,
    yCol1,
    colW - 2
  );
  yCol1 += hCliente + filaGap;
  if (proyecto) {
    const hProyecto = dibujarDatoEtiquetaValor(
      doc,
      "PROYECTO",
      proyecto,
      col1X,
      yCol1,
      colW - 2
    );
    yCol1 += hProyecto + filaGap;
  }

  let yCol2 = y0;
  if (fiscal) {
    const etiquetaDoc =
      input.fiscal?.receptorDocTipo === 96
        ? "DNI"
        : input.fiscal?.receptorDocTipo === 86
          ? "CUIL"
          : "CUIT";
    const hCuit = dibujarDatoEtiquetaValor(
      doc,
      etiquetaDoc,
      formatoCuitPdf(input.clienteCuit ?? null),
      col2X,
      yCol2,
      colW - 2
    );
    yCol2 += hCuit + filaGap;
    const hCondIva = dibujarDatoEtiquetaValor(
      doc,
      "COND. IVA",
      datoOVacio(input.clienteCondicionIva),
      col2X,
      yCol2,
      colW - 2
    );
    yCol2 += hCondIva + filaGap;
    const domicilio = datoOVacio(input.fiscal?.receptorDomicilio);
    if (domicilio) {
      const hDom = dibujarDatoEtiquetaValor(
        doc,
        "DOMICILIO",
        domicilio,
        col2X,
        yCol2,
        colW - 2,
        false
      );
      yCol2 += hDom + filaGap;
    }
  }
  if (input.fiscal?.leyendaConsumidorFinal) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(INK.r, INK.g, INK.b);
    doc.text(LEYENDA_A_CONSUMIDOR_FINAL, col1X, yCol1);
    yCol1 += 4.2;
  }

  let y = Math.max(yCol1, yCol2) + 1;

  const comentarios = input.comentarios.trim();
  if (comentarios) {
    const h = dibujarDatoEtiquetaValor(
      doc,
      "COMENTARIOS",
      comentarios,
      MARGIN,
      y,
      contentWidth,
      false
    );
    y += h + 2;
  }
  return y + 2;
}

function dibujarEncabezado(
  doc: jsPDF,
  input: FacturaComprobantePdfInput,
  y0: number
): number {
  const contentW = 210 - 2 * MARGIN;
  const colLogoW = contentW * 0.4;
  const colLetraW = contentW * 0.2;
  const colDatosW = contentW * 0.4;
  const colLogoX = MARGIN;
  const colLetraX = colLogoX + colLogoW;
  const colDatosX = colLetraX + colLetraW;
  const letraCenterX = colLetraX + colLetraW / 2;
  const leyendaEmisor = datoOVacio(input.fiscal?.leyendaEmisor);
  const headerH = 36 + (leyendaEmisor ? 4 : 0);
  const logoSlot = { w: Math.min(52, colLogoW), h: 28 };
  const box = 18;
  /** 6.5 pt × 1,2: FECHA y datos de empresa. */
  const lineH = 4.08;
  const gapEtiquetaDato = 1.2;
  const muestraEmisor = esFacturaTipoFiscal(input.tipo);
  const emisor = muestraEmisor ? (input.emisor ?? null) : null;
  const nro = input.nroComprobante.trim();
  const fecha = formatIsoYmdDdMmYyyyArgentina(input.fechaIso);
  const logo = input.logo;
  if (logo && logo.naturalW > 0 && logo.naturalH > 0) {
    const scale = Math.min(
      logoSlot.w / logo.naturalW,
      logoSlot.h / logo.naturalH
    );
    const drawW = logo.naturalW * scale;
    const drawH = logo.naturalH * scale;
    const lx = colLogoX + (colLogoW - drawW) / 2;
    const format = logo.dataUrl.includes("image/png") ? "PNG" : "JPEG";
    doc.addImage(logo.dataUrl, format, lx, y0, drawW, drawH);
  }

  const letra = letraComprobantePdf(input);
  const tipoLabel = tipoComprobantePdfLabel(input.tipo);
  const boxX = letraCenterX - box / 2;
  const boxY = y0;
  doc.setDrawColor(INK.r, INK.g, INK.b);
  doc.setLineWidth(0.6);
  doc.rect(boxX, boxY, box, box, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(INK.r, INK.g, INK.b);
  doc.text(letra, letraCenterX, boxY + 12.2, { align: "center" });
  doc.setFontSize(7);
  doc.text(tipoLabel, letraCenterX, boxY + box + 4.2, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  if (nro) {
    doc.setFontSize(9.75);
    doc.text(`N° ${nro}`, letraCenterX, boxY + box + 8, { align: "center" });
    doc.setFontSize(6.5);
  }
  const cbteTipo = input.fiscal?.cbteTipo;
  if (cbteTipo != null) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.text(
      `Código Nº ${String(cbteTipo).padStart(3, "0")}`,
      letraCenterX,
      boxY + box + 11.4,
      { align: "center" }
    );
  }

  const filasEmpresa = muestraEmisor
    ? [
        { etiqueta: "CUIT", valor: formatoCuitPdf(emisor?.cuit ?? null) },
        { etiqueta: "RAZÓN SOCIAL", valor: datoOVacio(emisor?.razonSocial) },
        { etiqueta: "IIBB", valor: datoOVacio(emisor?.iiBb) },
        { etiqueta: "DOMICILIO", valor: datoOVacio(emisor?.domicilio) },
        {
          etiqueta: "INICIO ACTIVIDADES",
          valor: emisor?.inicioActividadesIso
            ? formatIsoYmdDdMmYyyyArgentina(emisor.inicioActividadesIso)
            : "",
        },
        ...(leyendaEmisor ? [{ etiqueta: "COND. IVA", valor: leyendaEmisor }] : []),
      ]
    : [];
  /** FECHA y empresa al borde superior de su columna, alineados al margen derecho. */
  let ey = y0 + 2.6;
  ey = dibujarDatoColumna(
    doc,
    "FECHA",
    fecha,
    colDatosX,
    ey,
    lineH,
    gapEtiquetaDato,
    colDatosW,
    "right"
  );
  for (const row of filasEmpresa) {
    ey = dibujarDatoColumna(
      doc,
      row.etiqueta,
      row.valor,
      colDatosX,
      ey,
      lineH,
      gapEtiquetaDato,
      colDatosW,
      "right"
    );
  }

  return y0 + headerH + 6;
}

function dibujarDatoColumna(
  doc: jsPDF,
  etiqueta: string,
  valor: string,
  x: number,
  ey: number,
  lineH: number,
  gapEtiquetaDato: number,
  maxW: number,
  align: "left" | "right" = "left"
): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  const label = `${etiqueta}:`;
  const etiquetaW = doc.getTextWidth(label);
  const valorMaxW = Math.max(12, maxW - etiquetaW - gapEtiquetaDato);
  const rightEdge = x + maxW;
  doc.setFont("helvetica", "normal");
  const split = valor ? doc.splitTextToSize(valor, valorMaxW) : [""];
  const lines = Array.isArray(split) ? split : [split];
  const primera = lines[0] ?? "";
  const primeraW = doc.getTextWidth(primera);
  const totalWPrimera = etiquetaW + gapEtiquetaDato + primeraW;
  const inicioX =
    align === "right" ? Math.max(x, rightEdge - totalWPrimera) : x;
  const valorX = inicioX + etiquetaW + gapEtiquetaDato;
  doc.setFont("helvetica", "bold");
  doc.text(label, inicioX, ey);
  doc.setFont("helvetica", "normal");
  doc.text(primera, valorX, ey);
  let y = ey;
  for (let i = 1; i < lines.length; i += 1) {
    y += lineH;
    const extra = lines[i] ?? "";
    if (align === "right") {
      doc.text(extra, rightEdge, y, { align: "right" });
    } else {
      doc.text(extra, valorX, y);
    }
  }
  return y + lineH;
}
