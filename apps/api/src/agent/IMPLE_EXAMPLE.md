# Plan de implementación: Agent v1

Ventas + Soporte + handoff humano + Mongo `Chat`/`ChatMessage` + cache

## Objetivo

Implementar un agente basado en LangGraph con:

- un **router** que clasifica intención: `sales | support | human | unknown`
- un nodo **Sales** que actúa como **closer** y solo después deriva a humano si hace falta
- un nodo **Support** que:
  - consulta estado de un pedido
  - crea un reclamo o ticket
  - deriva a humano cuando corresponde
- un nodo **Human** que hace el **handoff** real a un operador
- persistencia en MongoDB de:
  - `Chat`
  - `ChatMessage`
- uso opcional, pero recomendado, de **cache** para:
  - lock de concurrencia por chat
  - caching de lecturas lentas si hay integraciones externas

---

## Estado actual de la plantilla

- `apps/api/src/agent/agent.types.ts`: `AgentState` mínimo.
- `apps/api/src/agent/agent.graph.ts`: grafo mínimo con nodos placeholder.
- `apps/api/src/agent/nodes/*`: nodos placeholder `router`, `sales`, `support`, `human`, etc.
- MongoDB: `apps/api/src/database/database.module.ts` ya configura `MONGO_URI`.
- Cache: `apps/api/src/cache/cache.module.ts` + `apps/api/src/cache/cache.service.ts` + `apps/api/src/cache/redis-lock.service.ts` ya existen si `REDIS_URL` está seteado.

---

## Decisiones de diseño

### Intenciones mínimas

- `sales`: preventa, precio, stock, envíos, promociones, “quiero comprar”.
- `support`: postventa, reclamos, consulta de pedido, “mi pedido”, “no llegó”, “quiero reclamar”.
- `human`: explícito “quiero hablar con una persona” o “asesor humano”.
- `unknown`: ambiguo.

### Reglas clave

- **Ventas es closer**: antes de transferir a humano debe hacer 1 a 3 intentos razonables de cierre.
- Si el usuario insiste en humano o hay bloqueo, setear `needsHuman=true` y derivar.
- **Soporte**:
  - si falta `orderNumber`, pedirlo de forma corta y directa
  - si hay reclamo complejo o el usuario pide humano, `needsHuman=true`
- **Human node**: es el único nodo que consume `needsHuman=true` y realiza la derivación real.

---

## Paso a paso: cambios por archivo

## 1) Expandir `AgentState`

Archivo: `apps/api/src/agent/agent.types.ts`

Agregar campos recomendados:

- `intent`: `'sales' | 'support' | 'human' | 'unknown'`
- `needsHuman`: `boolean`
- `chatMongoId?`: `string`
- `orderNumber?`: `string`
- `handoffReason?`: `string`
- `history?`: `{ role: 'user' | 'assistant' | 'system'; content: string; createdAt?: string }[]`
- `entities?`: para extracción de datos como `customerName`, `phone`, `address`
- `supportAction?`: `'tracking' | 'claim' | 'question'`

Notas:

- `history` puede poblarse desde `ChatMessage` en Mongo.
- `orderNumber` se puede extraer por regex simple (`ORD-123`) o con LLM más adelante.

---

## 2) Definir schemas Mongo: `Chat` y `ChatMessage`

Crear módulo o carpeta sugerida:

- `apps/api/src/chat/`

### 2.0) Definición concreta de schema

La implementación recomendada es con `@nestjs/mongoose` usando schemas/models con timestamps.

Colección: `chats`

Campos sugeridos:

- `_id`: ObjectId
- `externalChatId`: string único
- `status`: `'open' | 'handoff_pending' | 'handed_off' | 'closed'`
- `intentLast`: `'sales' | 'support' | 'human' | 'unknown'`
- `needsHuman`: boolean
- `handoffReason?`: string
- `lastUserMessageAt?`: Date
- `graph`: snapshot/version del estado actual

Índices recomendados:

- `externalChatId` unique
- `status`
- `updatedAt`

Colección: `chat_messages`

Campos sugeridos:

- `_id`: ObjectId
- `chatId`: ObjectId ref `Chat`
- `role`: `'user' | 'assistant' | 'system'`
- `content`: string
- `meta?`: objeto libre
- `createdAt`: Date

