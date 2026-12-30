"use client";

import {
  TD_DATOS_DERECHA_CLASS,
  W_8REM_TEXT_RIGHT_CLASS,
} from "@/lib/ui-classes";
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
import AppModal from "@/components/shared/AppModal";
import { fmtPrecio } from "@/lib/format";
import type {
  DetalleMcAnalisisCat,
  DetallePorcAnalisisCat,
} from "@/services/analisisCatFamilias.service";

export type InfoCalculoFamiliaAnalisisCat =
  | {
      tipo: "porc";
      familiaNombre: string;
      valor: number;
      detalle: DetallePorcAnalisisCat;
    }
  | {
      tipo: "mc";
      familiaNombre: string;
      valor: number;
      detalle: DetalleMcAnalisisCat;
    };

function fmtVolumen(valor: number): string {
  return valor.toLocaleString("es-AR", { maximumFractionDigits: 4 });
}

function fmtPorc(valor: number): string {
  return `${valor.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

function fmtNumero(valor: number): string {
  return valor.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function cuentaPorc(detalle: DetallePorcAnalisisCat, valor: number): string {
  const partes = detalle.terminos.map(
    (termino) => `${fmtVolumen(termino.volumen)} × ${fmtNumero(termino.porcUtilidad)}`,
  );
  return `(${partes.join(" + ")}) / ${fmtVolumen(detalle.volumenTotal)} = ${fmtPorc(valor)}`;
}

function cuentaMc(detalle: DetalleMcAnalisisCat, valor: number): string {
  const partes = detalle.terminos.map((termino) => {
    const fraccion = fmtNumero(termino.porcUtilidad / 100);
    return `${fmtVolumen(termino.volumen)} × ${fraccion} × ${fmtPrecio(termino.pxLista)}`;
  });
  return `(${partes.join(" + ")}) / ${fmtVolumen(detalle.volumenTotal)} = $${fmtPrecio(valor)}`;
}

interface Props {
  info: InfoCalculoFamiliaAnalisisCat | null;
  onOpenChange: (open: boolean) => void;
}

/** Desglose de PORC. UTILIDAD o M.C. PONDERADO de una familia. */
export default function DetalleCalculoFamiliaAnalisisCatModal({ info, onOpenChange }: Props) {
  const esMc = info?.tipo === "mc";
  const titulo = esMc ? "M.C. PONDERADO" : "PORC. UTILIDAD";
  const cuenta =
    info == null
      ? ""
      : info.tipo === "mc"
        ? cuentaMc(info.detalle, info.valor)
        : cuentaPorc(info.detalle, info.valor);

  return (
    <Dialog open={info != null} onOpenChange={onOpenChange}>
      <AppModal
        size="lg"
        padding="sm"
        title={titulo}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        {info ? (
          <div className="flex flex-col gap-3 text-sm text-foreground">
            <p className="text-center font-semibold">{info.familiaNombre}</p>
            <p className="text-center text-xs">
              {esMc
                ? "Cada presentación entra una sola vez. El aporte es su volumen por el porcentaje de utilidad, tomado como fracción, por el PX de la lista 1 - GENERAL."
                : "Cada presentación entra una sola vez, con el promedio de utilidad de sus ítems de la lista 1 - GENERAL, y pesa por su volumen."}
            </p>
            <Table variant="compact" scrollX={false} className="tabla-gestion-compacta">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>PRESENTACIÓN</TableHead>
                  <TableHead className="w-[6rem] text-right">VOLUMEN</TableHead>
                  <TableHead className={W_8REM_TEXT_RIGHT_CLASS}>PORC.</TableHead>
                  {esMc ? <TableHead className={W_8REM_TEXT_RIGHT_CLASS}>PX</TableHead> : null}
                  <TableHead className={W_8REM_TEXT_RIGHT_CLASS}>APORTE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {info.tipo === "mc"
                  ? info.detalle.terminos.map((termino) => (
                      <TableRow key={termino.presentacionTexto}>
                        <TableCell className="celda-datos">{termino.presentacionTexto}</TableCell>
                        <TableCell className={TD_DATOS_DERECHA_CLASS}>
                          {fmtVolumen(termino.volumen)}
                        </TableCell>
                        <TableCell className={TD_DATOS_DERECHA_CLASS}>
                          {fmtPorc(termino.porcUtilidad)}
                        </TableCell>
                        <TableCell className={TD_DATOS_DERECHA_CLASS}>
                          {`$${fmtPrecio(termino.pxLista)}`}
                        </TableCell>
                        <TableCell className={TD_DATOS_DERECHA_CLASS}>
                          {`$${fmtPrecio(termino.volumen * (termino.porcUtilidad / 100) * termino.pxLista)}`}
                        </TableCell>
                      </TableRow>
                    ))
                  : info.detalle.terminos.map((termino) => (
                      <TableRow key={termino.presentacionTexto}>
                        <TableCell className="celda-datos">{termino.presentacionTexto}</TableCell>
                        <TableCell className={TD_DATOS_DERECHA_CLASS}>
                          {fmtVolumen(termino.volumen)}
                        </TableCell>
                        <TableCell className={TD_DATOS_DERECHA_CLASS}>
                          {fmtPorc(termino.porcUtilidad)}
                        </TableCell>
                        <TableCell className={TD_DATOS_DERECHA_CLASS}>
                          {fmtNumero(termino.volumen * termino.porcUtilidad)}
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
            <p className="break-words text-center text-xs font-semibold tabular-nums">{cuenta}</p>
          </div>
        ) : null}
      </AppModal>
    </Dialog>
  );
}
