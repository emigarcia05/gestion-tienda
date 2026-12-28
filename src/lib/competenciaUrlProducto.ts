/** Si la URL no empieza con `http`, antepone `https://`. */
export function urlProductoConPrefijoHttps(url: string): string {
  return url.startsWith("http") ? url : `https://${url}`;
}