Índices recomendados:

- `{ chatId: 1, createdAt: -1 }`
- `{ chatId: 1, role: 1, createdAt: -1 }`

### 2.1) Entidad `Chat`

Campos mínimos:

- `_id`
- `externalChatId`: string
- `status`: `'open' | 'handoff_pending' | 'handed_off' | 'closed'`
- `intentLast?`: último intent detectado
- `needsHuman`: boolean
- `createdAt`, `updatedAt`

### 2.2) Entidad `ChatMessage`

Campos mínimos:

- `_id`
- `chatId`: ObjectId ref `Chat`
- `role`: `'user' | 'assistant' | 'system'`
- `content`: string
- `createdAt`

### 2.3) Servicios

- `ChatService`
  - `getOrCreateByExternalChatId(externalChatId)`
  - `setStatus(chatId, status)`
  - `markNeedsHuman(chatId, reason?)`
- `ChatMessageService`
  - `append(chatId, role, content)`
  - `listRecent(chatId, limit=20)`

### 2.4) Wiring

En `apps/api/src/app.module.ts` ya existe `DatabaseModule`.
Solo hace falta:

- `ChatModule` que exporte `ChatService` y `ChatMessageService`
- importar `ChatModule` donde se necesite, por ejemplo en `apps/api/src/agent/agent.module.ts`

### 2.5) Persistir el estado del grafo dentro de `Chat`

Objetivo:

- que `Chat` persista el estado del grafo (`AgentState`) a medida que el agente muta
- que el agente pueda retomar contexto sin depender solo de `ChatMessage`
- que se pueda auditar en qué estado quedó la conversación

Recomendación v1: guardar un **snapshot** del estado actual.

Agregar en `Chat` un subdocumento `graph`:

- `graph.version`: number
- `graph.updatedAt`: Date
- `graph.state`: objeto JSON serializable de `AgentState`

Forma de uso:

- Antes de invocar el grafo:
  - cargar el chat desde Mongo
  - si existe `chat.graph.state`, mergearlo como estado previo sin pisar `userMessage`
- Después de invocar el grafo:
  - persistir `chat.graph.state = finalState` o un subconjunto
  - incrementar `chat.graph.version`

Qué conviene guardar en `graph.state`:

- `intent`
- `needsHuman`
- `orderNumber`
- `entities`
- `supportAction`
- `plan` si se agrega más adelante

Qué no conviene guardar, o conviene resumir:

- `history` completa, porque ya vive en `chat_messages`

Alternativa v2: eventos o patches.

- En lugar de un snapshot único, guardar `graph.events[]` con diffs por nodo.
- Tradeoff: más complejidad y más escritura, pero más trazabilidad.

---

## 3) Implementar el nodo Router

Archivo: `apps/api/src/agent/nodes/router.node.ts`

Responsabilidad:

- leer `state.userMessage` y, si existe, `history`
- setear:
  - `intent`
  - `needsHuman` si el intent es `human`
  - opcionalmente `supportAction` si el intent es `support`

Implementación v1, sin LLM, rápida:

- heurística por keywords:
  - sales: `comprar`, `precio`, `promo`, `stock`, `envío`, `cuánto`
  - support: `pedido`, `orden`, `reclamo`, `garantía`, `no llegó`, `devolución`
  - human: `humano`, `asesor`, `persona`, `operador`
- si detecta `ORD-\d+`, setear `orderNumber`

Salida:

- retornar `Partial<AgentState>` con esos campos

---

## 4) Implementar Sales node

Archivo: `apps/api/src/agent/nodes/sales.node.ts`

Objetivo:

- resolver preventa y cerrar antes de escalar

Reglas de closer v1:

- si el usuario pide humano explícitamente, setear `needsHuman=true` y `handoffReason='user_requested'`
- si pregunta algo concreto como precio, stock o envío, responder y terminar
- si muestra intención de compra, hacer cierre:
  - pedir un dato faltante por vez
  - proponer el siguiente paso claro
- si está trabado o hay enojo después de varios intentos, setear `needsHuman=true`

Dependencias sugeridas para v2:

- LLM para manejo conversacional
- servicio de catálogo o stock

En v1 se puede dejar con respuestas template y reglas.

Importante:

