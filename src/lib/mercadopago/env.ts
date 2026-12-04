import "server-only";

export type MercadoPagoEnv = {
  accessToken: string;
};

export type MercadoPagoWebhookEnv = {
  secret: string;
};

/**
 * Access Token de prueba. No sale de esta función hacia logs ni hacia el cliente.
 * Un prefijo del token no distingue prueba de producción: el valor lo elige quien
 * lo carga, desde el entorno de prueba de Tus integraciones.
 */
export function leerMercadoPagoEnv(): MercadoPagoEnv | { error: string } {
  const accessToken = (process.env.MERCADOPAGO_ACCESS_TOKEN ?? "").trim();
  if (!accessToken || /\s/.test(accessToken)) {
    return { error: "Falta MERCADOPAGO_ACCESS_TOKEN de prueba en el entorno." };
  }
  return { accessToken };
}

/** Clave del webhook de la aplicación. No sale de esta función. */
export function leerMercadoPagoWebhookEnv(): MercadoPagoWebhookEnv | { error: string } {
  const secret = (process.env.MERCADOPAGO_WEBHOOK_SECRET ?? "").trim();
  if (!secret || /\s/.test(secret)) {
    return { error: "Falta MERCADOPAGO_WEBHOOK_SECRET en el entorno." };
  }
  return { secret };
}
