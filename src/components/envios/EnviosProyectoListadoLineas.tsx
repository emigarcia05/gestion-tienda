"use client";

import { partesProyectoEnvioListado, type EnviosDireccionItem } from "@/lib/envios";
import { cn } from "@/lib/utils";
import {
  MIN_W_0_FLEX_1_CLASS,
  TEXT_SM_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

interface Props {
  dir: EnviosDireccionItem;
  className?: string;
}

export default function EnviosProyectoListadoLineas({ dir, className }: Props) {
  const partes = partesProyectoEnvioListado(dir);
  const title = [partes.nombre, partes.direccion, partes.referencia]
    .filter((s) => s !== "")
    .join(" ");
  return (
    <div
      className={cn(MIN_W_0_FLEX_1_CLASS, "flex flex-col gap-0.5", TEXT_SM_FOREGROUND_CLASS, className)}
      title={title}
    >
      {partes.nombre !== "" ? (
        <span className={cn("break-words", "font-bold")}>{partes.nombre}</span>
      ) : null}
      {partes.direccion !== "" ? <span className="break-words">{partes.direccion}</span> : null}
      {partes.referencia !== "" ? (
        <span className="break-words">({partes.referencia})</span>
      ) : null}
    </div>
  );
}
