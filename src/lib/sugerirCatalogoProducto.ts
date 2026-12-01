import { escaparRegexLiteral } from "@/lib/estPorProdColores";
import {
  esTerminacionProdLista,
  TERMINACIONES_PROD_LISTA,
  type TerminacionProdListaValor,
} from "@/lib/prodListaTerminacion";

/** Nombre de un catálogo que se puede detectar dentro de la descripción. */
export type CatalogoSugerible = {
  id: string;
  nombre: string;
};

export type RubroSugerible = CatalogoSugerible & {
  subRubros: CatalogoSugerible[];
};

export type MarcaSugerible = CatalogoSugerible & {
  lineas: CatalogoSugerible[];
};

export type CatalogosSugerenciaProducto = {
  rubros: RubroSugerible[];
  marcas: MarcaSugerible[];
  colores: CatalogoSugerible[];
  presentaciones: CatalogoSugerible[];
};

/** Ids que la descripción alcanza a nombrar. `null` = ese dato no aparece. */
export type SugerenciaCatalogoProducto = {
  idRubro: string | null;
  idSubRubro: string | null;
  idMarca: string | null;
  idMarcaLinea: string | null;
  idColor: string | null;
  idPresentacion: string | null;
  terminacion: TerminacionProdListaValor | null;
};

export const CAMPOS_SUGERIDOS_PRODUCTO = [
  "idRubro",
  "idSubRubro",
  "idMarca",
  "idMarcaLinea",
  "idColor",
  "idPresentacion",
  "terminacion",
] as const;

export type CampoSugeridoProducto = (typeof CAMPOS_SUGERIDOS_PRODUCTO)[number];

type CamposConSugerencia = {
  descripcion: string;
  idRubro: string;
  idSubRubro: string;
  idMarca: string;
  idMarcaLinea: string;
  idColor: string;
  idPresentacion: string;
  terminacion: string;
};

