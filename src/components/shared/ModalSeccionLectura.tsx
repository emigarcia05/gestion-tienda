import type { ReactNode } from "react";
import {
  MODAL_SECCION_TITULO_CLASS,
  MODAL_SECCION_FORM_GAP_2_CLASS,
} from "@/lib/ui-classes";

/** Sección de un modal de solo lectura: título centrado + contenido. */
export default function ModalSeccionLectura({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <section className={MODAL_SECCION_FORM_GAP_2_CLASS}>
      <h3 className={MODAL_SECCION_TITULO_CLASS}>{titulo}</h3>
      {children}
    </section>
  );
}
