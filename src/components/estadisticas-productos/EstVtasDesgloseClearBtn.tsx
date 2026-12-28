"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Tacho que vuelve el desglose a SIN DESGLOSE. */
export default function EstVtasDesgloseClearBtn({ onClick }: { onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="primaryIcon"
      size="icon-lg"
      aria-label="Quitar desglose"
      title="Quitar desglose"
      className="est-vtas-desglose-clear-btn"
      onClick={onClick}
    >
      <Trash2 aria-hidden />
    </Button>
  );
}
