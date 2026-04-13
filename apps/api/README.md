# Plantilla de API para Agentes de IA

Este proyecto es una plantilla NestJS para construir agentes de IA con enfoque
de producción.
La base actual incluye un flujo demo funcional, pero lo importante es el
patrón: un agente guiado por grafo, con estado de chat persistido, routing
estructurado y generación opcional de audio.

Los módulos `products`, `sales` y `support` son dominios de ejemplo. En un
cliente real, normalmente se reemplazan por servicios propios, su modelo de
datos y sus flujos de negocio.

## Qué te da esta plantilla

- Un punto de entrada único para orquestar el chat en `src/agent/agent.service.ts`.
- Un workflow de LangGraph en `src/agent/agent.graph.ts`.
- Nodos pequeños y componibles en `src/agent/nodes/**`.
- Persistencia de chats en MongoDB a través de `src/chats/**`.
- Locking y cache opcionales con Redis en `src/cache/**`.
- Logging con trace IDs en `src/logger/**`.
- Generación opcional de audio con ElevenLabs.

## Cómo funciona el agente

El flujo de una petición es:

1. Un controlador recibe el mensaje.
2. `AgentService.chat()` crea o reutiliza una sesión.
3. Se aplica un lock por sesión para evitar carreras entre mensajes concurrentes.
4. Se cargan el historial reciente y el estado guardado del grafo desde MongoDB.
5. Se invoca el grafo de LangGraph con el `AgentState` actual.
6. El texto final del asistente se guarda como mensaje.
7. El snapshot del grafo se persiste en el chat.
8. Si está habilitado, una respuesta corta también puede convertirse a audio.

Esto significa que el grafo no es solo un clasificador. Es la capa de
orquestación que decide qué debe hacer el asistente, qué datos se actualizan y
cuándo se escala a una persona.

## Archivos principales

- `src/agent/agent.service.ts`: orquestación, locks, invocación del grafo, audio.
- `src/agent/agent.graph.ts`: definición del grafo y cableado de nodos.
- `src/agent/agent.types.ts`: estado que fluye por el grafo.
- `src/agent/agent.schema.ts`: salidas LLM estructuradas usadas por nodos.
- `src/agent/nodes/**`: router, ventas, soporte, handoff, unknown y helpers.
- `src/chats/**`: persistencia de chats y mensajes.
- `src/sales/**`, `src/support/**`, `src/product/**`: servicios de dominio de ejemplo.
- `src/constants/**`: validación de entorno y configuración runtime.
- `src/cache/**`: utilidades de lock y cache con Redis.
- `src/logger/**`: correlación de trazas y logging estructurado.

## Entorno y arranque

`src/constants/env.schema.ts` valida todas las variables requeridas al inicio.
Si falta alguna configuración obligatoria o su formato es inválido, la app falla
rápido.

Valores importantes:

- `API_PORT`
- `API_CORS_ORIGINS`
- `MONGO_URI`
- `REDIS_URL` opcional
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `API_ROUTER_TEMPERATURE`
- `API_AUTH_TOKEN_SECRET`
- `API_AUTH_TOKEN_TTL_SECONDS`
- `API_MESSENGER_SUPPORTS_AUDIO`

También se validan las variables opcionales de delay de respuesta y ElevenLabs
cuando las banderas de feature están activadas.

## Autenticación

La auth es intencionalmente simple para la plantilla.

- `POST /auth/login` valida el usuario administrador y la contraseña configurada.
- `GET /auth/validate` chequea el bearer token.

El token es un payload firmado con HMAC, no un flujo estándar de JWT con
libería dedicada. Eso alcanza para la plantilla, pero en un cliente real podés
cambiarlo por tu proveedor de auth preferido sin tocar la arquitectura del
agente.

## El estado del agente

El grafo está gobernado por `AgentState` en `src/agent/agent.types.ts`.

Ese estado es el contrato entre nodos. Los campos típicos son:

