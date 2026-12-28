import { prisma } from "@/lib/prisma";
import {
  ASISTENTE_IA_PLANTILLA_SUPERFICIE_DEFAULT,
  ASISTENTE_IA_SUBMODULO_BUSCAR_CODIGO_IMAGEN,
  ASISTENTE_IA_SUBMODULO_BUSCAR_COLOR_IMAGEN_LEGACY,
  ASISTENTE_IA_SUBMODULO_DISENAR_COLORES,
  getDefaultConfigBuscarColorImagen,
  getDefaultConfigDisenarColores,
  moduloVariableDesdeSubmodulo,
  type AsistenteIaConfigSubmodulo,
  type AsistenteIaModuloVariable,
  type ProdIaDisenoPrompItem,
} from "@/lib/asistenteIa";
import type {
  CrearProdIaDisenoPrompInput,
  EditarProdIaDisenoPrompInput,
} from "@/lib/validations/prodIaDisenoPromp";
import type { ProdIaDisenoCatalogoNombreItem } from "@/lib/prodIaDisenoCatalogos";
import { listarProdIaDisenoCatalogoNombre } from "@/services/prodIaDisenoCatalogos.service";
import { listarProdIaDisenoPrompVars } from "@/services/prodIaDisenoPrompVar.service";
import type { ServiceResult } from "@/types/service.types";

const select = {
  id: true,
  submodulo: true,
  promp: true,
  urlRedireccion: true,
  plantillaSuperficies: true,
} as const;

function mapRow(row: {
  id: string;
  submodulo: string;
  promp: string;
  urlRedireccion: string;
  plantillaSuperficies: string | null;
}): ProdIaDisenoPrompItem {
  return {
    id: row.id,
    submodulo: row.submodulo.trim(),
    promp: row.promp,
    urlRedireccion: row.urlRedireccion.trim(),
    plantillaSuperficies: row.plantillaSuperficies?.trim() || null,
  };
}

function mapDbError(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  ) {
    return "Ya existe un prompt para ese submódulo.";
  }
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: string }).code === "P2025"
  ) {
    return "El registro no existe.";
  }
  return error instanceof Error ? error.message : fallback;
}

function plantillaParaAlta(submodulo: string, valor?: string | null): string | null {
  if (moduloVariableDesdeSubmodulo(submodulo) !== "disenar_colores") {
    return null;
  }
  const t = valor?.trim();
  return t || ASISTENTE_IA_PLANTILLA_SUPERFICIE_DEFAULT;
}

async function configDesdeFila(
  row: ProdIaDisenoPrompItem,
): Promise<AsistenteIaConfigSubmodulo> {
  const variablesAlias = await listarProdIaDisenoPrompVars(row.id);
  return {
    submodulo: row.submodulo,
    promp: row.promp,
    urlRedireccion: row.urlRedireccion,
    variablesAlias,
    plantillaSuperficies: row.plantillaSuperficies,
  };
}

export async function listarProdIaDisenoPromps(): Promise<ProdIaDisenoPrompItem[]> {
  const rows = await prisma.prodIaDisenoPromp.findMany({
    orderBy: { submodulo: "asc" },
    select,
  });
  return rows.map(mapRow);
}

/**
 * Lookup case-insensitive: en BD conviven filas en MAYÚSCULAS (seed/altas viejas)
 * y en Title Case (nombre canónico). Comparar exacto dejaba el prompt sin resolver
 * y el runtime caía al default de código.
 */
export async function getProdIaDisenoPrompPorSubmodulo(
  submodulo: string,
): Promise<ProdIaDisenoPrompItem | null> {
  const row = await prisma.prodIaDisenoPromp.findFirst({
    where: { submodulo: { equals: submodulo.trim(), mode: "insensitive" } },
    select,
  });
  return row ? mapRow(row) : null;
}

/**
 * Config runtime del slot (BD + alias). Si no hay fila, defaults de código.
 * Leer siempre desde acá al copiar/generar para no usar props stale del cliente.
 */
export async function resolverConfigAsistenteIa(
  slot: AsistenteIaModuloVariable,
): Promise<AsistenteIaConfigSubmodulo> {
  if (slot === "disenar_colores") {
    const row = await getProdIaDisenoPrompPorSubmodulo(
      ASISTENTE_IA_SUBMODULO_DISENAR_COLORES,
    );
    if (!row) return getDefaultConfigDisenarColores();
    return configDesdeFila(row);
  }

  const rowNuevo = await getProdIaDisenoPrompPorSubmodulo(
    ASISTENTE_IA_SUBMODULO_BUSCAR_CODIGO_IMAGEN,
  );
  const row =
    rowNuevo ??
    (await getProdIaDisenoPrompPorSubmodulo(
      ASISTENTE_IA_SUBMODULO_BUSCAR_COLOR_IMAGEN_LEGACY,
    ));
  if (!row) return getDefaultConfigBuscarColorImagen();
  return configDesdeFila(row);
}

