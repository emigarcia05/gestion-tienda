/** Reemplaza caracteres no válidos para nombres de archivo (Windows y WhatsApp). */
export function sanitizeFilenamePart(s: string): string {
  return s.replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_").trim();
}
