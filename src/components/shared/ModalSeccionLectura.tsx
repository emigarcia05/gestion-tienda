import type { ReactNode } from "react";
import { MODAL_SECCION_TITULO_CLASS } from "@/lib/ui-classes";

/** Sección de un modal de solo lectura: título centrado + contenido. */
export default function ModalSeccionLectura({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <section className="modal-seccion-formulario flex flex-col gap-2">
      <h3 className={MODAL_SECCION_TITULO_CLASS}>{titulo}</h3>
      {children}
    </section>
  );
}