export type DatosPaginaAsistenteIa = {
  configBuscarCodigo: AsistenteIaConfigSubmodulo;
  configDisenarColores: AsistenteIaConfigSubmodulo;
  catalogo: ProdIaDisenoPrompItem[];
  catalogosDiseno: {
    modosDiseno: ProdIaDisenoCatalogoNombreItem[];
    superficies: ProdIaDisenoCatalogoNombreItem[];
    objetivos: ProdIaDisenoCatalogoNombreItem[];
    estilos: ProdIaDisenoCatalogoNombreItem[];
    combinar: ProdIaDisenoCatalogoNombreItem[];
    luzNatural: ProdIaDisenoCatalogoNombreItem[];
    luzArtificial: ProdIaDisenoCatalogoNombreItem[];
  };
};

/** Configs y catálogos de Buscar Código / Diseñar Colores. */
export async function cargarDatosPaginaAsistenteIa(): Promise<DatosPaginaAsistenteIa> {
  const [
    configBuscarCodigo,
    configDisenarColores,
    catalogo,
    modosDiseno,
    superficies,
    objetivos,
    estilos,
    combinar,
    luzNatural,
    luzArtificial,
  ] = await Promise.all([
    resolverConfigAsistenteIa("buscar_codigo"),
    resolverConfigAsistenteIa("disenar_colores"),
    listarProdIaDisenoPromps(),
    listarProdIaDisenoCatalogoNombre("modo_diseno"),
    listarProdIaDisenoCatalogoNombre("sup_pintar"),
    listarProdIaDisenoCatalogoNombre("objetivo"),
    listarProdIaDisenoCatalogoNombre("estilos"),
    listarProdIaDisenoCatalogoNombre("combinar"),
    listarProdIaDisenoCatalogoNombre("luz_natural"),
    listarProdIaDisenoCatalogoNombre("luz_artificial"),
  ]);

  return {
    configBuscarCodigo,
    configDisenarColores,
    catalogo,
    catalogosDiseno: {
      modosDiseno,
      superficies,
      objetivos,
      estilos,
      combinar,
      luzNatural,
      luzArtificial,
    },
  };
}

export async function crearProdIaDisenoPromp(
  input: CrearProdIaDisenoPrompInput,
): Promise<ServiceResult<ProdIaDisenoPrompItem>> {
  try {
    const row = await prisma.prodIaDisenoPromp.create({
      data: {
        submodulo: input.submodulo.trim(),
        promp: input.promp.trim(),
        urlRedireccion: input.urlRedireccion.trim(),
        plantillaSuperficies: plantillaParaAlta(
          input.submodulo,
          input.plantillaSuperficies,
        ),
      },
      select,
    });
    return { success: true, data: mapRow(row) };
  } catch (error) {
    return { success: false, error: mapDbError(error, "No se pudo crear el prompt.") };
  }
}

export async function editarProdIaDisenoPromp(
  input: EditarProdIaDisenoPrompInput,
): Promise<ServiceResult<ProdIaDisenoPrompItem>> {
  try {
    const existing = await prisma.prodIaDisenoPromp.findUnique({
      where: { id: input.id },
      select: { submodulo: true },
    });
    if (!existing) {
      return { success: false, error: "El registro no existe." };
    }

    const esDisenar =
      moduloVariableDesdeSubmodulo(existing.submodulo) === "disenar_colores";

    const row = await prisma.prodIaDisenoPromp.update({
      where: { id: input.id },
      data: {
        promp: input.promp.trim(),
        urlRedireccion: input.urlRedireccion.trim(),
        plantillaSuperficies: esDisenar
          ? plantillaParaAlta(existing.submodulo, input.plantillaSuperficies)
          : null,
      },
      select,
    });
    return { success: true, data: mapRow(row) };
  } catch (error) {
    return { success: false, error: mapDbError(error, "No se pudo guardar el prompt.") };
  }
}

export async function eliminarProdIaDisenoPromp(
  id: string,
): Promise<ServiceResult<{ id: string }>> {
  try {
    await prisma.prodIaDisenoPromp.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (error) {
    return { success: false, error: mapDbError(error, "No se pudo eliminar el prompt.") };
  }
}