- `sessionId`
- `userMessage`
- `history`
- `finalResponse`
- `intent`
- `needsHuman`
- `leadStatus`
- `supportStatus`
- `queueStatus`
- `chatMongoId`
- `orderNumber`
- `handoffReason`
- `entities`
- `salesAction`
- `supportAction`
- `selectedSku`
- `awaitingSalesConfirmation`

Cuando construyas un cliente real, este es el primer lugar que suele cambiar.
No lo pienses como un detalle de implementación. Es el esquema de la
conversación.

## Diseño del grafo

El grafo vive en `src/agent/agent.graph.ts`.

Forma actual:

- `__start__ -> router`
- `router -> sales | support | human | unknown`
- la rama de ventas puede seguir por catálogo, compra, micro-cierre,
  aclaración o handoff
- la rama de soporte puede seguir por tracking o reclamo
- `human` y `unknown` también pueden alimentar el actualizador de estado
- `chat_lead_status` cierra el loop actualizando el registro del chat

El patrón importante es este:

- Mantené cada nodo chico y enfocado.
- Usá edges condicionales para decidir el ruteo.
- Dejá que el grafo se encargue de la orquestación, no el controlador.
- Guardá el snapshot del grafo después de cada turno.

## Nodos

Los nodos son funciones async simples que reciben estado y devuelven un patch
parcial.

Ya tenés estos patrones en la plantilla:

- `router.node.ts`: clasifica intención.
- `unknown.node.ts`: hace una pregunta corta si la intención no está clara.
- `human.node.ts`: prepara el texto de handoff.
- `chat-lead-status.node.ts`: sincroniza metadatos de la conversación.
- `sales/*.node.ts`: decisión comercial, catálogo, compra, aclaración, handoff, micro-close.
- `support/*.node.ts`: decisión de soporte, tracking, reclamo.

### Cómo crear un nodo nuevo

1. Definí su responsabilidad en una sola frase.
2. Decidí qué campos lee de `AgentState`.
3. Decidí qué campos escribe de vuelta.
4. Si necesita razonamiento estructurado, usá un schema Zod en `agent.schema.ts`.
5. Mantenelo sin efectos laterales salvo que la acción realmente requiera persistencia.

Responsabilidades típicas:

- Router: clasificar mensaje y elegir una rama.
- Decisión comercial: saber si el usuario quiere navegar, comprar, aclarar o escalar.
- Tracking: responder una consulta de estado con datos de pedido.
- Reclamo: crear un ticket y dejar el caso marcado para revisión humana.
- Handoff humano: generar el texto final de escalamiento.

## Salidas estructuradas del LLM

Usá schemas Zod desde `src/agent/agent.schema.ts` cuando el nodo necesite un
contrato JSON estricto.

Ese patrón se usa para:

- clasificación de intención del router
- selección de acción comercial
- selección de acción de soporte
- chequeos de confirmación sí/no

La ventaja es que el LLM no devuelve texto libre cuando el nodo necesita una
decisión legible por máquina. Eso hace al grafo más determinista y componible.

## Generación de texto

El texto final visible para el usuario se genera dentro del nodo que corresponda.

Flujo típico:

1. El nodo arma un prompt con:
   - instrucciones de sistema
   - historial reciente
   - el mensaje actual
   - los datos de negocio necesarios
2. El nodo llama al LLM.
3. El resultado se normaliza a string.
4. El string se guarda en `finalResponse`.

La plantilla usa prompts distintos según la rama:

- router para clasificación.
- sales para recomendación y cierre.
- support para tracking o reclamos.
- handoff para lenguaje de escalamiento.

### Reglas importantes de escritura para el asistente

- Mantené las respuestas cortas y naturales.
- Hacé como mucho una pregunta por turno.
- Evitá lenguaje interno de sistema.
- No inventes datos de negocio.
- No pidas datos sensibles salvo que el flujo real lo requiera.
- Si el usuario ya dio suficiente contexto, seguí en lugar de volver a preguntar.

## Generación de audio

La plantilla puede generar audio con ElevenLabs.

La implementación actual en `src/agent/agent.service.ts` hace esto:

- chequea `ELEVENLABS_TTS_ENABLED`
- filtra respuestas demasiado largas o no aptas para TTS
- normaliza el texto para que suene mejor al hablarlo
- llama a ElevenLabs
- devuelve `{ mime, base64 }` junto con la respuesta textual

