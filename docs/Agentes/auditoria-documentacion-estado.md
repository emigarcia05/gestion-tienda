# Auditoría de documentación — estado

Plan de recorrido. No es un agente: no va en la tabla de `docs/Agentes/README.md`.

- Siguiente: ninguno
- Total de pasos: 7
- Hechos: 7
- Archivos en el plan: 20
- Líneas en el plan: 2697

Cada paso queda en pendiente hasta ejecutarse. Al cerrar un paso: estado `hecho`, líneas revisadas, documentos reescritos, documentos borrados y dudosos.

Una tanda junta pasos pendientes seguidos hasta la capacidad de `docs/Agentes/auditor-documentacion.md` (no achicarla). Documentación de un segmento: 2.000 líneas o 8 archivos. Un archivo de más de 800 líneas ocupa la tanda solo. El paso final (mapa, reglas de Cursor, punteros y borrado) va solo. No mezclar segmentos. No abrir un paso si al sumarlo se pasa el tope. El cierre suma la tanda; el estado sigue por paso. Los pasos ya armados no se reagrupan.

El borrado de archivos fuente queda para el paso final. Un paso anterior no borra un archivo que un paso posterior todavía tiene que leer.

## Conjunto vigente

| Segmento | Documento vigente | Lo alimentan hoy |
|----------|-------------------|------------------|
| Mapa | `docs/README.md` | `docs/README.md` |
| Back | `docs/BACKEND_GUIDELINES.md` | `docs/BACKEND_GUIDELINES.md`, `docs/MANUAL_CALCULO_SOBRESTOCK_REPOSICION.md` |
| Back API | `docs/BACKEND_API_GUIDELINES.md` (nuevo) | `docs/OPENIA.md`, contratos de API que hoy viven en `docs/BACKEND_GUIDELINES.md`, y el código de ARCA, WhatsApp / Meta, `OPENIA_`, Mercado Pago y cualquier otra API externa que el código llame |
| Front | `docs/FRONTEND_GUIDELINES.md` | `docs/FRONTEND_GUIDELINES.md` |
| IA Diseño | `docs/AGENTEIA_GUIDELINES.md` | `docs/AGENTEIA_GUIDELINES.md`, `docs/IA_DISEÑO/README_PROYECTO_IA_DISENO.md`, `docs/IA_DISEÑO/REGLAS_NEGOCIO.md`, `docs/IA_DISEÑO/CHANGELOG.md`, `docs/IA_DISEÑO/PROMPT_GPT_ASESOR_DISENO_COLORES.md`, los cinco ADR de `docs/IA_DISEÑO/ADR/`, `scripts/alba-scraper/README.md` |

IA Diseño queda aparte: meterlo en back o en front obligaría a Cursor a leer reglas del asesor fuera de ese segmento. No es un historial.

El prompt del GPT del asesor queda como texto vigente, en `docs/AGENTEIA_GUIDELINES.md` o en su archivo actual, solo si el código o el flujo de carga todavía lo usan. Esa decisión se toma en los pasos 5 y 6, contra el código.

CSV e imágenes de `docs/IA_DISEÑO/` no entran y no se borran.

## Se borra al final (paso 7)

- `docs/OPENIA.md` — absorbido en `docs/BACKEND_API_GUIDELINES.md`
- `docs/MANUAL_CALCULO_SOBRESTOCK_REPOSICION.md` — absorbido en `docs/BACKEND_GUIDELINES.md`
- `docs/IA_DISEÑO/CHANGELOG.md`
- `docs/IA_DISEÑO/README_PROYECTO_IA_DISENO.md`
- `docs/IA_DISEÑO/REGLAS_NEGOCIO.md`
- `docs/IA_DISEÑO/ADR/ADR-001-arquitectura-cinco-capas.md`
- `docs/IA_DISEÑO/ADR/ADR-002-enriquecimiento-determinista.md`
- `docs/IA_DISEÑO/ADR/ADR-003-ubicacion-canonica-ia-colores.md`
- `docs/IA_DISEÑO/ADR/ADR-004-centralizacion-docs-ia-diseno.md`
- `docs/IA_DISEÑO/ADR/ADR-005-consolidacion-documental.md`
- `docs/IA_DISEÑO/PROMPT_GPT_ASESOR_DISENO_COLORES.md` — solo si el paso 5 o 6 lo absorbió porque el flujo de carga ya no lo usa como archivo suelto
- `scripts/alba-scraper/README.md` — solo si su contenido vigente quedó en `docs/AGENTEIA_GUIDELINES.md`
- `.cursor/prompts.md`
- `.cursor/front_promp.md`
- `.cursor/back_promp.md`
- `.cursor/fullstack_promp.md`
- `.cursor/auditoria_promp.md`
- `.cursor/auditoria_back_promp.md`
- `.cursor/arca_afip_promp.md`
- `.cursor/auditoria/` (carpeta completa)

