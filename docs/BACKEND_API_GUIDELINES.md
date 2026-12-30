# Guía Backend API — vigente

Contrato HTTP de las APIs externas que el servidor llama hoy, y de los webhooks que esas APIs llaman a la app. Stack: **Next.js 16 App Router**, **Zod v4**. Clientes `server-only`. TLS activo.

**No leas este archivo entero.** Usá la tabla y saltá al § de la API que estás tocando.

El comportamiento de pantalla, tablas, gates y persistencia vive en `docs/BACKEND_GUIDELINES.md`. Acá va el contrato de la API: ENV, host, método, cuerpo, firma, timeout y errores.

| Qué estás haciendo | Leer |
|--------------------|------|
| Cualquier cliente HTTP externo | **Guía para IA** + **§1** |
| ARCA: WSAA, WSFEv1, constancia, PEM, health | **§2** |
| WhatsApp / Meta Graph y webhook | **§3** |
| Modelo de texto (`OPENIA_`) | **§4** |
| Mercado Pago Point y webhook | **§5** |
| Descarga de URL de tercero (competencia, hoja de fabricante) | **§6** |
| Pantalla / tablas / gates de facturación | `docs/BACKEND_GUIDELINES.md` **§3.15** |
| Pantalla / tablas / gates de WhatsApp prueba | `docs/BACKEND_GUIDELINES.md` **§3.16** |
| Pantalla / tablas / gates de Consulta Técnica | `docs/BACKEND_GUIDELINES.md` **§3.17** |
| Persistencia y webhook interno de Mercado Pago | `docs/BACKEND_GUIDELINES.md` **§3.18** |
| UI de esas pantallas | `docs/FRONTEND_GUIDELINES.md` |
| IA Diseño / asesor de colores | `docs/AGENTEIA_GUIDELINES.md` |

---

## Guía para IA

1. Un cliente por API. No abrir un segundo `fetch` ni un SDK paralelo.
2. La Action y el componente cliente no arman el JSON ni leen la clave. El servicio llama al cliente.
3. La clave, el token, el PEM, el `token`/`sign` de WSAA y el cuerpo crudo de error no se loguean, no vuelven al cliente y no se escriben en esta guía.
4. `.env` no se commitea. `.env.example` hoy lista `MERCADOPAGO_ACCESS_TOKEN` y `MERCADOPAGO_WEBHOOK_SECRET`. El resto de las claves de este documento también las lee el código.
5. Prefijo de variables del modelo: `OPENIA_`. No renombrar a `OPENAI_` ni a `WHATSAPP_`.
6. IA Diseño no llama a `OPENIA_`. Esa guía es `docs/AGENTEIA_GUIDELINES.md`.
7. La app no consulta la API de DUX ni Google Sheets. No reintroducir esas integraciones.

---

## 1. Principios

- Runtime Node. Lectura de ENV con `process.env` o `node:process` (`envRuntime` en ARCA) para que Next no inlinee el valor vacío del build.
- Timeout con `AbortSignal` o `AbortController`. TLS no se desactiva.
- Error controlado `{ ok: false, error }` o `ServiceResult`. Log de servidor con prefijo `[modulo][fn]` y, como mucho, status o nombre de error.
- Webhooks públicos: sin sesión. Verifican firma. Un cuerpo ilegible no filtra el secreto.

---

## 2. ARCA

Cliente: `src/lib/arca/`. Auth cacheada: `src/services/arcaAuth.service.ts`. Emisión y reglas de receptor: BACKEND **§3.15**.

### 2.1 Ambiente y timeout

| Variable | Vacía | Uso |
|----------|--------|-----|
| `ARCA_ENV` | `homo` | `homo` o `prod`. Cualquier otro valor es error. |
| `ARCA_TIMEOUT_MS` | `30000` | Entero ≥ 3000. Si no, 30 s. |
| `ARCA_CUIT` | se toma del pto. vta. o del certificado | CUIT emisor de 11 dígitos. |
| `ARCA_CF_MAX_SIN_DOC` | tope legal 10.000.000 | Puede bajar el tope CF sin documento. No lo sube. |

`ARCA_ENV` tiene que coincidir con el certificado (homologación vs producción).

### 2.2 Certificados de facturación

