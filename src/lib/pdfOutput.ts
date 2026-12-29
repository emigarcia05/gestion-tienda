/** jsPDF `output("arraybuffer")` a `Uint8Array`. */
export function uint8ArrayDesdeSalidaPdf(buf: ArrayBuffer | Uint8Array): Uint8Array {
  return new Uint8Array(buf instanceof ArrayBuffer ? buf : (buf as unknown as ArrayBuffer));
}
