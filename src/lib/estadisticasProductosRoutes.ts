import { APP_ROUTES } from "./appRoutes";

/**
 * Rutas del módulo **ESTADÍSTICAS** (área Administrador): VENTAS.
 * Carga de Datos y Configuración se eliminaron; esas URLs redirigen a VENTAS.
 */
export const ESTADISTICAS_PRODUCTOS_ROUTES = {
  estadisticasVtas: APP_ROUTES.administrador.estadisticas.ventas,
} as const;
