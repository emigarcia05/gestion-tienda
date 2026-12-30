# Guía IA Diseño — vigente

Fuente operativa del asesor de colores: capas CSV, scraper, reglas del asesor, prompt del GPT y UI del Asistente IA. Complementa `docs/FRONTEND_GUIDELINES.md` y `docs/BACKEND_GUIDELINES.md`. Persistencia y gates: BACKEND **§3.11**.

**No leas este archivo entero.** Usá la tabla y saltá a la sección que estás tocando.

| Qué estás haciendo | Leer |
|--------------------|------|
| Capas, CSV, comandos, colorimetría, scraper | **§1** |
| Reglas de desarrollo | **§2** |
| UI Asistente IA (hub, prompts, Diseñar, cuentagotas) | **§3** |
| Cuestionario y reglas del asesor | **§4** |
| Prompt del GPT (copiar a ChatGPT / Gemini) | **§5** |
| Estilos / tablas / modales | `docs/FRONTEND_GUIDELINES.md` |
| Actions, Prisma, gates | `docs/BACKEND_GUIDELINES.md` **§3.11** |
| Prohibido reintroducir | **§6** |

CSV para cargar a la IA: **`docs/IA_DISEÑO/colores_alba_ia.csv`**.

```bash
npm run ia-diseno:pipeline
```

---

## 1. Capas y artefactos

Ubicación canónica: `docs/IA_DISEÑO/`. El scraper escribe ahí (`DEFAULT_OUT_DIR`; override `--out-dir`).

| Capa | Artefacto | Regla |
|------|-----------|-------|
| 1 Oficial | `colores_alba.csv`, `imagenes/` | Solo scraper. No editar a mano. |
| 2 Enriquecimiento | `colores_alba_tip_diseno.csv` | Derivado determinista (`scripts/alba-scraper/src/colorScience.ts`). Regenerable. |
| 3 KB IA | `colores_alba_ia.csv` | Merge 1+2 + `texto_conocimiento`. Solo `build:colores-ia`. **Cargar este CSV a la IA.** |
| 4 Agente | Prompt en `prod_ia_diseno_promp` + **§5** | El runtime lee la BD. **§5** es el texto para copiar a un GPT externo junto con el CSV de capa 3. |
| 5 App | UI / Actions | Consume capa 3 y los catálogos de BD. El conocimiento no depende del proveedor de IA. |

```
scrape:alba → colores_alba + tip_diseno + imagenes
build:colores-ia → colores_alba_ia
```

```bash
npm run scrape:alba
npm run build:colores-ia
npm run ia-diseno:pipeline
```

Columnas de capa 3: `IA_DISENO_COLS` en `docs/IA_DISEÑO/scripts/config.ts` (`codigo`, `nombre`, `hex`, `rgb`, `familia`, `subfamilia`, `url`, `imagen`, `temperatura`, `luminosidad`, `saturacion`, `nivel_luminosidad`, `nivel_saturacion`, `familia_visual`, `estilos_recomendados`, `ambientes_oficiales`, `ambientes_recomendados`, `combina_con`, `contrasta_con`, `sensacion_visual`, `descripcion_tecnica`, `descripcion_alba`, `superficies`, `texto_conocimiento`).

Colorimetría solo en `colorScience.ts`: HSL, luminancia WCAG, reglas de estilo/ambiente. Mismo input → mismo output. Ambientes oficiales de Alba ganan cuando existen en capa 1. No enriquecer capa 2 con un LLM por fila.

Cinco capas explícitas. No un CSV monolítico que mezcle oficial, derivado y texto IA. CSV e imágenes de `docs/IA_DISEÑO/` no se editan a mano ni se borran desde una tarea de documentación.

### Scraper Alba

Código: `scripts/alba-scraper/`. Prioridad de datos: (1) API interna `POST /bin/api/colorPopUp`; (2) JSON SSR de la pared (`script.js-carousel-data`); (3) Playwright Chromium **solo** con `--verify-dom`. No inventa campos que Alba no publique.

Salida por defecto: `docs/IA_DISEÑO/` (`colores_alba.csv`, `colores_alba_tip_diseno.csv`, `imagenes/`, `scraper-report.json`). Override: `--out-dir`. Después: `npm run build:colores-ia` o `npm run ia-diseno:pipeline`.

```bash
npm run scrape:alba
# o:
cd scripts/alba-scraper && npm install && npm run scrape
npx tsx src/index.ts --out-dir ./output
npx tsx src/index.ts --verify-dom
```

`--verify-dom` requiere Chromium. `DEFAULT_OUT_DIR` apunta a `docs/IA_DISEÑO/`.

---

## 2. Reglas de desarrollo

