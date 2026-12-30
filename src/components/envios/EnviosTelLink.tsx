"use client";

import { Phone } from "lucide-react";
import { hrefTelEnvio } from "@/lib/envios";
import {
  CATALOGO_FINDER_COLUMN_NOVO_BUTTON_CLASS,
  INLINE_FLEX_CENTER_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export default function EnviosTelLink({ cel }: { cel: string }) {
  const texto = cel.trim();
  if (texto === "") return null;
  const href = hrefTelEnvio(texto);
  return (
    <a
      href={href}
      title={texto}
      aria-label={`Llamar ${texto}`}
      className={cn(
        INLINE_FLEX_CENTER_CLASS,
        CATALOGO_FINDER_COLUMN_NOVO_BUTTON_CLASS
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <Phone className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
    </a>
  );
}