Un par PEM por CUIT emisor, no por punto de venta. Todos los pto. vta. de ese CUIT usan el mismo par.

- `ARCA_CERT_PEM_{CUIT}` / `ARCA_KEY_PEM_{CUIT}` / `ARCA_KEY_PASSPHRASE_{CUIT}`
- Fallback: `ARCA_CERT_PEM` / `ARCA_KEY_PEM` / `ARCA_KEY_PASSPHRASE`

PEM: se quita BOM, `\n` literales pasan a salto de línea. El CUIT del pto. vta., `ARCA_CUIT` y el del certificado, si vienen, tienen que coincidir.

Los CUIT con lectura estática hoy: `20372672235`, `23169084289`, `20329808824`. Un CUIT nuevo se lee igual por nombre armado en runtime.

### 2.3 Certificados de constancia

Par distinto al de facturación. No usar `ARCA_CERT_PEM_{CUIT}` para constancia.

- `ARCA_CONSTANCIA_CERT_PEM_{CUIT}` / `ARCA_CONSTANCIA_KEY_PEM_{CUIT}` / `ARCA_CONSTANCIA_KEY_PASSPHRASE_{CUIT}`
- Fallback: los mismos nombres sin CUIT

CUIT emisor de constancia: `ARCA_CONSTANCIA_CUIT`, o `20372672235` (`ARCA_CUIT_CONSTANCIA`).

Ambiente de constancia: `ARCA_CONSTANCIA_ENV_{CUIT}`, si falta `ARCA_CONSTANCIA_ENV`, si falta `ARCA_ENV`. No cambia la facturación.

### 2.4 URLs

| Servicio | homo | prod |
|----------|------|------|
| WSAA LoginCms | `https://wsaahomo.afip.gov.ar/ws/services/LoginCms` | `https://wsaa.afip.gov.ar/ws/services/LoginCms` |
| WSFEv1 | `https://wswhomo.afip.gov.ar/wsfev1/service.asmx` | `https://servicios1.afip.gov.ar/wsfev1/service.asmx` |
| Constancia (primero) | `https://awshomo.afip.gov.ar/sr-padron/webservices/personaServiceA5` | `https://aws.afip.gov.ar/sr-padron/webservices/personaServiceA5` |
| Constancia (alias, si falla la conexión) | `https://awshomo.arca.gov.ar/sr-padron/webservices/personaServiceA5` | `https://aws.arca.gov.ar/sr-padron/webservices/personaServiceA5` |

El alias `*.arca.gov.ar` no resuelve DNS. Se llama primero `*.afip.gov.ar`. El alias entra solo si el primero falló por conexión, DNS, corte o timeout.

### 2.5 SOAP

`postSoap` (`src/lib/arca/soap.ts`): POST HTTPS, `Content-Type: text/xml; charset=utf-8`, `SOAPAction` entre comillas. Agente TLS propio: `DEFAULT@SECLEVEL=1` porque WSFEv1 de producción negocia DHE que OpenSSL 3 rechaza (`ERR_SSL_DH_KEY_TOO_SMALL`). Solo ese agente. Timeout = `ARCA_TIMEOUT_MS`.

Fault SOAP: se devuelve `faultstring`. XML inválido o Body ausente: error controlado. Log `[arca][soap]` sin PEM.

### 2.6 WSAA

Servicios: `wsfe` (facturación) y `ws_sr_constancia_inscripcion` (constancia).

`wsaaLoginCms`: TRA con `uniqueId` creciente, `generationTime` ahora − 5 min, `expirationTime` ahora + 12 h, zona `America/Argentina/Buenos_Aires` (`-03:00`). Firma PKCS#7 / CMS con `node-forge`: SHA-1 y atributos autenticados. `node-forge` está en `serverExternalPackages`. SOAPAction vacío. Namespace `http://wsaa.view.afip.gov.ar/ws/`.

`obtenerAuthArca`: un ticket por CUIT + servicio + ambiente. Cache en memoria y tabla `arca_wsaa_tickets`. Vigente si vence en más de 10 min. Si WSAA responde que ya hay un TA válido, reusa la copia local no vencida. Si no hay copia: error y esperar. `token` y `sign` no salen a Actions ni a la UI.

