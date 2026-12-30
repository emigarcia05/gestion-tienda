# Agentes

Carpeta de prompts para copiar a un chat nuevo. En otra computadora, con este mismo proyecto abierto, el agente entrega la misma lista.

Cada agente nuevo se agrega a la sección que corresponda. El texto para copiar es el archivo de esa fila.

## Cómo pedirlo

1. En un chat de este proyecto: **«Dame la lista de prompts»**.
2. Elegí uno por número o por nombre.
3. El agente devuelve **ese prompt completo**, en un bloque para copiar.
4. Abrí un chat nuevo (Agent) y pegalo.

## Regla para el agente

Cuando pidan la lista o un prompt para copiar:

1. Leer este archivo. La única lista son las secciones de abajo.
2. No inventar agentes. No ofrecer los prompts viejos de `.cursor/prompts.md` ni de `.cursor/*_promp.md`.
3. Si no hay ninguna fila: decir que todavía no hay agentes.
4. Si piden la **lista**: responder por sección, solo número, nombre y para qué sirve. No pegar el texto del prompt.
5. Si eligen **uno** (por número, como `2.1`, o por nombre): leer el archivo de la fila y devolverlo **entero**, en un solo bloque de texto, sin resumir y sin empezar el trabajo de ese agente en este chat.

## 1. Agentes internos

| # | Nombre | Para qué | Archivo |
|---|--------|----------|---------|
| 1.1 | FULL STACK | Modificar y crear código de punta a punta, guiado por las guías, y dejar la documentación al día | [full-stack.md](./full-stack.md) |
| 1.2 | SCRIPTS BD | Scripts de una sola corrida para cambios masivos de datos. No se guardan en el código. Primero simula y solo escribe con `--execute` | [scripts-bd.md](./scripts-bd.md) |
| 1.3 | CIENCIA DE DATOS | Audita Vtas & Proyecciones, busca errores de cálculo y propone mejoras de estadística. Explica cada hallazgo en lenguaje simple, con un ejemplo | [ciencia-de-datos.md](./ciencia-de-datos.md) |

## 2. Agentes de API

| # | Nombre | Para qué | Archivo |
|---|--------|----------|---------|
| 2.1 | API ARCA | Facturación electrónica y constancia de inscripción contra la API oficial de ARCA | [api-arca.md](./api-arca.md) |
| 2.2 | API WHATSAPP | Enviar mensajes desde el teléfono de cada local con la Cloud API oficial de Meta | [api-whatsapp.md](./api-whatsapp.md) |
| 2.3 | API MODELOS DE TEXTO | Integrar y ajustar APIs de modelos generativos de texto. Hoy es OpenAI; Gemini o Cursor solo si se piden. El WhatsApp no se envía solo | [api-modelos-texto.md](./api-modelos-texto.md) |
| 2.4 | API MERCADO PAGO | Integrar y mantener los cobros contra la API oficial de Mercado Pago en Argentina. La prueba Point y el webhook están en BACKEND §3.19. La entidad MERCADOPAGO sigue siendo solo el catálogo interno | [api-mercadopago.md](./api-mercadopago.md) |

## 3. Agentes auditores

| # | Nombre | Para qué | Archivo |
|---|--------|----------|---------|
| 3.1 | AUDITOR CÓDIGO MUERTO | Antes de un ciclo nuevo revisa el código actual y arma el mínimo de pasos que cabe en cada tanda. Borra solo el código muerto comprobado y espera confirmación antes de la tanda siguiente | [auditor-codigo-muerto.md](./auditor-codigo-muerto.md) |
| 3.2 | MODULARIZAR | Corre después del 3.1. Recorre el código por tandas, modulariza lo repetido o lo que está en la capa equivocada, y borra lo que eso deje obsoleto | [modularizar.md](./modularizar.md) |
| 3.3 | AUDITOR DE ESTILOS | Corre después del 3.2. Recorre el frente por tandas, unifica estilos repetidos en una clase o constante, y borra la que quede sin uso. El aspecto no cambia | [auditor-estilos.md](./auditor-estilos.md) |
| 3.4 | AUDITOR DE DOCUMENTACIÓN | Corre después del 3.3. Deja una sola versión vigente de la documentación, segmentada como mínimo en back, back API y front. Borra el historial y la documentación vieja | [auditor-documentacion.md](./auditor-documentacion.md) |

## 4. Agentes especialistas en negocios

| # | Nombre | Para qué | Archivo |
|---|--------|----------|---------|
| 4.1 | CONTADOR EXPERTO | Responde consultas de normativa contable argentina y audita el sistema para sugerir mejoras. No modifica el código | [contador-experto.md](./contador-experto.md) |
