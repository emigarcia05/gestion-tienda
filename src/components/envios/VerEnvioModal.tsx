"use client";

import AppModal from "@/components/shared/AppModal";
import LineaLecturaModal from "@/components/shared/LineaLecturaModal";
import ModalSeccionLectura from "@/components/shared/ModalSeccionLectura";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  etiquetaDepartamentoEnvio,
  etiquetaFormaPagadoEnvio,
  etiquetaNombreProyecto,
  etiquetaSucursalEnvio,
  nombreDestinatarioEnvio,
  nombrePintorColumnaEnvio,
  telefonoEnvio,
  type EnviosFinalListItem,
} from "@/lib/envios";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import { fmtCelda } from "@/lib/format";
import {
  FLEX_COL_GAP_4_CLASS,
} from "@/lib/ui-classes";

const LINK_CLASS = "text-primary underline underline-offset-2";
const LINEA_DOBLE_CLASS = "flex flex-wrap gap-x-8 gap-y-2";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: EnviosFinalListItem | null;
}

/** Envios · Programados: datos del envío en solo lectura. */
export default function VerEnvioModal({ open, onOpenChange, item }: Props) {
  const dir = item?.direccion;
  const calleNum = dir
    ? dir.direccion.trim()
    : "";
  const zona = dir
    ? [dir.distrito.trim(), etiquetaDepartamentoEnvio(dir.departamento)].filter(Boolean).join(", ")
    : "";
  const maps = dir?.urlMaps.trim() ?? "";
  const pintor = item ? nombrePintorColumnaEnvio(item) : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="VER ENVÍO"
        size="lg"
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        {item && dir ? (
          <div className={FLEX_COL_GAP_4_CLASS}>
            <ModalSeccionLectura titulo="ENVÍO">
              <LineaLecturaModal
                etiqueta="SUCURSAL"
                valor={etiquetaSucursalEnvio(item.sucursal)}
              />
              <LineaLecturaModal
                etiqueta="FECHA"
                valor={formatIsoYmdDdMmYyyyArgentina(item.fechaEnvioIso)}
                tabular
              />
              <div className={LINEA_DOBLE_CLASS}>
                <LineaLecturaModal etiqueta="HORA DESDE" valor={item.horaDesde} tabular />
                <LineaLecturaModal etiqueta="HORA HASTA" valor={item.horaHasta} tabular />
              </div>
              <LineaLecturaModal
                etiqueta="PDF"
                valor={
                  item.tienePdf ? (
                    <a
                      href={`/api/envios/${item.id}/comprobante`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={LINK_CLASS}
                    >
                      {item.pdfComprobanteNombre?.trim() || "VER PDF"}
                    </a>
                  ) : (
                    "SIN PDF"
                  )
                }
              />
              <LineaLecturaModal
                etiqueta="FORMA DE PAGO"
                valor={etiquetaFormaPagadoEnvio(item.formaPagado)}
              />
            </ModalSeccionLectura>
            <ModalSeccionLectura titulo="CLIENTE">
              <div className={LINEA_DOBLE_CLASS}>
                <LineaLecturaModal
                  etiqueta="NOMBRE"
                  valor={fmtCelda(nombreDestinatarioEnvio(item))}
                />
                {pintor ? <LineaLecturaModal etiqueta="PINTOR" valor={pintor} /> : null}
              </div>
              <LineaLecturaModal
                etiqueta="TELÉFONO"
                valor={fmtCelda(telefonoEnvio(item))}
                tabular
              />
            </ModalSeccionLectura>
            <ModalSeccionLectura titulo="DIRECCIÓN">
              <LineaLecturaModal etiqueta="PROYECTO" valor={etiquetaNombreProyecto(dir)} />
              <LineaLecturaModal etiqueta="DIRECCIÓN" valor={fmtCelda(calleNum)} />
              <LineaLecturaModal etiqueta="ZONA" valor={fmtCelda(zona)} />
              <LineaLecturaModal
                etiqueta="UBICACIÓN"
                valor={
                  maps ? (
                    <a href={maps} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                      ABRIR EN MAPS
                    </a>
                  ) : (
                    "SIN UBICACIÓN"
                  )
                }
              />
              <LineaLecturaModal
                etiqueta="REFERENCIA"
                valor={fmtCelda(dir.referencia.trim())}
              />
            </ModalSeccionLectura>
          </div>
        ) : null}
      </AppModal>
    </Dialog>
  );
}