Constancia fuerza el CUIT emisor de constancia (`forzarCuitEmisor`) y el servicio `ws_sr_constancia_inscripcion`.

### 2.7 WSFEv1

Namespace `http://ar.gov.afip.dif.FEV1/`. SOAPAction = namespace + método. Auth: `Token`, `Sign`, `Cuit`.

| Método | Uso |
|--------|-----|
| `FEDummy` | Ping. No exige CUIT ni PEM. `GET /api/arca/health`. |
| `FECompUltimoAutorizado` | Último número por pto. vta. y tipo. |
| `FECAESolicitar` | Un comprobante (`CantReg` 1). Importes con 2 decimales. |
| `FECompConsultar` | Consulta por pto. vta., tipo y número. |
| `FEParamGetPtosVenta` | Puntos de venta habilitados. |
| `FEParamGetTiposCbte` | Tipos de comprobante. |

`FECAESolicitar`: `resultado` `A` \| `R` \| `P`. Rechazo (`R`, o errores con resultado distinto de `A`) devuelve `rechazado: true`. Falla de configuración o de red no lleva ese flag. Fechas de servicio solo si `Concepto` ≠ 1. NC lleva `CbtesAsoc`. Alícuotas en `Iva`/`AlicIva` si hay.

Health: `GET /api/arca/health`, gate `guardFacturacionLectura`, `maxDuration` 30. Éxito `{ ok: true, data }`. Falla 502.

### 2.8 Constancia

`getPersona_v2`. Namespace `http://a5.soap.ws.server.puc.sr/`. Solo el wrapper va en ese NS (`elementFormDefault` unqualified). Si `token` hereda el NS, ARCA responde Unmarshalling Error. SOAPAction vacío.

`GET /api/arca/constancia?cuit=`, gate `guardClientesMutacion` (`envios.acceso` o `facturacion.acceso`), `maxDuration` 60. CUIT 11 dígitos o máscara. No persiste. No expone WSAA ni XML. Falla de ARCA: 502.

---

## 3. WhatsApp / Meta

Cliente: `src/lib/whatsapp/`. Pantalla y tablas: BACKEND **§3.16**. Cloud API. No Baileys, no QR, no whatsapp-web.js.

### 3.1 ENV

| Variable | Regla |
|----------|--------|
| `WHATSAPP_ACCESS_TOKEN` | Obligatorio. Bearer. |
| `WHATSAPP_PHONE_NUMBER_ID` | `^\d{8,20}$`. Es el número de prueba, no `sucursales.whatsapp`. |
| `WHATSAPP_GRAPH_VERSION` | `^v\d+\.\d+$` (ejemplo `v27.0`). |
| `WHATSAPP_APP_SECRET` | 32 hex. HMAC del webhook. |
| `WHATSAPP_VERIFY_TOKEN` | Mínimo 4 caracteres. Verificación GET. |

### 3.2 Envío

`POST https://graph.facebook.com/{version}/{phoneNumberId}/messages`. Timeout 20 s.

Cuerpo: `messaging_product: "whatsapp"`, `recipient_type: "individual"`, `to`, `type: "text"`, `text.body`.

`to` de envío: E.164 con `+` (`^\+[1-9]\d{7,14}$`). Sin `+`, Meta antepone el país del número que envía. Un chat también puede identificarse por BSUID.

Éxito: `messages[0].id`. Códigos Meta:

| Código | Mensaje |
|--------|---------|
| 131047 | Ese número no escribió en las últimas 24 horas. |
| 10 | El identificador no puede usar la cuenta de mensajes de prueba. |
| 190 | El identificador de acceso venció. |
| 131026 | WhatsApp no pudo entregar el mensaje a ese número. |

Otro error: mensaje de Meta recortado si no trae token; si no, `Meta no aceptó el mensaje`. Log `[whatsapp][enviarTexto]` con status y código, sin token.

### 3.3 Webhook

`GET`/`POST /api/whatsapp/webhook`. Sin sesión. Runtime Node.

GET: `hub.mode=subscribe` y `hub.verify_token` igual a `WHATSAPP_VERIFY_TOKEN` (comparación timing-safe). Responde el `hub.challenge` en texto plano. Si no: 403.