/** Unifica `''` y `"` para que «1''» y «1"» coincidan, igual que el match de presentación. */
function normalizarPulgadas(valor: string): string {
  return valor
    .replace(/\u2033/g, '"')
    .replace(/\u2036/g, '"')
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/(?:'|′|´|ʼ){2}/g, '"');
}

function textoMatch(valor: string, pulgadas: boolean): string {
  const base = valor.toLocaleUpperCase("es-AR").trim();
  return pulgadas ? normalizarPulgadas(base) : base;
}

/**
 * Primer catálogo cuyo nombre aparece como palabra (MAYÚSCULAS, límite de palabra).
 * Gana el nombre más largo. Si empatan, el primero en orden alfabético.
 */
export function matchNombreMasLargo(
  descripcion: string | null | undefined,
  items: readonly CatalogoSugerible[],
  pulgadas = false
): CatalogoSugerible | null {
  const haystack = textoMatch(descripcion ?? "", pulgadas);
  if (!haystack || items.length === 0) return null;

  const ordenados = [...items].sort((a, b) => {
    const an = a.nombre.trim();
    const bn = b.nombre.trim();
    return bn.length - an.length || an.localeCompare(bn, "es");
  });

  for (const item of ordenados) {
    const nombre = textoMatch(item.nombre, pulgadas);
    if (!nombre) continue;
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escaparRegexLiteral(nombre)}(?![\\p{L}\\p{N}])`,
      "iu"
    );
    if (pattern.test(haystack)) return item;
  }
  return null;
}

type PadreConHijos = {
  id: string;
  nombre: string;
  hijos: CatalogoSugerible[];
};

/**
 * Si el texto nombra al padre, el hijo se busca solo entre los suyos.
 * Si no, el hijo se usa cuando ese nombre pertenece a un solo padre.
 */
function matchPadreHijo(
  descripcion: string,
  padres: readonly PadreConHijos[]
): { idPadre: string | null; idHijo: string | null } {
  const vacio = { idPadre: null, idHijo: null };
  const padre = matchNombreMasLargo(descripcion, padres);
  if (padre) {
    const hijos = padres.find((item) => item.id === padre.id)?.hijos ?? [];
    return { idPadre: padre.id, idHijo: matchNombreMasLargo(descripcion, hijos)?.id ?? null };
  }

  let mejorNombre = "";
  for (const item of padres) {
    const hijo = matchNombreMasLargo(descripcion, item.hijos);
    if (!hijo) continue;
    const nombre = hijo.nombre.trim();
    if (
      nombre.length > mejorNombre.length ||
      (nombre.length === mejorNombre.length && nombre.localeCompare(mejorNombre, "es") < 0)
    ) {
      mejorNombre = nombre;
    }
  }
  if (!mejorNombre) return vacio;

  const clave = textoMatch(mejorNombre, false);
  const dueños = padres.filter((item) =>
    item.hijos.some((hijo) => textoMatch(hijo.nombre, false) === clave)
  );
  if (dueños.length !== 1) return vacio;
  const dueno = dueños[0];
  if (!dueno) return vacio;
  const hijo = dueno.hijos.find((item) => textoMatch(item.nombre, false) === clave);
  return { idPadre: dueno.id, idHijo: hijo?.id ?? null };
}

/** Rubro, sub-rubro, marca, línea, color, presentación y terminación leídos de la descripción. */
export function sugerirCatalogoDesdeDescripcion(
  descripcion: string | null | undefined,
  catalogos: CatalogosSugerenciaProducto
): SugerenciaCatalogoProducto {
  const texto = descripcion ?? "";
  const rubro = matchPadreHijo(
    texto,
    catalogos.rubros.map((item) => ({ id: item.id, nombre: item.nombre, hijos: item.subRubros }))
  );
  const marca = matchPadreHijo(
    texto,
    catalogos.marcas.map((item) => ({ id: item.id, nombre: item.nombre, hijos: item.lineas }))
  );
  const color = matchNombreMasLargo(texto, catalogos.colores);
  const presentacion = matchNombreMasLargo(texto, catalogos.presentaciones, true);
  const terminacion = matchNombreMasLargo(
    texto,
    TERMINACIONES_PROD_LISTA.map((nombre) => ({ id: nombre, nombre }))
  );

  return {
    idRubro: rubro.idPadre,
    idSubRubro: rubro.idHijo,
    idMarca: marca.idPadre,
    idMarcaLinea: marca.idHijo,
    idColor: color?.id ?? null,
    idPresentacion: presentacion?.id ?? null,
    terminacion:
      terminacion && esTerminacionProdLista(terminacion.id) ? terminacion.id : null,
  };
}

function hijoDe(
  descripcion: string,
  padres: readonly PadreConHijos[],
  idPadre: string
): string | null {
  const padre = padres.find((item) => item.id === idPadre);
  if (!padre) return null;
  return matchNombreMasLargo(descripcion, padre.hijos)?.id ?? null;
}

function pertenece(padres: readonly PadreConHijos[], idPadre: string, idHijo: string): boolean {
  return padres.find((item) => item.id === idPadre)?.hijos.some((hijo) => hijo.id === idHijo) ?? false;
}

/**
 * Completa los campos que la persona no eligió a mano.
 * Si el sub-rubro o la línea no pertenecen al padre actual, quedan vacíos.
 */
export function aplicarSugerenciaEnCampos<T extends CamposConSugerencia>(
  campos: T,
  catalogos: CatalogosSugerenciaProducto,
  manuales: ReadonlySet<CampoSugeridoProducto>,
  vacioOpcional: string
): T {
  const sug = sugerirCatalogoDesdeDescripcion(campos.descripcion, catalogos);
  const rubros = catalogos.rubros.map((item) => ({
    id: item.id,
    nombre: item.nombre,
    hijos: item.subRubros,
  }));
  const marcas = catalogos.marcas.map((item) => ({
    id: item.id,
    nombre: item.nombre,
    hijos: item.lineas,
  }));

  const idRubro = manuales.has("idRubro") ? campos.idRubro : (sug.idRubro ?? "");
  let idSubRubro = manuales.has("idSubRubro")
    ? campos.idSubRubro
    : (hijoDe(campos.descripcion, rubros, idRubro) ?? vacioOpcional);
  if (idSubRubro !== vacioOpcional && !pertenece(rubros, idRubro, idSubRubro)) {
    idSubRubro = vacioOpcional;
  }

  const idMarca = manuales.has("idMarca") ? campos.idMarca : (sug.idMarca ?? "");
  let idMarcaLinea = manuales.has("idMarcaLinea")
    ? campos.idMarcaLinea
    : (hijoDe(campos.descripcion, marcas, idMarca) ?? vacioOpcional);
  if (idMarcaLinea !== vacioOpcional && !pertenece(marcas, idMarca, idMarcaLinea)) {
    idMarcaLinea = vacioOpcional;
  }

  const idColor = manuales.has("idColor") ? campos.idColor : (sug.idColor ?? vacioOpcional);
  const idPresentacion = manuales.has("idPresentacion")
    ? campos.idPresentacion
    : (sug.idPresentacion ?? vacioOpcional);
  const terminacion = manuales.has("terminacion") ? campos.terminacion : (sug.terminacion ?? vacioOpcional);

  if (
    campos.idRubro === idRubro &&
    campos.idSubRubro === idSubRubro &&
    campos.idMarca === idMarca &&
    campos.idMarcaLinea === idMarcaLinea &&
    campos.idColor === idColor &&
    campos.idPresentacion === idPresentacion &&
    campos.terminacion === terminacion
  ) {
    return campos;
  }

  return { ...campos, idRubro, idSubRubro, idMarca, idMarcaLinea, idColor, idPresentacion, terminacion };
}
