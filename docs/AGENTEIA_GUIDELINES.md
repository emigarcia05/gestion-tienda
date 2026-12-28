# Guía del Agente IA — IA_DISEÑO

Fuente operativa única para modificar datos, scripts o UI del asesor de colores. Complementa `docs/FRONTEND_GUIDELINES.md` y `docs/BACKEND_GUIDELINES.md`. Índice general: [`docs/README.md`](./README.md).

**Lectura mínima antes de cambiar IA Diseño**

1. Este documento
2. [`IA_DISEÑO/REGLAS_NEGOCIO.md`](./IA_DISEÑO/REGLAS_NEGOCIO.md) (si afecta comportamiento del asesor)
3. ADRs vigentes: `001`, `002`, `004` (y `005` docs). `003` es histórico.
4. [`PROMPT_GPT_ASESOR_DISENO_COLORES.md`](./IA_DISEÑO/PROMPT_GPT_ASESOR_DISENO_COLORES.md) solo si se cambia el prompt del GPT

---

## Capas y artefactos

| Capa | Artefacto | Regla |
|------|-----------|-------|
| 1 Oficial | `colores_alba.csv`, `imagenes/` | Solo scraper. No editar a mano. |
| 2 Enriquecimiento | `colores_alba_tip_diseno.csv` | Derivado determinista (`colorScience.ts`). Regenerable. |
| 3 KB IA | `colores_alba_ia.csv` | Merge 1+2 + `texto_conocimiento`. Solo `build:colores-ia`. **Cargar este CSV a la IA.** |
| 4 Agente | `PROMPT_GPT_…` + `REGLAS_NEGOCIO` | Prompt sin docs técnicas. |
| 5 App | UI / APIs | Consume capa 3; conocimiento ≠ proveedor IA. |

Ubicación: `docs/IA_DISEÑO/` (ADR-004).

```
scrape:alba → colores_alba + tip_diseno + imagenes
build:colores-ia → colores_alba_ia
```

```bash
npm run scrape:alba
npm run build:colores-ia
npm run ia-diseno:pipeline   # ambos
```

---

## Reglas de desarrollo

- Tipado, módulos reutilizables, config sin hardcodes dispersos.
- No inventar códigos/nombres/atributos que Alba no publique.
- Colorimetría solo en `scripts/alba-scraper/src/colorScience.ts`.
- Columnas de capa 3: `IA_DISENO_COLS` en `docs/IA_DISEÑO/scripts/config.ts`.
- Cambio arquitectónico → **nuevo ADR** (no editar ADRs cerrados) + entrada en `CHANGELOG.md`.
- Checklist: ¿mantenible? ¿escalable? ¿reutilizable? ¿documentado? ¿respeta las 5 capas? Si no → alternativa.

---

## UI monorepo (capa 5 v1)