POST: cuerpo crudo. `X-Hub-Signature-256` = `sha256=` + HMAC-SHA256 hex del cuerpo con `WHATSAPP_APP_SECRET`. Firma inválida: 401. JSON inválido: 400. Forma que no parsea el schema: 200 `ok` (Meta no reintenta). Config incompleta: 500. El servicio ignora un `phone_number_id` distinto del ENV. `from` puede faltar: el identificador es `from_user_id` (BSUID).

---

## 4. Modelo de texto (`OPENIA_`)

Un solo cliente HTTP, sin SDK de OpenAI y sin Prisma: `src/lib/whatsapp/ia/`. `env.ts` y `completar.ts` son `server-only`. Ningún componente cliente llama a la API.

Lo usan WhatsApp prueba (borrador; no envía el WhatsApp ni habla con Meta) y Consulta Técnica (instructivo y charla). La foto del hilo no se manda al modelo. Pantallas: BACKEND **§3.16** y **§3.17**.

### 4.1 ENV

`leerWhatsappIaEnv` es la única lectura.

| Variable | Vacía | Uso |
|----------|--------|-----|
| `OPENIA_API_KEY` | error: falta la clave | `Authorization: Bearer` |
| `OPENIA_MODELO` | `gpt-5-nano` | Campo `model`. `^[a-zA-Z0-9._:-]{1,64}$` |
| `OPENIA_BASE_URL` | `https://api.openai.com/v1` | Host `https`, sin barra final |

`gpt-4.1-nano` no es el default.

### 4.2 Endpoints

Un `fetch` por pedido. Chat: timeout 45 s. Búsqueda: 30 s.

| Función | Endpoint | Tope | Razonamiento |
|---------|----------|------|--------------|
| `completarWhatsappIa` | `POST {base}/chat/completions` | 120 (`max_completion_tokens`) | `reasoning_effort: minimal` |
| `completarConsultaTecnica` | el mismo | 1000; si el texto vuelve vacío, reintenta 1500 sin razonamiento mínimo | igual |
| `buscarFuentesConsultaTecnica` | `POST {base}/responses` | `max_output_tokens: 800` | `reasoning.effort: low` |

`gpt-5-nano` gasta el tope en razonar si el pedido no pide `reasoning_effort: minimal`, y el texto vuelve vacío. `web_search` no admite `minimal`.

Chat: `messages` system + user. Si responde 400 y el cuerpo nombra `reasoning_effort` o `max_completion_tokens`, se reintenta una vez sin ese campo (el tope pasa a `max_tokens`). No se reintenta otro error.

El texto puede venir como string o como lista de partes con `text`. Sin texto usable: «El modelo no devolvió un texto.»

Búsqueda: herramienta `web_search`, `user_location` aproximada `AR`, `include: ["web_search_call.action.sources"]`. Devuelve solo URLs `https://` de `output[].action.sources`. Una URL redactada en el texto no entra.

### 4.3 Errores

Sin devolver el cuerpo ni la clave.

| Estado | Mensaje |
|--------|---------|
| 401 o 403 | La clave del modelo no fue aceptada. |
| 429 | El modelo está ocupado. Probá de nuevo en un momento. |
| otro, o red | No se pudo redactar la sugerencia. / No se pudo conectar con el modelo. / No se pudo buscar la ficha del fabricante. |

Log `[whatsappIa]` o `[consultaTecnica]`: nombre del error o status.

### 4.4 Topes del pedido de WhatsApp

`src/lib/whatsapp/ia/limites.ts`: 10 mensajes, 500 caracteres por mensaje, 400 en el borrador, 120 tokens de salida, 6 productos, 8 notas. Armado del pedido y persistencia del borrador: BACKEND **§3.16**.

---

## 5. Mercado Pago Point

Cliente: `src/lib/mercadopago/`. Servicio: `mercadoPagoPoint.service.ts`. Persistencia: BACKEND **§3.18**. No hay Action ni pantalla. Una cuenta. El `terminal_id` no se persiste.

### 5.1 ENV

| Variable | Regla |
|----------|--------|
| `MERCADOPAGO_ACCESS_TOKEN` | Obligatorio, sin espacios. Bearer. El prefijo no distingue prueba de producción. |
| `MERCADOPAGO_WEBHOOK_SECRET` | Obligatorio, sin espacios. HMAC del webhook. |

