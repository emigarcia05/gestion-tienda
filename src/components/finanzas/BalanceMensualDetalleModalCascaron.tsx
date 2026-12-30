"use client";

import type { ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import {
  BALANCE_MODAL_SUBTITULO_CLASS,
  BALANCE_MODAL_CUERPO_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitulo: string;
  onVolver?: () => void;
  children: ReactNode;
}

/** Cascarón de los drill-down Ventas / CV-CF / resultado del Balance mensual. */
export default function BalanceMensualDetalleModalCascaron({
  open,
  onOpenChange,
  title,
  subtitulo,
  onVolver,
  children,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title={title}
        size="xl"
        className="max-w-4xl"
        bodyClassName="flex flex-col min-h-0 max-h-[min(32rem,62vh)]"
        scrollBody={false}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (onVolver) onVolver();
              else onOpenChange(false);
            }}
          >
            Volver
          </Button>
        }
      >
        <div className={BALANCE_MODAL_CUERPO_CLASS}>
          {subtitulo ? <p className={BALANCE_MODAL_SUBTITULO_CLASS}>{subtitulo}</p> : null}
          {children}
        </div>
      </AppModal>
    </Dialog>
  );
}