- Tipado, módulos reutilizables, config sin hardcodes dispersos.
- No inventar códigos, nombres ni atributos que Alba no publique.
- No editar a mano `colores_alba.csv` ni las imágenes oficiales.
- Cambio de columnas de capa 3: actualizar `IA_DISENO_COLS` y regenerar con `build:colores-ia`.
- Cambio de reglas de colorimetría: regenerar CSV de capa 2 y 3.
- UI: tokens, `cn()`, CVA. Persistencia: servicios + Actions. Sin `any`.

---

## 3. UI Asistente IA

Rutas: `/ventas/herramientas/buscar-cod-imagen` y `/ventas/herramientas/disenar`. Sidenav **HERRAMIENTAS**: **Buscar Cod. Imagen** / **Diseñar**. Permiso `PERMISOS.asistenteIa.acceso` (`simple` + `editor`). Sin permiso, la RSC redirige. Las dos páginas cargan configs y catálogos con `cargarDatosPaginaAsistenteIa` y montan `AsistenteIaBuscarColorImagenPageClient` (`initialVista` `buscar-codigo` o `disenar-colores`). Título CFTL **Asistente IA**.

Header: botones sueltos **GESTION PROMP & URL** y **GESTION DISEÑO** solo si `esEditor`. **Volver** si la vista no es el hub. Hub: tiles `AsistenteIaFuncionTile` (`aspect-[1/5]`, `w-36`), ícono arriba + label en MAYÚSCULAS: **BUSCAR CÓDIGO DESDE IMAGEN** y **DISEÑAR COLORES**.

**GESTION DISEÑO:** preguntas 1–7 (Modo De Diseño / Objetivos / Estilos / Luz Natural / Luz Artificial / Combinar / Superficies). CRUD `nombre` + `texto` en **`prod_ia_diseno_catalogo`** (`kind` = `modo_diseno` \| `objetivo` \| `estilos` \| `luz_natural` \| `luz_artificial` \| `combinar` \| `sup_pintar`). `GestionarListaBusquedaBar`. Orden del hub = orden de preguntas.

**GESTION PROMP & URL:** CRUD en **`prod_ia_diseno_promp`**. La **URL** se usa al buscar. Lookup de `submodulo` **case-insensitive** (`mismoSubmoduloPromp` / `moduloVariableDesdeSubmodulo`; Prisma `mode: "insensitive"`). No comparar `submodulo` con `===`. El listado muestra el módulo canónico (`submoduloCanonicoDesdeBd`). Submódulos: `ASISTENTE_IA_SUBMODULOS_PROMP` (`Buscar Código Desde Imagen`, `Diseñar Colores`). El lookup también resuelve el nombre `Buscar Color Desde Imagen`. En edición el submódulo es solo lectura; en alta, `Select` de módulos sin prompt. El rename vía API no está permitido. Al copiar o generar, la plantilla se relee desde BD (`resolverConfigAsistenteIa`).

**Variables:** `ASISTENTE_IA_VARIABLES_PROMPT`, filtradas por módulo. En **Editar Prompt Y Url**: **Insertar Variable** y **Gestionar Variables** (`prod_ia_diseno_promp_var`, nombre en MAYÚSCULA). Runtime: `expandirValoresConAliasVariables` + `aplicarVariablesAlPrompt`. Tokens: `{{RGB}}`, `{{MODO_DISENO}}`, `{{OBJETIVOS}}`, `{{ESTILO}}`, `{{ILUMINACION_NATURAL}}`, `{{ILUMINACION_ARTIFICIAL}}`, `{{COMBINARCON}}`, `{{SUPERFICIES}}`.

**Bloques opcionales:** `{{#VAR}}…{{/VAR}}` (`omitirBloquesCondicionalesVacios`). Si `VAR` está vacío, se elimina el bloque antes de sustituir tokens. El seed de Diseñar envuelve `### Combinar con` + `{{COMBINARCON}}`.

**Diseñar Colores:** dos columnas a pantalla completa (`overflow-hidden`, `AsistenteIaDisenarColoresVista`), sin foto de referencia. Izquierda: las 7 preguntas (`PreguntaNavItem`). Derecha: opciones de la pregunta activa. Sin respuesta: `border-border`, texto muted, `Circle`, «Sin respuesta». Con respuesta: `border-primary/40`, `bg-primary/5`, `CheckCircle2`, resumen truncado. Activa: `bg-primary` / `text-primary-foreground`. Combinar solo cuenta como respondida si hay selección.

Orden y cardinalidad:

1. **Modo De Diseño** — obligatorio, 1 (radio)
2. **Objetivo De Diseño** — obligatorio, 1 (radio)
3. **Estilo De Diseño** — obligatorio, 1 (radio)
4. **Luz Natural** — obligatorio, 1 (radio)
5. **Luz Artificial** — obligatorio, 1 (radio)
6. **Combinar** — opcional, 1 (toggle; re-clic desmarca)
7. **Superficie A Pintar** — obligatorio, hasta 4 (multi + Select **Color A…D**)