No se borra `docs/Agentes/`. En el paso 7 solo se actualizan punteros a un archivo o a un § que este ciclo movió o borró.

## Recuento de la documentación que entra

| Líneas | Archivo |
|--------|---------|
| 59 | docs/README.md |
| 813 | docs/FRONTEND_GUIDELINES.md |
| 845 | docs/BACKEND_GUIDELINES.md |
| 94 | docs/AGENTEIA_GUIDELINES.md |
| 151 | docs/OPENIA.md |
| 113 | docs/MANUAL_CALCULO_SOBRESTOCK_REPOSICION.md |
| 13 | docs/IA_DISEÑO/README_PROYECTO_IA_DISENO.md |
| 38 | docs/IA_DISEÑO/REGLAS_NEGOCIO.md |
| 195 | docs/IA_DISEÑO/CHANGELOG.md |
| 53 | docs/IA_DISEÑO/PROMPT_GPT_ASESOR_DISENO_COLORES.md |
| 31 | docs/IA_DISEÑO/ADR/ADR-001-arquitectura-cinco-capas.md |
| 30 | docs/IA_DISEÑO/ADR/ADR-002-enriquecimiento-determinista.md |
| 30 | docs/IA_DISEÑO/ADR/ADR-003-ubicacion-canonica-ia-colores.md |
| 32 | docs/IA_DISEÑO/ADR/ADR-004-centralizacion-docs-ia-diseno.md |
| 31 | docs/IA_DISEÑO/ADR/ADR-005-consolidacion-documental.md |
| 89 | .cursorrules |
| 15 | .cursor/rules/manuales-obligatorios.mdc |
| 34 | .cursor/rules/flujo-fullstack-end-to-end.mdc |
| 14 | .cursor/rules/agentes-prompts.mdc |
| 17 | scripts/alba-scraper/README.md |

## Índice

1. Back — BACKEND_GUIDELINES — hecho — 845 líneas revisadas, 1 documento reescrito, 0 documentos borrados. Dudosos: contratos HTTP de ARCA, WhatsApp / Meta, `OPENIA_` y Mercado Pago para el paso 3; `docs/OPENIA.md` sigue vigente hasta ese paso; el manual de sobrestock y reposición se absorbe en el paso 2; `.env.example` hoy solo lista las claves de Mercado Pago aunque el código exige `SESSION_SECRET` y `DATABASE_URL`; `getStockReal` todavía recibe ids de depósito y los mapea a sucursal
2. Back — manual de sobrestock y reposición — hecho — 113 líneas revisadas, 1 documento reescrito, 0 documentos borrados. Dudosos: el manual todavía describe stock en `prod_lista` y `cod_ext` de tienda; el código usa el ledger de la otra sucursal y `prod_lista.cod_tienda`. El campo `codExt` de la respuesta de sobrestock lleva el `cod_tienda`. El manual no se borra hasta el paso 7
3. Back API — OPENIA y contratos de API externa — hecho — 151 líneas revisadas, 1 documento reescrito, 0 documentos borrados. Dudosos: `docs/OPENIA.md` sigue hasta el paso 7; BACKEND y README todavía apuntan a `docs/OPENIA.md`; `.env.example` solo lista las claves de Mercado Pago; OPENIA.md decía que las tres `OPENIA_` van vacías en `.env.example` y numeraba WhatsApp/Consulta Técnica como §3.17/§3.18 (el BACKEND vigente usa §3.16/§3.17)
4. Front — FRONTEND_GUIDELINES — hecho — 813 líneas revisadas, 1 documento reescrito, 0 documentos borrados. Dudosos: Seguimiento Fiscal usa breakpoints `lg:` aunque la guía pide desktop-only; `GestionarItemsFamiliaModal.tsx` sigue en `src` y ningún otro archivo lo importa; `PosicionIvaComparacionAutoRefresh` sigue montado en Pedir Mercadería; BACKEND y README todavía apuntan a `docs/OPENIA.md`
5. IA Diseño — guías, reglas, changelog, prompt y ADR 001–003 — hecho — 484 líneas revisadas, 1 documento reescrito, 0 documentos borrados. Dudosos: el runtime de la app lee el prompt desde `prod_ia_diseno_promp`, no desde el markdown; el markdown sigue siendo el texto para copiar a un GPT externo junto con `colores_alba_ia.csv`; CHANGELOG, índice, reglas, prompt suelto y ADR 001–003 no se borran hasta el paso 7; ADR-003 todavía nombra `IA_COLORES/` y el código escribe en `docs/IA_DISEÑO/`
6. IA Diseño — ADR 004–005 y README del scraper — hecho — 80 líneas revisadas, 1 documento reescrito, 0 documentos borrados. Dudosos: el comentario de `scripts/alba-scraper/src/index.ts` todavía dice salida `../output` y el default vigente es `docs/IA_DISEÑO/`; el README del scraper, ADR 004–005 y el resto de IA_DISEÑO no se borran hasta el paso 7; el prompt del GPT quedó absorbido en AGENTEIA porque el flujo de carga del CSV a un GPT externo todavía lo usa
7. Mapa, reglas de Cursor, punteros y borrado — hecho — 211 líneas revisadas, 13 documentos reescritos, 32 documentos borrados. Dudosos: el comentario de `scripts/alba-scraper/src/index.ts` todavía nombra ADR-004 y salida canónica; no se tocó código. `docs/Agentes/README.md` sigue diciendo BACKEND §3.19 para Mercado Pago; el spec de este paso no actualiza ese README. Los estados de otros auditores conservan menciones históricas de archivos ya borrados

