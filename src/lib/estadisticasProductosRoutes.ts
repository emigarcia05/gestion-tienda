import { APP_ROUTES } from "./appRoutes";

/**
 * Rutas del módulo **ESTADÍSTICAS** (área Administrador): Vtas por Prod., Vtas, Ptos y Cobros y Vtas & Proyecciones.
 * Carga de Datos y Configuración se eliminaron; esas URLs redirigen a Vtas por Prod.
 */
export const ESTADISTICAS_PRODUCTOS_ROUTES = {
  estadisticasVtas: APP_ROUTES.administrador.estadisticas.ventas,
  vtasPtosCobros: APP_ROUTES.administrador.estadisticas.vtasPtosCobros,
  proyecciones: APP_ROUTES.administrador.estadisticas.proyecciones,
} as const;