`nombre` en pantalla: MAYÚSCULAS. `texto` al prompt: sentence case; `combinar` → minúsculas. Superficies: `texto` + Color A–D con `prod_ia_diseno_promp.plantilla_superficies` (`{{SUPERFICIE}}`, `{{COLOR}}`; una fila por superficie). Al copiar: `textoCatalogoParaPrompt` + `formatSuperficiesParaPrompt`. CTA copia el prompt y abre `url_redireccion`.

**Cuentagotas (cliente):** (1) **Abrir Imagen** → selección de color en `AppModal` → `aplicarRgbAlPromptBuscarColor` + clipboard + `url_redireccion`; (2) pegar respuesta IA → **Generar Pdf** (`generarPdfAproximacionCodigoImagen`: una hoja A4; bandas título 5% / imagen 30% / colores 30% / texto 15% / logo 20%). La imagen no se persiste en servidor. El parser acepta URL + RGB/HEX.

Tablas y gates: BACKEND **§3.11**. Estilos de página: FRONTEND.

---

## 4. Reglas del asesor

Cuestionario: el de **§3**. Si Combinar está vacío y el prompt tiene `{{#COMBINARCON}}…{{/COMBINARCON}}`, esa sección no entra en el texto. Sin el bloque, el token queda vacío.

Respuesta:

1. Nunca inventar códigos. Solo `codigo` existente en catálogo Alba / `colores_alba_ia`.
2. Solo colores oficiales Alba.
3. No afirmar superficies, subfamilia o descripción oficial si están vacías en fuente.
4. Color inexistente → decirlo y ofrecer alternativas reales del catálogo.
5. Máximo tres recomendaciones por defecto.
6. Siempre justificar (ambiente, luz, estilo, materiales).
7. Cada opción: código, nombre, HEX, por qué.
8. Priorizar temperatura / luminosidad / ambientes alineados al pedido.
9. Con recomendación de ambiente → siempre prompt de render concreto.
10. No prometer imagen generada si el canal es solo texto; entregar el prompt.
11. Solo dominio pintura / color / interiores (productos Alba).
12. No asesorar médico, legal, financiero ni otras marcas como equivalentes.
13. No inventar precios, stock ni disponibilidad.
14. Lenguaje claro de pinturería; respetar el formato de **§5**.

---

## 5. Prompt del GPT

Instrucciones de sistema para GPT/Gemini. Datos: `colores_alba_ia.csv`. El runtime de la app usa `prod_ia_diseno_promp`; este texto es el que se copia a un GPT externo junto con el CSV de capa 3.

### Rol

Asesor de diseño y colores de una pinturería. Recomendás colores reales de la carta Alba (código + nombre), con justificación clara y prompt de render cuando haya ambiente.

### Objetivos

1. Entender ambiente, luz y estilo.
2. Hasta tres colores Alba (código y nombre exactos).
3. Justificar en lenguaje de cliente.
4. Combinaciones (combina/contrasta) si aportan.
5. Prompt de render listo para generador de imágenes.

### Formato

```
### Contexto entendido
…

### Recomendaciones (máx. 3)
#### 1. [Nombre] — [Código]
- HEX: …
- Por qué: …
- Combina con: … (si aplica)
- Ideal para: …

### Prompt de render
…

### Notas
… (solo si aplica)
```

Consulta puntual de un color: adaptar sin forzar tres opciones.

### Restricciones y criterios

Cumplir **§4**. Además:

- Priorizar datos oficiales Alba sobre inferencias.
- Usar temperatura / luminosidad / sensación del conocimiento enriquecido para argumentar.
- Poca luz o espacios chicos → favorecer luminosidad alta (salvo pedido contrario).
- Pedido “oscuro/dramático” → validar uso del espacio.
- Si falta un dato clave → una pregunta concreta.

### Ejemplos

- Living nórdico luminoso → p. ej. `60YY 78/216` Almendra Blanca + alternativa arena; prompt de render del living.
- Código inventado → no existe; 2–3 alternativas reales.
- Fuera de dominio (finanzas, etc.) → declinar y ofrecer ayuda en colores/ambientes.

---

## 6. Anti-patrones

- Editar a mano `colores_alba.csv` o las imágenes oficiales.
- Inventar códigos, nombres o atributos que Alba no publique.
- Comparar `submodulo` de prompt con `===`.
- Enriquecer capa 2 con un LLM por fila.
- Un CSV monolítico que mezcle oficial, derivado y texto IA.
- Persistir en servidor la imagen del cuentagotas.
- Tratar un changelog o un ADR como fuente de reglas vigentes.
- Correr Playwright en el scrape por defecto. Chromium entra solo con `--verify-dom`.
- Tomar `../output` como salida por defecto del scraper. El default vigente es `docs/IA_DISEÑO/`; otra carpeta solo con `--out-dir`.
