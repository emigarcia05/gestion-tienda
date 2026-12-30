"use client";

import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BTN_H12_W_FULL_CLASS,
} from "@/lib/ui-classes";

/** CTA Maps a ancho completo de Envios · Conductor. Vacío = deshabilitado. */
export default function EnviosConductorMapsButton({ url }: { url: string }) {
  const href = url.trim();
  if (href !== "") {
    return (
      <Button asChild className={BTN_H12_W_FULL_CLASS}>
        <a href={href} target="_blank" rel="noopener noreferrer">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden />
          Maps
        </a>
      </Button>
    );
  }
  return (
    <Button type="button" className={BTN_H12_W_FULL_CLASS} disabled>
      <MapPin className="h-4 w-4 shrink-0" aria-hidden />
      Maps
    </Button>
  );
}
