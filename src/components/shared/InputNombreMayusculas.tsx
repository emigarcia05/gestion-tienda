"use client";

import { Input } from "@/components/ui/input";

interface Props {
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

/** Nombre de catálogo GESTIONAR: se escribe en mayúsculas. */
export default function InputNombreMayusculas({
  value,
  onValueChange,
  disabled,
  autoFocus,
}: Props) {
  return (
    <Input
      value={value}
      onChange={(e) => onValueChange(e.target.value.toLocaleUpperCase("es-AR"))}
      placeholder="NOMBRE (SE GUARDARÁ EN MAYÚSCULAS)"
      disabled={disabled}
      autoFocus={autoFocus}
    />
  );
}