- Sidebar **ASISTENTE IA** → **Buscar Código Desde Imagen** (`PERMISOS.asistenteIa.acceso`, **simple + editor**). **GESTION PROMP & URL** y **GESTION DISEÑO** solo **editor**/administrador. Las RSC de Buscar Código y Diseñar cargan configs y catálogos con `cargarDatosPaginaAsistenteIa`.
- Hub de funciones: tiles **`AsistenteIaFuncionTile`** proporción **5:1** (alto:ancho = `aspect-[1/5]`, ancho fijo `w-36`), ícono arriba + label en **MAYÚSCULAS**. Funciones en hub: **BUSCAR CÓDIGO DESDE IMAGEN** + **DISEÑAR COLORES**. Header (solo editor/administrador): **GESTION PROMP & URL** + **GESTION DISEÑO** → modal hub con preguntas 1–7 (**Modo De Diseño** / Objetivos / Estilos / Luz Natural / Luz Artificial / Combinar / Superficies) → CRUD `nombre`+`texto` en tabla unificada **`prod_ia_diseno_catalogo`** (`kind` = `modo_diseno` \| `objetivo` \| `estilos` \| `luz_natural` \| `luz_artificial` \| `combinar` \| `sup_pintar`; `GestionarListaBusquedaBar`, mismo buscador + `+` que Marketing).
- Prompt/URL en tabla **`prod_ia_diseno_promp`** (CRUD: **GESTION PROMP & URL**); la **URL** se usa al buscar. Lookup: **Buscar Código Desde Imagen** (+ legacy **Buscar Color Desde Imagen**) y **Diseñar Colores**. El `submodulo` de BD conviene en distinto casing (filas viejas en MAYÚSCULAS): **toda comparación es case-insensitive** (`mismoSubmoduloPromp` / `moduloVariableDesdeSubmodulo`; en BD `mode: "insensitive"`). Nunca comparar `submodulo` con `===`. El listado muestra el **módulo canónico** (`submoduloCanonicoDesdeBd`), no el texto crudo. **Submódulo** fijo a módulos del hub (`ASISTENTE_IA_SUBMODULOS_PROMP`): en edición solo lectura; en alta `Select` de módulos sin prompt; el rename vía API no está permitido. Al **copiar/generar**, la plantilla se relee desde BD (`resolverConfigAsistenteIa`) para no usar props stale tras editar el prompt.
- **Variables de prompt:** fuentes en código (`ASISTENTE_IA_VARIABLES_PROMPT`, filtradas por módulo). En **Editar Prompt Y Url**: botón **Insertar Variable** (desplegable con token + etiqueta) e, al editar, **Gestionar Variables** (nombre MAYÚSCULA en **`prod_ia_diseno_promp_var`**). Runtime: `expandirValoresConAliasVariables` + `aplicarVariablesAlPrompt`. Tokens canónicos: **`{{RGB}}`**, **`{{MODO_DISENO}}`**, **`{{OBJETIVOS}}`**, **`{{ESTILO}}`**, **`{{ILUMINACION_NATURAL}}`**, **`{{ILUMINACION_ARTIFICIAL}}`**, **`{{COMBINARCON}}`**, **`{{SUPERFICIES}}`**.
- **Bloques opcionales:** `{{#VAR}}…{{/VAR}}` (`omitirBloquesCondicionalesVacios`). Si `VAR` está vacío/whitespace, se elimina el bloque entero antes de sustituir tokens. Sirve para **Combinar** (opcional): el seed de Diseñar Colores envuelve `### Combinar con` + `{{COMBINARCON}}` en `{{#COMBINARCON}}…{{/COMBINARCON}}`. Si el prompt en BD es anterior, hay que envolver a mano (o recrear desde el default).
- **Diseñar Colores:** layout 2 columnas a pantalla completa (`overflow-hidden`, `AsistenteIaDisenarColoresVista`) — **sin foto de referencia**. **Izquierda:** lista de las **7 preguntas** (`PreguntaNavItem`); **derecha:** panel de opciones de la pregunta activa (`overflow-y-auto`). Clic en una pregunta de la izquierda muestra sus opciones a la derecha.
  - **Estado visual de cada pregunta:** sin respuesta → borde `border-border`, texto muted, ícono `Circle`, leyenda «Sin respuesta»; con respuesta → borde `border-primary/40`, fondo `bg-primary/5`, ícono `CheckCircle2`, resumen truncado de la selección; activa (seleccionada) → `bg-primary` / `text-primary-foreground`. Combinar solo cuenta como respondida si hay selección.
  - Orden / reglas:
    1. **Modo De Diseño** — obligatorio, **1** (radio)
    2. **Objetivo De Diseño** — obligatorio, **1** (radio)
    3. **Estilo De Diseño** — obligatorio, **1** (radio)
    4. **Luz Natural** — obligatorio, **1** (radio)
    5. **Luz Artificial** — obligatorio, **1** (radio)
    6. **Combinar** — opcional, **1** (toggle; re-clic desmarca)
    7. **Superficie A Pintar** — obligatorio, hasta **4** (multi + Select **Color A…D**)
  Catálogos en **GESTION DISEÑO** (orden del hub = orden de preguntas): `modo_diseno`, `objetivo`, `estilos`, `luz_natural`, `luz_artificial`, `combinar`, `sup_pintar` — filas en **`prod_ia_diseno_catalogo`** filtradas por `kind`. Cada ítem tiene **`nombre`** (pantalla, MAYÚSCULAS) y **`texto`** (inyección al prompt: **sentence case**, excepto **`combinar` → minúsculas**). **Superficies** son especiales: el `texto` del catálogo + Color A–D se combinan con la **plantilla** de `prod_ia_diseno_promp.plantilla_superficies` (`{{SUPERFICIE}}`, `{{COLOR}}`; una fila por superficie). Resto de variables: `texto` tal cual. Al copiar: `textoCatalogoParaPrompt` + `formatSuperficiesParaPrompt`; variables vacías si no hay selección (p. ej. Combinar). Plantilla seed = **Prompt Maestro** (`buildPromptDisenarColoresDefault`). CTA copia + abre `url_redireccion`.
- **Cuentagotas (cliente):** proceso en pasos — (1) **Abrir Imagen** → selección de color en **`AppModal`** (paso 1 compacto en página: botones + swatch RGB) → `aplicarRgbAlPromptBuscarColor` + clipboard + `url_redireccion`; (2) pegar respuesta IA → **Generar Pdf** (`generarPdfAproximacionCodigoImagen`: **una hoja A4**, bandas título 5% / imagen 30% / colores 30% / texto 15% / logo 20%; imagen con marcador/flecha/swatch RGB y 5 filas color–nombre–código–aproximación–URL). Imagen **no** se persiste en servidor.
- Prompt seed: tabla **Nombre | Código | Similitud | URL | RGB (digital)**; el PDF rellena el swatch con RGB y agrega hipervínculo **Ver color en la página oficial** por fila. Parser acepta URL + RGB/HEX (compat formatos previos).
- FE: `docs/FRONTEND_GUIDELINES.md`. BE: `docs/BACKEND_GUIDELINES.md`. Reglas del asesor: `REGLAS_NEGOCIO.md` (no mezclar en FE/BE).

---

## Roadmap

| Fase | Objetivo |
|------|----------|
| Hecho | Pipeline CSV, docs, prompt, UI puente ChatGPT, cuentagotas RGB en cliente |
| Siguiente | API interna sobre `colores_alba_ia.csv` |
| Luego | Embeddings / WhatsApp / app clientes |

Principios: mantenibilidad > rapidez; conocimiento del negocio, no del proveedor IA; decisiones en ADR.

---

## Memoria (detalle en ADR)

| Tema | ADR |
|------|-----|
| Cinco capas / no CSV monolítico | 001 |
| Enriquecimiento determinista | 002 |
| Salida canónica (histórico `IA_COLORES`) | 003 |
| `docs/` + renombre `IA_DISEÑO` | 004 |
| Consolidación documental (esta auditoría) | 005 |
