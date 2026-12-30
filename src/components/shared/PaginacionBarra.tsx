"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { paginasVisiblesPaginacion } from "@/lib/paginacion";
import { cn } from "@/lib/utils";

import {
  H_7_W_7_CLASS,
} from "@/lib/ui-classes";

type Props = {
  paginaActual: number;
  totalPaginas: number;
} & (
  | { modo: "callback"; onPaginaChange: (pagina: number) => void }
  | { modo: "url"; hrefDePagina: (pagina: number) => string }
);

function BotonNav({
  disabled,
  ariaLabel,
  href,
  onClick,
  children,
}: {
  disabled: boolean;
  ariaLabel: string;
  href?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  if (href != null) {
    return (
      <Button variant="outline" size="icon" className={H_7_W_7_CLASS} asChild disabled={disabled}>
        <Link href={href} aria-label={ariaLabel}>
          {children}
        </Link>
      </Button>
    );
  }
  return (
    <Button
      variant="outline"
      size="icon"
      className={H_7_W_7_CLASS}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {children}
    </Button>
  );
}

/** Barra de paginación compartida por `PaginacionTabla` (URL) y `PaginacionClient` (callback). */
export default function PaginacionBarra(props: Props) {
  const { paginaActual, totalPaginas } = props;
  if (totalPaginas <= 1) return null;

  const paginas = paginasVisiblesPaginacion(paginaActual, totalPaginas);
  const hrefDe = (pagina: number) =>
    props.modo === "url" ? props.hrefDePagina(pagina) : undefined;
  const clickDe = (pagina: number) =>
    props.modo === "callback" ? () => props.onPaginaChange(pagina) : undefined;

  return (
    <div className="flex items-center justify-end gap-1 flex-wrap">
      <BotonNav
        disabled={paginaActual === 1}
        ariaLabel="Primera página"
        href={hrefDe(1)}
        onClick={clickDe(1)}
      >
        <ChevronsLeft className="h-3.5 w-3.5" />
      </BotonNav>
      <BotonNav
        disabled={paginaActual === 1}
        ariaLabel="Página anterior"
        href={hrefDe(paginaActual - 1)}
        onClick={clickDe(paginaActual - 1)}
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </BotonNav>
      {paginas.map((p, i) =>
        p === "..." ? (
          <span key={`ellipsis-${i}`} className="px-1 text-xs text-muted-foreground">
            …
          </span>
        ) : props.modo === "url" ? (
          <Button
            key={p}
            variant={p === paginaActual ? "default" : "outline"}
            size="icon"
            className={cn("h-7 w-7 text-xs", p === paginaActual && "font-semibold")}
            asChild
          >
            <Link href={props.hrefDePagina(p)}>{p}</Link>
          </Button>
        ) : (
          <Button
            key={p}
            variant={p === paginaActual ? "default" : "outline"}
            size="icon"
            className={cn("h-7 w-7 text-xs", p === paginaActual && "font-semibold")}
            onClick={() => props.onPaginaChange(p)}
          >
            {p}
          </Button>
        )
      )}
      <BotonNav
        disabled={paginaActual === totalPaginas}
        ariaLabel="Página siguiente"
        href={hrefDe(paginaActual + 1)}
        onClick={clickDe(paginaActual + 1)}
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </BotonNav>
      <BotonNav
        disabled={paginaActual === totalPaginas}
        ariaLabel="Última página"
        href={hrefDe(totalPaginas)}
        onClick={clickDe(totalPaginas)}
      >
        <ChevronsRight className="h-3.5 w-3.5" />
      </BotonNav>
    </div>
  );
}
