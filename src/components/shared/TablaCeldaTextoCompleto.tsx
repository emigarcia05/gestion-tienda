"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Cartel = {
  texto: string;
  top: number;
  left: number;
};

function textoDeCelda(td: HTMLElement): string {
  const partes: string[] = [];
  const walker = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
  let nodo: Node | null = walker.nextNode();
  while (nodo) {
    const padre = nodo.parentElement;
    if (padre && !padre.closest("button, input, textarea, select, svg")) {
      const trozo = nodo.textContent?.replace(/\s+/g, " ").trim() ?? "";
      if (trozo) partes.push(trozo);
    }
    nodo = walker.nextNode();
  }
  return partes.join(" ").replace(/\s+/g, " ").trim();
}

function celdaRecortada(td: HTMLElement): boolean {
  if (td.scrollHeight > td.clientHeight + 1 || td.scrollWidth > td.clientWidth + 1) return true;
  const hijos = td.querySelectorAll<HTMLElement>("span, p, div");
  for (const hijo of hijos) {
    if (hijo.closest("button, input, textarea, select")) continue;
    if (hijo.scrollHeight > hijo.clientHeight + 1 || hijo.scrollWidth > hijo.clientWidth + 1) {
      return true;
    }
  }
  return false;
}

/**
 * En cualquier tabla `.tabla-gestion-compacta`, si el texto de la celda no entra,
 * el hover muestra el texto completo.
 */
export default function TablaCeldaTextoCompleto() {
  const [cartel, setCartel] = useState<Cartel | null>(null);
  const celdaRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function ocultar() {
      celdaRef.current = null;
      setCartel(null);
    }

    function mostrar(td: HTMLElement) {
      if (!celdaRecortada(td)) {
        if (celdaRef.current === td) ocultar();
        return;
      }
      const texto = textoDeCelda(td);
      if (!texto) {
        ocultar();
        return;
      }
      celdaRef.current = td;
      const rect = td.getBoundingClientRect();
      const margen = 8;
      const ancho = Math.min(448, window.innerWidth - margen * 2);
      let left = rect.left;
      if (left + ancho > window.innerWidth - margen) {
        left = Math.max(margen, window.innerWidth - margen - ancho);
      }
      const altoEstimado = 16 + Math.ceil(texto.length / 52) * 16;
      const cabeAbajo = rect.bottom + 6 + altoEstimado <= window.innerHeight - margen;
      const top = cabeAbajo ? rect.bottom + 6 : Math.max(margen, rect.top - 6 - altoEstimado);
      setCartel({ texto, top, left });
    }

    function alEntrar(evento: Event) {
      const destino = evento.target;
      if (!(destino instanceof Element)) return;
      const td = destino.closest(".tabla-gestion-compacta tbody td");
      if (!(td instanceof HTMLElement)) return;
      if (td === celdaRef.current) return;
      mostrar(td);
    }

    function alSalir(evento: MouseEvent) {
      const hacia = evento.relatedTarget;
      if (hacia instanceof Element && hacia.closest(".tabla-gestion-compacta tbody td")) return;
      ocultar();
    }

    document.addEventListener("mouseover", alEntrar);
    document.addEventListener("mouseout", alSalir);
    window.addEventListener("scroll", ocultar, true);
    window.addEventListener("resize", ocultar);
    return () => {
      document.removeEventListener("mouseover", alEntrar);
      document.removeEventListener("mouseout", alSalir);
      window.removeEventListener("scroll", ocultar, true);
      window.removeEventListener("resize", ocultar);
    };
  }, []);

  if (!cartel) return null;

  return (
    <div
      role="tooltip"
      className={cn(
        "pointer-events-none fixed z-[100] max-w-[28rem] rounded-md border border-primary",
        "bg-card px-3 py-2 text-left text-xs leading-snug break-words text-foreground shadow-md",
      )}
      style={{ top: cartel.top, left: cartel.left }}
    >
      {cartel.texto}
    </div>
  );
}
