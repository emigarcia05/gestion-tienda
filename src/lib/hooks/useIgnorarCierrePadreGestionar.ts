"use client";

import { useRef } from "react";

/** Evita que el Dialog padre se cierre al cerrar un Dialog hijo. */
export function useIgnorarCierrePadreGestionar() {
  const ignoreParentCloseRef = useRef(false);

  function markNestedDialogClosing() {
    ignoreParentCloseRef.current = true;
    queueMicrotask(() => {
      ignoreParentCloseRef.current = false;
    });
  }

  return { ignoreParentCloseRef, markNestedDialogClosing };
}
