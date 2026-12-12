/**
 * Configuración central de permisos por rol.
 *
 * Cada clave representa un elemento de la UI.
 * Modificá este archivo para controlar qué ve cada rol.
 *
 * Roles disponibles: "simple" | "editor"
 * El rol se fija al ingresar en `/ingresar` (usuario + contraseña): `editor` si el usuario
 * tiene habilitado el módulo **Administrador** (`finanzas`), si no `simple`.
 */

export type Rol = "simple" | "editor";

export const PERMISOS = {

  // ─── Página /proveedores (y submódulos en sidebar) ─────────────────────────
  proveedores: {
    /** Lectura de precios sugeridos en el botón de Crear comprobante. Ya no hay función en el sidenav. */
    sugeridos:       { simple: true,  editor: true },
    listaPrecios:   { simple: false, editor: true },
    comparacionCat: { simple: false, editor: true },
    lista:           { simple: false, editor: true },
    acciones: {
      nuevoProveedor: { simple: false, editor: true },
      importarLista:  { simple: false, editor: true },
    },
    tabla: {
      codProdProv:         { simple: false, editor: true  },
      codExt:              { simple: false, editor: true  },
      descripcion:         { simple: true,  editor: true  },
      proveedor:           { simple: true,  editor: true  },
      precioLista:         { simple: false, editor: true  },
      precioVentaSugerido: { simple: true,  editor: true  },
      descuentoRubro:      { simple: false, editor: true  },
      descuentoCantidad:   { simple: false, editor: true  },
      cxTransporte:        { simple: false, editor: true  },
      precioCompraFinal:   { simple: false, editor: true  },
      disponible:          { simple: false, editor: true  },
    },
  },

  // ─── Página /proveedores/lista-precios ──────────────────────────────────────
  listaPrecios: {
    acciones: {
      importarLista:   { simple: false, editor: true },
      edicionMasiva:  { simple: false, editor: true },
      gestionarReglasDescuentos: { simple: false, editor: true },
      gestionarCotizacionUsd: { simple: false, editor: true },
    },
  },

  // ─── Página /proveedores/comparacion-categorias ─────────────────────────────
  comparacionCategorias: {
    acceso:  { simple: false, editor: true },
    editar:  { simple: false, editor: true }, // CRUD categorías/subcategorías/presentaciones y asignar productos
  },

  // ─── Módulo /administrador/productos/px-competencia (Precios Competencia) ───────────────────────
  competenciaPrecios: {
    acceso: { simple: false, editor: true },
    editar: { simple: false, editor: true }, // CRUD competidores + sincronizar precios desde webs
  },

  // ─── Px Listas + Px Competencia + CX PROD. en Cx Compra ───────────────────
  cxPxTienda: {
    /** Px Listas (/administrador/productos/px-listas), Px Competencia (/administrador/productos/px-competencia), edición CX PROD. y Exportar Cx en Cx Compra. */
    acceso: { simple: false, editor: true },
  },

  // ─── Cx Compra /administrador/productos/cx-compra (y submódulos en sidebar) ──────────────────────────────
  tienda: {
    /** Cx Compra (/administrador/productos/cx-compra). Módulo Análisis de Precios — solo editor. */
    acceso: { simple: false, editor: true },
    /** Calc. Tintométrico y Calc. Litros (/ventas/ventas/px-tintometrico, /ventas/herramientas/calculadora-lts). */
    tintoLts: { simple: true, editor: true },
    tabla: {
      codItem:      { simple: false, editor: true },
      descripcion:  { simple: true,  editor: true },
      costo:        { simple: false, editor: true },
      proveedorDux: { simple: false, editor: true },
      rubro:        { simple: true,  editor: true },
      subRubro:     { simple: true,  editor: true },
      vinculado: { simple: true, editor: true },
      /** Abrir modal de vínculos (doble clic). Pantalla solo editor; vincular/desvincular en Action con `esEditor()`. */
      vinculos: { simple: false, editor: true },
    },
  },

  // ─── Página /stock ────────────────────────────────────────────────────────
  stock: {
    acceso: { simple: true, editor: true },
  },

  // ─── Módulo /ventas/compras ──────────────────────────────────────────────────────
  pedidos: {
    acceso: { simple: true, editor: true },
  },

  // ─── Gasto eventual (Balance · Gastos). Sin módulo en el sidenav de Vendedor. ──
  ayudaVendedor: {
    /** Misma capacidad que **GASTO EVENTUAL** en `/finanzas/balance/gastos`; `simple` y `editor`. */
    cargarGasto: { simple: true, editor: true },
  },

  // ─── Módulo Envios (Vendedor) ─────────────────────────────────────────────
  envios: {
    /** CRUD de clientes, direcciones y envío final. Flujo vendedor (`simple` + `editor`). */
    acceso: { simple: true, editor: true },
  },

  // ─── Área /finanzas (deuda proveedores, tesorería, balance, etc.) ────────
  finanzas: {
    acceso: { simple: true, editor: true },
  },

  // ─── Módulo /administrador/estadisticas ─────────────────────────────────────────
  estadisticasProductos: {
    acceso: { simple: true, editor: true },
  },

  // ─── Área /marketing ──────────────────────────────────────────────────────
  marketing: {
    /** Libre acceso de lectura/navegación; mutaciones CRUD siguen con `esEditor()`. */
    acceso: { simple: true, editor: true },
  },

  // ─── Módulo /ventas/ventas ────────────────────────────────────────────────────
  facturacion: {
    /** Acceso al área: leer y emitir comprobantes (sin clave de editor). */
    acceso: { simple: true, editor: true },
  },

  // ─── Administración · USU. & SUC. (`/administrador/usuarios/*`) ─────────────────────
  usuarios: {
    /** Usuarios y sucursales. Solo editor. */
    acceso: { simple: false, editor: true },
  },

  // ─── Administración · REPOSICION CORP. ─────────────────────────────────
  reposicionCorp: {
    /** Catálogo `prod_ped_reposicion_corp`. Solo editor. */
    acceso: { simple: false, editor: true },
  },

  // ─── Administración · COBROS & DESC. · Descuentos (`/administrador/cobros-desc/descuentos`) ──
  descPromos: {
    /** Catálogo `desc_promo`. Solo editor. */
    acceso: { simple: false, editor: true },
  },

  // ─── Administrador · WhatsApp · Prueba (número de prueba de Meta) ──────────
  whatsappPrueba: {
    /** Enviar un texto por Cloud API. Solo editor. No es el teléfono de la sucursal. */
    acceso: { simple: false, editor: true },
  },

  // ─── Ventas · HERRAMIENTAS · Consulta Técnica ─────────────────────────────
  consultaTecnica: {
    /** Leer fichas de pintura. Alta y edición: solo editor (`esEditor`). */
    acceso: { simple: true, editor: true },
  },

  // ─── Módulo Asistente IA (Vendedor) ────────────────────────────────────────
  asistenteIa: {
    /** Acceso al módulo (vendedor/`simple` + editor). CRUD de prompts: solo editor (`esEditor`). */
    acceso: { simple: true, editor: true },
  },

} as const;

/**
 * Helper para verificar si un rol tiene permiso para un elemento.
 * Uso: puede(rol, PERMISOS.tienda.tabla.costo)
 */
export function puede(rol: Rol, permiso: { simple: boolean; editor: boolean }): boolean {
  return permiso[rol];
}
