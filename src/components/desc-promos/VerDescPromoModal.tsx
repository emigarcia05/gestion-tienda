"use client";

import AppModal from "@/components/shared/AppModal";
import LineaLecturaModal from "@/components/shared/LineaLecturaModal";
import ModalSeccionLectura from "@/components/shared/ModalSeccionLectura";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fmtCantidad } from "@/lib/cantidadUnDecimal";
import {
  claveFormaPagoCuotaDescPromo,
  etiquetaFormaPagoCuotaDescPromo,
  etiquetaModoAlcanceDescPromo,
  textoDescuentosDescPromo,
  textoFechaFinDescPromo,
  type DescPromoFila,
} from "@/lib/descPromo";
import { fmtCelda } from "@/lib/format";
import { MODAL_SECCION_TITULO_CLASS, TEXT_SM_MUTED_CLASS, FLEX_COL_GAP_4_CLASS, BLOCK_TRUNCATE_CLASS } from "@/lib/ui-classes";

function textoConfigDescPromo(cfg: DescPromoFila["configs"][number]): string {
  if (cfg.rubroNombre && cfg.marcaNombre) return `${cfg.rubroNombre} · ${cfg.marcaNombre}`;
  if (cfg.rubroNombre) return cfg.rubroNombre;
  return cfg.marcaNombre || "";
}

/** Rubro y marca (la marca vacía es todo el rubro) e ítems sueltos, juntos. */
function AlcanceLectura({ item }: { item: DescPromoFila }) {
  const esStock = item.duracion === "STOCK";
  return (
    <>
      <LineaLecturaModal
        etiqueta="ALCANCE"
        valor={etiquetaModoAlcanceDescPromo(item.modoAlcance)}
      />
      {item.configs.map((cfg, indice) => (
        <LineaLecturaModal
          key={`${cfg.idRubro ?? ""}-${cfg.idMarca ?? ""}-${indice}`}
          etiqueta={`RUBRO Y MARCA (${indice + 1})`}
          valor={fmtCelda(textoConfigDescPromo(cfg))}
        />
      ))}
      {item.items.length === 0 ? (
        item.configs.length === 0 ? (
          <p className={TEXT_SM_MUTED_CLASS}>SIN PRODUCTOS.</p>
        ) : null
      ) : (
      <div className="contenedor-tabla-gestion min-h-0 max-h-[min(18rem,40vh)] overflow-auto rounded-md border border-primary">
      <Table variant="compact" className="tabla-gestion-compacta w-full">
        {esStock ? (
          <colgroup>
            <col className="w-[80%]" />
            <col className="w-[10%]" />
            <col className="w-[10%]" />
          </colgroup>
        ) : null}
        <TableHeader>
          <TableRow>
            <TableHead>DESCRIPCIÓN</TableHead>
            {esStock ? (
              <>
                <TableHead className="text-center">CANT. PROMO</TableHead>
                <TableHead className="text-center">CANT. RESTANTE</TableHead>
              </>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {item.items.map((prod) => {
            const etiqueta = prod.descripcion || prod.codTienda;
            return (
              <TableRow key={prod.codTienda}>
                <TableCell className="celda-datos min-w-0">
                  <span className={BLOCK_TRUNCATE_CLASS} title={etiqueta}>
                    {fmtCelda(etiqueta)}
                  </span>
                </TableCell>
                {esStock ? (
                  <>
                    <TableCell className="celda-datos text-center tabular-nums">
                      {fmtCantidad(prod.lote?.cantidad)}
                    </TableCell>
                    <TableCell className="celda-datos text-center tabular-nums">
                      {fmtCantidad(prod.lote?.saldo)}
                    </TableCell>
                  </>
                ) : null}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
      )}
    </>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: DescPromoFila | null;
}

/** Único Ver de descuento: Administrador › Descuentos y Factura › DESCUENTO. */
export default function VerDescPromoModal({ open, onOpenChange, item }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="VER DESCUENTO"
        size="xl"
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        {item ? (
          <div className={FLEX_COL_GAP_4_CLASS}>
            <ModalSeccionLectura titulo="DATOS">
              <LineaLecturaModal etiqueta="NOMBRE" valor={fmtCelda(item.nombre)} />
              <LineaLecturaModal
                etiqueta="DESC."
                valor={fmtCelda(textoDescuentosDescPromo(item))}
                tabular
              />
              <LineaLecturaModal
                etiqueta="DURACIÓN"
                valor={fmtCelda(item.duracionEtiqueta)}
              />
              <LineaLecturaModal
                etiqueta="TIPO"
                valor={fmtCelda(item.tipoDescEtiqueta)}
              />
              {item.tipoDesc === "DEVOLUCION" ? (
                <LineaLecturaModal
                  etiqueta="MONTO MÁXIMO"
                  valor={fmtCelda(
                    item.montoMaximo != null ? `$${item.montoMaximo.toLocaleString("es-AR")}` : ""
                  )}
                  tabular
                />
              ) : null}
              <LineaLecturaModal
                etiqueta="FECHA"
                valor={textoFechaFinDescPromo(item)}
                tabular
              />
            </ModalSeccionLectura>
            <ModalSeccionLectura titulo="FORMAS DE PAGO">
              {item.formasPago.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>SIN FORMAS DE PAGO.</p>
              ) : (
                item.formasPago.map((fp, indice) => (
                  <LineaLecturaModal
                    key={claveFormaPagoCuotaDescPromo(fp.pagoId, fp.cuotaId)}
                    etiqueta={`FORMA DE PAGO (${indice + 1})`}
                    valor={fmtCelda(etiquetaFormaPagoCuotaDescPromo(fp))}
                  />
                ))
              )}
            </ModalSeccionLectura>
            <ModalSeccionLectura titulo="TEXTO EN COMPROBANTES">
              <LineaLecturaModal
                etiqueta="SE MUESTRA EN PRESUPUESTOS"
                valor={item.enPresupuesto ? "TRUE" : "FALSE"}
              />
              <p className={MODAL_SECCION_TITULO_CLASS}>FORMA DE PAGO EN PRESUPUESTO</p>
              {item.lineasPdf.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>SIN LÍNEAS.</p>
              ) : (
                item.lineasPdf.map((linea, indice) => (
                  <LineaLecturaModal
                    key={`${indice}-${linea}`}
                    etiqueta={`LÍNEA (${indice + 1})`}
                    valor={fmtCelda(linea)}
                  />
                ))
              )}
              <p className={MODAL_SECCION_TITULO_CLASS}>DESCUENTO VÁLIDO ABONANDO CON</p>
              {item.lineasValidaDesc.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>SIN LÍNEAS.</p>
              ) : (
                item.lineasValidaDesc.map((linea, indice) => (
                  <LineaLecturaModal
                    key={`${indice}-${linea}`}
                    etiqueta={`LÍNEA (${indice + 1})`}
                    valor={fmtCelda(linea)}
                  />
                ))
              )}
            </ModalSeccionLectura>
            <ModalSeccionLectura titulo="ALCANCE">
              <AlcanceLectura item={item} />
            </ModalSeccionLectura>
          </div>
        ) : null}
      </AppModal>
    </Dialog>
  );
}