El audio es opcional y debe tratarse como una capa de presentación, no como
parte de la lógica conversacional.

### Cuándo debería generarse audio

La política actual es conservadora:

- solo respuestas cortas
- nada que parezca catálogo
- nada de listas largas
- nada de contenido pesado en precios o tablas

Es un buen default porque TTS funciona mejor con respuestas breves y
conversacionales.

## Modelo de persistencia

El estado de la conversación se persiste en MongoDB.

### `chats`

Representa la sesión de conversación.

Campos útiles:

- `externalChatId`
- `source`
- `status`
- `leadStatus`
- `supportStatus`
- `queueStatus`
- `intentLast`
- `needsHuman`
- `handoffReason`
- `lastUserMessageAt`
- `graph`

El campo `graph` guarda un snapshot del último estado del grafo.
Eso hace que el agente sea retomable y auditable.

### `chat_messages`

Guarda la transcripción de la conversación.

Cada mensaje contiene:

- `chatId`
- `role`
- `content`
- `meta`
- `createdAt`

Ese historial es el que se vuelve a cargar en el siguiente turno.

### Datos de demo de ventas y soporte

La plantilla también incluye persistencia de ejemplo para:

- productos
- ventas
- casos de soporte

Estos módulos son ejemplos de integraciones específicas del negocio.
Para un cliente real, reemplazalos por:

- servicio de catálogo
- servicio de órdenes
- servicio de tickets o reclamos
- CRM o integración de handoff humano

## Sesión y locking

`src/cache/redis-lock.service.ts` provee un lock por sesión.

Por qué importa:

- las plataformas de chat pueden mandar mensajes solapados
- los agentes pueden tardar porque llaman al LLM o a una API externa
- sin lock, dos requests pueden mutar la misma conversación al mismo tiempo

Usá el lock alrededor de todo el turno de `chat()`.

`src/cache/cache.service.ts` es un wrapper de cache tolerante a timeouts.
Usalo para lecturas costosas o externas, no como fuente de verdad.

## Cómo implementar un cliente real

Cuando onboardeás un cliente real, seguí este orden:

1. Definí los dominios de negocio.
2. Reemplazá los servicios de demo por servicios reales.
3. Adaptá `AgentState` al workflow del cliente.
4. Escribí primero el nodo router.
5. Agregá un nodo por cada acción de negocio.
6. Conectá el grafo con edges condicionales.
7. Persistí chat y estado del grafo.
8. Agregá TTS solo cuando el flujo de texto ya esté estable.

### Primer entregable recomendado para un cliente nuevo

Arrancá con:

- un router
- una rama principal de negocio
- un nodo de handoff
- persistencia de transcripción
- persistencia del snapshot del grafo

Después sumás el resto.

## Puntos de extensión prácticos

Normalmente vas a personalizar estas áreas:

- `src/agent/agent.types.ts` para el contrato de estado
- `src/agent/agent.schema.ts` para salidas estructuradas
- `src/agent/agent.graph.ts` para la orquestación
- `src/agent/nodes/**` para la lógica de negocio
- `src/constants/env.schema.ts` para configuración runtime
- `src/chats/**` para el comportamiento de persistencia
- `src/sales/**` y `src/support/**` para integraciones reales
- `src/agent/agent.service.ts` para ejecución del turno y armado de respuesta

## Endpoints de demo

- `POST /agent/chat`
- `POST /messenger/webhook`
- `GET /chats`
- `GET /sales`
- `GET /support/cases`

Estos endpoints sirven para demo de la plantilla, pero lo importante es el
patrón del agente, no los módulos específicos.

## Notas para mantenedores

- Esta plantilla está pensada de forma opinada alrededor de un grafo por asistente.
- Mantené los nodos chicos y testeables.
- Mantené los prompts específicos del negocio y no mezcles orquestación con contenido.
- Guardá el estado de la conversación después de cada turno.
- Usá Redis locks cuando puedan llegar múltiples mensajes para la misma sesión.

