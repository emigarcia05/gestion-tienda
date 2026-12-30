import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

import {
  TEXT_SM_LEADING_SNUG_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

/** Dato de solo lectura en modal: etiqueta en negrita y valor en la misma línea. */
export default function LineaLecturaModal({
  etiqueta,
  valor,
  tabular = false,
}: {
  etiqueta: string;
  valor: ReactNode;
  tabular?: boolean;
}) {
  return (
    <p className={TEXT_SM_LEADING_SNUG_FOREGROUND_CLASS}>
      <span className="font-bold">{etiqueta}:</span>{" "}
      <span className={cn(tabular && "tabular-nums")}>{valor}</span>
    </p>
  );
}