### 5.2 HTTP

Host `https://api.mercadopago.com`. Timeout 20 s. `Accept: application/json`. POST lleva `Content-Type: application/json`. Crear orden manda `X-Idempotency-Key` (UUID nuevo por intento). El status tiene que ser el esperado (200 o 201). Token no se loguea.

| Llamada | Esperado |
|---------|----------|
| `GET /terminals/v1/list?limit=50&offset=0` | 200. Primera página, hasta 50. No guarda. |
| `POST /v1/orders` `type: "point"` | 201 |
| `GET /v1/orders/{order_id}` | 200. El webhook reconsulta; no usa el cuerpo del aviso. |

Cuerpo de alta: `external_reference`, `transactions.payments[0].amount` (entero en pesos → `{n}.00`), `config.point.terminal_id`, `config.payment_method.default_type` `debit_card` \| `credit_card` \| `qr`. Crédito con cuotas: `default_installments`; si cuotas > 1, `installments_cost` `seller` \| `buyer`. `qr` y débito no mandan cuotas. Crédito sin cuotas: el cliente elige en la terminal.

Validación de alta: `terminalId` `^[A-Za-z0-9_]{8,80}$`; referencia `^[A-Za-z0-9_-]{1,64}$`; monto entero 15–99.999.999; `orderId` `^[A-Za-z0-9]{8,64}$`.

Errores: 401/403 credencial; `missing_installments_cost`; `invalid_installments_cost_config`; `invalid_payment_method_for_installments`; 400 orden rechazada; 404 no encontrado. Log `[mercadopago][http]` con status y código.

### 5.3 Webhook

`POST /api/mercadopago/webhook`. Sin sesión. No escribe tesorería.

Firma: encabezado `x-signature` con `ts` y `v1` (64 hex). Manifest `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`. Si falta un valor, esa parte no entra. HMAC-SHA256 hex con el secret. `data.id` se prueba tal cual y, si difiere, en minúsculas. Firma inválida: 401. Config incompleta: 500. Si `data.id` es un `orderId` válido, consulta la orden. Respuesta 200 vacía.

---

## 6. Otras descargas HTTP

No son APIs con clave. El servidor baja una URL de tercero.

**Precio de competencia** (`competenciaPrecioScraping.service.ts`): GET de la URL de ficha del competidor. Si no empieza con `http`, se antepone `https://`. Timeout 12 s. `User-Agent` de Chrome. `Accept` HTML. `redirect: follow`. `cache: no-store`. Solo sigue si el status es ok, el `content-type` es HTML y el texto tiene más de 50 caracteres. Extracción: reglas del competidor. Pantalla y sync: BACKEND **§3.5**.

**Hoja de fabricante** (Consulta Técnica): GET de la URL de la ficha o de la fuente oficial elegida. PDF: `Accept: application/pdf`, timeout 20 s, hasta 3 páginas y 7000 caracteres. HTML: `User-Agent: TiendaColorGestion/1.0`, timeout 12 s. Redirect follow. Pantalla: BACKEND **§3.17**.

---

## 7. Anti-patrones

- Llamar a OpenAI, Meta, ARCA o Mercado Pago desde un componente cliente.
- Un segundo cliente HTTP para la misma API.
- Prefijo `OPENAI_` o `WHATSAPP_` para la clave del modelo.
- Default `gpt-4.1-nano`.
- Sacar `reasoning_effort: minimal` en chat de `gpt-5-nano` sin un reemplazo que deje el texto visible dentro del tope.
- Razonamiento `minimal` en `web_search`.
- Desactivar TLS, o usar el agente `SECLEVEL=1` fuera de SOAP ARCA.
- Devolver `token`/`sign` de WSAA, PEM, access token o cuerpo crudo de error.
- Usar el PEM de facturación para constancia, o el de constancia para WSFEv1.
- Mandar `to` de WhatsApp sin `+`.
- Tratar la entidad `MERCADOPAGO` de cobros como el access token.
- Escribir tesorería desde el webhook de Mercado Pago.
- Reintroducir DUX API, Google Sheets, Baileys, QR de WhatsApp o whatsapp-web.js.
- Commitear `.env` o una clave.
