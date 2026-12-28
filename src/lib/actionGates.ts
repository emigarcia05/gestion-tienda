import { PERMISOS, puede } from "@/lib/permisos";
import { esEditor, getRol } from "@/lib/sesion";

/** Fallo de gate compatible con `ActionResult<T>` (sin rama de éxito). */
export type ActionGateFail = { ok: false; error: string };

async function requirePermiso(
  permiso: { simple: boolean; editor: boolean },
  error: string
): Promise<ActionGateFail | null> {
  const rol = await getRol();
  if (!puede(rol, permiso)) return { ok: false, error };
  return null;
}

async function requirePermisoEditor(
  permiso: { simple: boolean; editor: boolean },
  errorModulo: string,
  errorEditor = "Sin permisos de editor."
): Promise<ActionGateFail | null> {
  const gate = await requirePermiso(permiso, errorModulo);
  if (gate) return gate;
  if (!(await esEditor())) return { ok: false, error: errorEditor };
  return null;
}

export function requireFinanzasLectura(): Promise<ActionGateFail | null> {
  return requirePermiso(PERMISOS.finanzas.acceso, "Sin permisos para finanzas.");
}

export function requireEditorFinanzas(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(PERMISOS.finanzas.acceso, "Sin permisos para finanzas.");
}

export function requireMarketingLectura(): Promise<ActionGateFail | null> {
  return requirePermiso(PERMISOS.marketing.acceso, "Sin permisos para marketing.");
}

export function requireEditorMarketing(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(PERMISOS.marketing.acceso, "Sin permisos para marketing.");
}

export function requireFacturacionLectura(): Promise<ActionGateFail | null> {
  return requirePermiso(PERMISOS.facturacion.acceso, "Sin permisos para facturación.");
}

export function requireEstadisticasLectura(): Promise<ActionGateFail | null> {
  return requirePermiso(
    PERMISOS.estadisticasProductos.acceso,
    "Sin permisos para estadísticas de productos."
  );
}

export function requireEditorEstadisticas(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(
    PERMISOS.estadisticasProductos.acceso,
    "Sin permisos para estadísticas de productos."
  );
}

export function requireEditorReposicionCorp(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(
    PERMISOS.reposicionCorp.acceso,
    "Sin permisos para reposición corporativa."
  );
}

/** Administrador · COBROS & DESC. → Descuentos (`PERMISOS.descPromos.acceso`). */
export function requireDescPromosLectura(): Promise<ActionGateFail | null> {
  return requirePermiso(
    PERMISOS.descPromos.acceso,
    "Sin permisos para descuentos y promociones."
  );
}

export function requireEditorDescPromos(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(
    PERMISOS.descPromos.acceso,
    "Sin permisos para descuentos y promociones."
  );
}

/** Lista Propia · Lista Productos (`PERMISOS.tienda.acceso`). */
export function requireTiendaLectura(): Promise<ActionGateFail | null> {
  return requirePermiso(PERMISOS.tienda.acceso, "Sin permisos para lista de productos.");
}

export function requireEditorTienda(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(PERMISOS.tienda.acceso, "Sin permisos para lista de productos.");
}

export function requireConsultaTecnicaLectura(): Promise<ActionGateFail | null> {
  return requirePermiso(PERMISOS.consultaTecnica.acceso, "Sin permisos para Consulta Técnica.");
}

export function requireEditorConsultaTecnica(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(
    PERMISOS.consultaTecnica.acceso,
    "Sin permisos para Consulta Técnica."
  );
}

export function requireAsistenteIaLectura(): Promise<ActionGateFail | null> {
  return requirePermiso(PERMISOS.asistenteIa.acceso, "Sin permisos para Asistente IA.");
}

export function requireEditorAsistenteIa(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(
    PERMISOS.asistenteIa.acceso,
    "Sin permisos para Asistente IA."
  );
}

/** WhatsApp · Prueba. Mutación hacia Meta: módulo + editor. */
export function requireEditorWhatsappPrueba(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(
    PERMISOS.whatsappPrueba.acceso,
    "Sin permisos para la prueba de WhatsApp."
  );
}

/** Gasto eventual desde Balance · Gastos (ya no hay pantalla en Vendedor). */
export function requireCargarGastoEventual(): Promise<ActionGateFail | null> {
  return requirePermiso(
    PERMISOS.ayudaVendedor.cargarGasto,
    "Sin permisos para cargar gasto eventual."
  );
}

/** Lista Prod. Prov. · reglas de descuentos y desc. específico (`gestionarReglasDescuentos` + editor). */
export function requireGestionReglasDescuentos(): Promise<ActionGateFail | null> {
  return requirePermisoEditor(
    PERMISOS.listaPrecios.acciones.gestionarReglasDescuentos,
    "Sin permisos para gestionar reglas de descuentos."
  );
}

/** Envios (Vendedor): `simple` y `editor` pueden leer y mutar. */
export function requireEnvios(): Promise<ActionGateFail | null> {
  return requirePermiso(PERMISOS.envios.acceso, "Sin permisos para envíos.");
}

/** Alta de envío final desde Programados o desde Lista Comprobantes. */
export async function requireEnviosOFacturacion(): Promise<ActionGateFail | null> {
  const rol = await getRol();
  if (puede(rol, PERMISOS.envios.acceso) || puede(rol, PERMISOS.facturacion.acceso)) {
    return null;
  }
  return { ok: false, error: "Sin permisos para envíos." };
}

/**
 * Alta/edición de catálogo `clientes` y `clientes_proyectos` (Envíos o Facturación).
 * Listar/editar/borrar envíos finales: `requireEnvios`. Alta de envío: `requireEnviosOFacturacion`.
 */
export async function requireClientesMutacion(): Promise<ActionGateFail | null> {
  const rol = await getRol();
  if (puede(rol, PERMISOS.envios.acceso) || puede(rol, PERMISOS.facturacion.acceso)) {
    return null;
  }
  return { ok: false, error: "Sin permisos para clientes." };
}