### 1. Back — BACKEND_GUIDELINES

- Estado: hecho
- Segmento: back
- Archivos: 1
- Líneas: 845
- Motivo de tanda sola: más de 800 líneas
- Líneas revisadas: 845
- Documentos reescritos: 1
- Documentos borrados: 0
- Dudosos: contratos HTTP de ARCA, WhatsApp / Meta, `OPENIA_` y Mercado Pago para el paso 3; `docs/OPENIA.md` sigue vigente hasta ese paso; el manual de sobrestock y reposición se absorbe en el paso 2; `.env.example` hoy solo lista las claves de Mercado Pago aunque el código exige `SESSION_SECRET` y `DATABASE_URL`; `getStockReal` todavía recibe ids de depósito y los mapea a sucursal

Archivos:

- docs/BACKEND_GUIDELINES.md (845 líneas)

Reescribe `docs/BACKEND_GUIDELINES.md` como versión actual de back: Actions, servicios, Prisma, reglas de negocio, sesión y anti-patrones del servidor. Saca historial y el contrato de APIs externas. Esos contratos se anotan en dudosos de este paso para el paso 3; no se reescribe todavía el documento de API. No borra `docs/BACKEND_GUIDELINES.md`.

### 2. Back — manual de sobrestock y reposición

- Estado: hecho
- Segmento: back
- Archivos: 1
- Líneas: 113
- Líneas revisadas: 113
- Documentos reescritos: 1
- Documentos borrados: 0
- Dudosos: el manual todavía describe stock en `prod_lista` y `cod_ext` de tienda; el código usa el ledger de la otra sucursal y `prod_lista.cod_tienda`. El campo `codExt` de la respuesta de sobrestock lleva el `cod_tienda`. El manual no se borra hasta el paso 7

Archivos:

- docs/MANUAL_CALCULO_SOBRESTOCK_REPOSICION.md (113 líneas)

Lee el manual y el `docs/BACKEND_GUIDELINES.md` ya reescrito. Absorbe en back las reglas vigentes que el código todavía cumple. No borra el manual: el borrado es el paso 7.

### 3. Back API — OPENIA y contratos de API externa

- Estado: hecho
- Segmento: back API
- Archivos: 1
- Líneas: 151
- Líneas revisadas: 151
- Documentos reescritos: 1
- Documentos borrados: 0
- Dudosos: `docs/OPENIA.md` sigue hasta el paso 7; BACKEND y README todavía apuntan a `docs/OPENIA.md`; `.env.example` solo lista las claves de Mercado Pago; OPENIA.md decía que las tres `OPENIA_` van vacías en `.env.example` y numeraba WhatsApp/Consulta Técnica como §3.17/§3.18 (el BACKEND vigente usa §3.16/§3.17)

Archivos:

- docs/OPENIA.md (151 líneas)

Crea `docs/BACKEND_API_GUIDELINES.md` con el contrato vigente de ARCA, WhatsApp / Meta, modelos de texto (`OPENIA_`), Mercado Pago y cualquier otra API externa que el código llame hoy. Recupera del código, y de los dudosos del paso 1, los contratos que hoy están en BACKEND. El comportamiento de pantalla queda en front o en back, con un renglón y enlace. No borra `docs/OPENIA.md`.

### 4. Front — FRONTEND_GUIDELINES

- Estado: hecho
- Segmento: front
- Archivos: 1
- Líneas: 813
- Motivo de tanda sola: más de 800 líneas
- Líneas revisadas: 813
- Documentos reescritos: 1
- Documentos borrados: 0
- Dudosos: Seguimiento Fiscal usa breakpoints `lg:` aunque la guía pide desktop-only; `GestionarItemsFamiliaModal.tsx` sigue en `src` y ningún otro archivo lo importa; `PosicionIvaComparacionAutoRefresh` sigue montado en Pedir Mercadería; BACKEND y README todavía apuntan a `docs/OPENIA.md`

Archivos:

- docs/FRONTEND_GUIDELINES.md (813 líneas)

Reescribe `docs/FRONTEND_GUIDELINES.md` como versión actual de front: UI, componentes, estilos, patrones de pantalla y reglas visuales de cada módulo. Saca historial y hechos que pertenecen a back o a back API; deja un renglón y el enlace. No borra `docs/FRONTEND_GUIDELINES.md`.

### 5. IA Diseño — guías, reglas, changelog, prompt y ADR 001–003

- Estado: hecho
- Segmento: IA Diseño
- Archivos: 8
- Líneas: 484
- Motivo de corte: tope de 8 archivos
- Líneas revisadas: 484
- Documentos reescritos: 1
- Documentos borrados: 0
- Dudosos: el runtime de la app lee el prompt desde `prod_ia_diseno_promp`, no desde el markdown; el markdown sigue siendo el texto para copiar a un GPT externo junto con `colores_alba_ia.csv`; CHANGELOG, índice, reglas, prompt suelto y ADR 001–003 no se borran hasta el paso 7; ADR-003 todavía nombra `IA_COLORES/` y el código escribe en `docs/IA_DISEÑO/`

Archivos:

- docs/AGENTEIA_GUIDELINES.md (94 líneas)
- docs/IA_DISEÑO/README_PROYECTO_IA_DISENO.md (13 líneas)
- docs/IA_DISEÑO/REGLAS_NEGOCIO.md (38 líneas)
- docs/IA_DISEÑO/CHANGELOG.md (195 líneas)
- docs/IA_DISEÑO/PROMPT_GPT_ASESOR_DISENO_COLORES.md (53 líneas)
- docs/IA_DISEÑO/ADR/ADR-001-arquitectura-cinco-capas.md (31 líneas)
- docs/IA_DISEÑO/ADR/ADR-002-enriquecimiento-determinista.md (30 líneas)
- docs/IA_DISEÑO/ADR/ADR-003-ubicacion-canonica-ia-colores.md (30 líneas)

Reescribe `docs/AGENTEIA_GUIDELINES.md` como reglas actuales del asesor, capas y comandos. Conserva el prompt del GPT si el código o el flujo de carga todavía lo usan. No borra todavía CHANGELOG, ADR, índice ni reglas: el paso 6 y el paso 7 todavía los necesitan o los borran al final.

### 6. IA Diseño — ADR 004–005 y README del scraper

- Estado: hecho
- Segmento: IA Diseño
- Archivos: 3
- Líneas: 80
- Líneas revisadas: 80
- Documentos reescritos: 1
- Documentos borrados: 0
- Dudosos: el comentario de `scripts/alba-scraper/src/index.ts` todavía dice salida `../output` y el default vigente es `docs/IA_DISEÑO/`; el README del scraper, ADR 004–005 y el resto de IA_DISEÑO no se borran hasta el paso 7; el prompt del GPT quedó absorbido en AGENTEIA porque el flujo de carga del CSV a un GPT externo todavía lo usa

Archivos:

- docs/IA_DISEÑO/ADR/ADR-004-centralizacion-docs-ia-diseno.md (32 líneas)
- docs/IA_DISEÑO/ADR/ADR-005-consolidacion-documental.md (31 líneas)
- scripts/alba-scraper/README.md (17 líneas)

Cierra `docs/AGENTEIA_GUIDELINES.md` con los hechos vigentes que falten de estos tres archivos. No borra todavía: el borrado es el paso 7.

### 7. Mapa, reglas de Cursor, punteros y borrado

- Estado: hecho
- Segmento: cierre
- Archivos: 5
- Líneas: 211
- Motivo de tanda sola: paso final
- Líneas revisadas: 211
- Documentos reescritos: 13
- Documentos borrados: 32
- Dudosos: el comentario de `scripts/alba-scraper/src/index.ts` todavía nombra ADR-004 y salida canónica; no se tocó código. `docs/Agentes/README.md` sigue diciendo BACKEND §3.19 para Mercado Pago; el spec de este paso no actualiza ese README. Los estados de otros auditores conservan menciones históricas de archivos ya borrados

Archivos:

- docs/README.md (59 líneas)
- .cursorrules (89 líneas)
- .cursor/rules/manuales-obligatorios.mdc (15 líneas)
- .cursor/rules/flujo-fullstack-end-to-end.mdc (34 líneas)
- .cursor/rules/agentes-prompts.mdc (14 líneas)

Actualiza `docs/README.md` como mapa corto. Las reglas de Cursor apuntan solo a los documentos vigentes. Actualiza punteros en `docs/Agentes/*.md` (salvo README y los estados) si nombran un archivo o un § que este ciclo movió o borró. Borra la documentación vieja listada arriba. Grep de cada nombre borrado en el repo, excluyendo `node_modules` y `.next`. Si queda una mención, la corrige.
