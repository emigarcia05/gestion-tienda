import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const LABEL_CLASS = "text-right font-medium text-sm";

interface Props {
  id: string;
  label: string;
  labelClassName?: string;
  children: ReactNode;
}

/** Fila de modal: etiqueta a la derecha y control a la izquierda. */
export default function ModalFormRow({ id, label, labelClassName, children }: Props) {
  return (
    <>
      <Label htmlFor={id} className={cn(LABEL_CLASS, labelClassName)}>
        {label}
      </Label>
      <div className="min-w-0">{children}</div>
    </>
  );
}
