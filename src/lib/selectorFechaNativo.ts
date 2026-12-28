/** Abre el calendario nativo de un `<input type="date">`. */
export function abrirSelectorFechaNativo(el: HTMLInputElement | null): void {
  if (!el) return;
  try {
    void el.showPicker?.();
  } catch {
    el.click();
  }
}
