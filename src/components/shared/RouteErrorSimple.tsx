"use client";

import {
  TEXT_SM_MUTED_CLASS,
  TEXT_XS_MUTED_CLASS,
} from "@/lib/ui-classes";

export function RouteErrorSimple({
  mensaje,
  error,
  reset,
}: {
  mensaje: string;
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8">
      <p className={TEXT_SM_MUTED_CLASS}>{mensaje}</p>
      <button
        type="button"
        className="text-sm font-medium text-primary underline"
        onClick={reset}
      >
        Reintentar
      </button>
      {error.digest ? (
        <p className={TEXT_XS_MUTED_CLASS}>Ref: {error.digest}</p>
      ) : null}
    </div>
  );
}
