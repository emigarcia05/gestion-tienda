import { APP_ROUTES } from "./appRoutes";

/**
 * Rutas del módulo **ESTADÍSTICAS** (área Administrador): Vtas por Prod. y Vtas, Ptos y Cobros.
 * Carga de Datos y Configuración se eliminaron; esas URLs redirigen a Vtas por Prod.
 */
export const ESTADISTICAS_PRODUCTOS_ROUTES = {
  estadisticasVtas: APP_ROUTES.administrador.estadisticas.ventas,
  vtasPtosCobros: APP_ROUTES.administrador.estadisticas.vtasPtosCobros,
} as const;
