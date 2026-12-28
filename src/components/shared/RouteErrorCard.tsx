"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function RouteErrorCard({
  error,
  reset,
  titulo,
  descripcion,
  logTag,
  recargarHref,
  accionSecundaria = "Recargar Módulo",
  cascaron = "area",
  log = "prod",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  titulo: string;
  descripcion: string;
  logTag: string;
  recargarHref: string;
  accionSecundaria?: string;
  cascaron?: "area" | "alto";
  log?: "prod" | "siempre-digest-mensaje";
}) {
  const router = useRouter();

  useEffect(() => {
    if (log === "siempre-digest-mensaje") {
      console.error(logTag, "digest:", error.digest, "message:", error.message);
      return;
    }
    if (process.env.NODE_ENV === "production") {
      console.error(logTag, "digest:", error.digest);
    } else {
      console.error(logTag, error);
    }
  }, [error, log, logTag]);

  return (
    <div
      className={cn(
        "flex items-center justify-center p-6",
        cascaron === "alto" ? "h-full min-h-[60vh] flex-col" : "area-page-shell"
      )}
    >
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-sm">
        <h2 className="text-base font-semibold text-foreground">{titulo}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{descripcion}</p>
        {error.digest ? (
          <p className="mt-3 break-all font-mono text-xs text-foreground/80">
            digest: {error.digest}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" onClick={() => reset()}>
            Reintentar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(recargarHref)}
          >
            {accionSecundaria}
          </Button>
        </div>
      </div>
    </div>
  );
}