- no derivar automáticamente a humano ante la primera duda
- solo hacerlo si:
  - el usuario lo exige
  - faltan datos críticos y no los provee
  - el flujo se estanca

---

## 5) Implementar Support node

Archivo: `apps/api/src/agent/nodes/support.node.ts`

Responsabilidad:

- decidir qué hacer:
  - `tracking`: consulta estado del pedido
  - `claim`: levantar reclamo

Reglas v1:

- si no hay `orderNumber`:
  - pedirlo de forma breve, por ejemplo: `Pasame tu número de orden (ej. ORD-001)`
  - no escalar todavía, salvo que el usuario pida humano
- si hay `orderNumber`:
  - `tracking`: consultar estado
  - `claim`: crear ticket y confirmar
- si el usuario pide humano o el caso excede reglas, setear `needsHuman=true` y `handoffReason='support_escalation'`

Dependencias típicas:

- `OrderService`
- `TicketService`

---

## 6) Implementar Human node

Archivo: `apps/api/src/agent/nodes/human.node.ts`

Responsabilidad:

- crear un ticket o registro de derivación
- marcar el chat como escalado en Mongo
- responder al usuario confirmando la derivación

Salida:

- `finalResponse`: `Te derivo con un asesor humano. Puede demorar unos minutos...`

Nota:

- este nodo debería ser el único punto de verdad para el handoff
- `Sales` y `Support` solo deberían setear `needsHuman=true` y la razón

---

## 7) Cablear el grafo LangGraph

Archivo: `apps/api/src/agent/agent.graph.ts`

Cambios:

- expandir `GraphState` para incluir los campos nuevos del estado
- importar y usar:
  - `createRouterNode`
  - `createSalesNode`
  - `createSupportNode`
  - `createHumanNode`
  - `createUnknownNode` opcional

Estructura recomendada:

- `__start__ -> router`
- `router ->` sales, support, human o unknown según intención
- después de sales, support o unknown:
  - si `needsHuman` -> human
  - si no -> `__end__`

Esto requiere `addConditionalEdges` desde cada nodo hacia human o end.

---

## 8) Persistencia de chat e historial dentro de `AgentService.chat()`

Archivo: `apps/api/src/agent/agent.service.ts`

Objetivo:

- reemplazar `sessionId` random por:
  - si viene `chatId`, usarlo como `externalChatId`
  - si no, crear uno y devolverlo como hoy
- antes de invocar el grafo:
  - `ChatService.getOrCreateByExternalChatId(sessionId)`
  - `ChatMessageService.append(chatMongoId, 'user', message)`
  - `ChatMessageService.listRecent(...)` para llenar `state.history`
- después de invocar el grafo:
  - `ChatMessageService.append(chatMongoId, 'assistant', finalResponse)`
  - si `finalState.needsHuman` o el nodo human corrió, llamar a `ChatService.markNeedsHuman(...)`

---

## 9) Cache: cuándo usarla y cuándo no

### Ya tenés

- `RedisLockService.withLock(sessionId, ...)`: evita carreras si llegan mensajes simultáneos del mismo chat
- `AppCacheService`: wrapper tolerante a timeouts

### Recomendación v1

- mantener el lock
- cachear solo lecturas costosas, por ejemplo `getOrderStatus(orderNumber)`
  - key: `order_status:${orderNumber}`
  - TTL: 30 a 120 segundos según el negocio
- no cachear `ChatMessage` como fuente de verdad

---

## 10) Checklist de pruebas manuales

### Ventas

- `Hola, cuánto sale X?` -> responde como ventas, no deriva
- `Quiero comprar` -> pide dato faltante y avanza
- `Quiero un humano` -> intent human o needsHuman true -> human node -> confirmación

### Soporte

- `Dónde está mi pedido?` sin `ORD-xxx` -> pide número
- `Mi pedido es ORD-001, dónde está?` -> responde con estado
- `Quiero reclamar por ORD-001` -> crea reclamo o deriva según la regla

### Concurrencia

- enviar 2 requests seguidos con el mismo `chatId` -> no debe romper el estado

---

## Notas finales

- Este documento describe una v1 más grande; la guía principal de implementación
  vive en `apps/api/README.md`
- Si más adelante querés LLM:
  - router: clasificador con salida estructurada usando Zod para `intent`
  - sales/support: prompts + tools
