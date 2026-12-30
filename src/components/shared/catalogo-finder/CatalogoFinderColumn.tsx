import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  CATALOGO_FINDER_COLUMN_HEADER_CLASS,
  CATALOGO_FINDER_COLUMN_HEADER_COMPACT_CLASS,
  CATALOGO_FINDER_COLUMN_HEADER_SUBTITLE_CLASS,
  CATALOGO_FINDER_COLUMN_HEADER_TITLE_CLASS,
  CATALOGO_FINDER_COLUMN_HEADER_TITULO_CLASS,
  CATALOGO_FINDER_COLUMN_HEADER_TITULO_SUBTITLE_CLASS,
  CATALOGO_FINDER_COLUMN_HEADER_TITULO_TITLE_CLASS,
  CATALOGO_FINDER_COLUMN_NOVO_BUTTON_CLASS,
  CATALOGO_FINDER_COLUMN_NOVO_BUTTON_COMPACT_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  FLEX_MIN_W_0_ITEMS_CENTER_JUSTIFY_END_CLASS,
  MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_CLASS,
} from "@/lib/ui-classes";

export default function CatalogoFinderColumn({
  titulo,
  subtitulo,
  mostrarNuevo,
  onNuevo,
  deshabilitada = false,
  /** Alineación del botón `+` respecto al título (default: derecha, como Catálogo Gastos). */
  nuevoLado = "end",
  /**
   * `finder`: barra `bg-primary` (catálogos).
   * `titulo`: mismo layout, tipografía de título de paso (wizard Envios).
   */
  headerVariant = "finder",
  busqueda,
  children,
  className,
}: {
  titulo: string;
  subtitulo?: string;
  mostrarNuevo: boolean;
  onNuevo?: () => void;
  deshabilitada?: boolean;
  nuevoLado?: "start" | "end";
  headerVariant?: "finder" | "titulo";
  /** Buscador fijo bajo el encabezado, fuera del scroll de las filas. */
  busqueda?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const esTitulo = headerVariant === "titulo";
  const headerCompacto = !subtitulo && !esTitulo;
  const novoClass = headerCompacto
    ? CATALOGO_FINDER_COLUMN_NOVO_BUTTON_COMPACT_CLASS
    : CATALOGO_FINDER_COLUMN_NOVO_BUTTON_CLASS;
  const spacerClass = cn("shrink-0", headerCompacto ? "size-6" : "size-7");

  const botonNuevo = mostrarNuevo ? (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onNuevo}
      className={novoClass}
      title="Nuevo"
      aria-label="Nuevo"
    >
      <Plus className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
    </Button>
  ) : (
    <span className={spacerClass} aria-hidden />
  );

  const tituloBlock = (
    <div className="min-w-0 max-w-full text-center">
      <h2
        className={
          esTitulo
            ? CATALOGO_FINDER_COLUMN_HEADER_TITULO_TITLE_CLASS
            : CATALOGO_FINDER_COLUMN_HEADER_TITLE_CLASS
        }
      >
        {titulo}
      </h2>
      {subtitulo ? (
        <p
          className={
            esTitulo
              ? CATALOGO_FINDER_COLUMN_HEADER_TITULO_SUBTITLE_CLASS
              : CATALOGO_FINDER_COLUMN_HEADER_SUBTITLE_CLASS
          }
        >
          {subtitulo}
        </p>
      ) : null}
    </div>
  );

  const headerClass = esTitulo
    ? CATALOGO_FINDER_COLUMN_HEADER_TITULO_CLASS
    : headerCompacto
      ? CATALOGO_FINDER_COLUMN_HEADER_COMPACT_CLASS
      : CATALOGO_FINDER_COLUMN_HEADER_CLASS;

  return (
    <section
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-lg border bg-card shadow-sm",
        esTitulo && "rounded-none border-0 bg-transparent shadow-none",
        deshabilitada && "opacity-95",
        className
      )}
    >
      <header className={headerClass}>
        {nuevoLado === "start" ? (
          <>
            <div className="flex min-w-0 items-center justify-start">{botonNuevo}</div>
            {tituloBlock}
            <span className="min-w-0" aria-hidden />
          </>
        ) : (
          <>
            <span className="min-w-0" aria-hidden />
            {tituloBlock}
            <div className={FLEX_MIN_W_0_ITEMS_CENTER_JUSTIFY_END_CLASS}>{botonNuevo}</div>
          </>
        )}
      </header>
      {busqueda ? (
        <div className="shrink-0 border-b border-border px-2 py-1.5">{busqueda}</div>
      ) : null}
      <div className={MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_CLASS}>{children}</div>
    </section>
  );
}
