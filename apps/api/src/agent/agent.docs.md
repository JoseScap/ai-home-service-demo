# Notas de diseño del agente

Este documento es una referencia compacta del grafo del agente.
La guía de implementación más larga vive en [`apps/api/README.md`](../../README.md).

## Idea central

El agente es un orquestador guiado por grafo. El grafo decide:

- cómo clasificar el mensaje del usuario
- qué rama de negocio seguir
- cuándo pedir aclaración
- cuándo crear un registro de negocio
- cuándo escalar a una persona
- qué texto devolver
- si la respuesta también debe sintetizarse como audio

## Contrato de estado

`AgentState` es el contrato que fluye por el grafo.

Debería incluir solo los datos necesarios para tomar la siguiente decisión:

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

## Forma del grafo

El patrón actual del grafo es:

- `__start__ -> router`
- `router -> sales | support | human | unknown`
- las ramas de negocio pueden emitir actualizaciones de metadatos
- `chat_lead_status` sincroniza el registro de la conversación
- el grafo termina después de persistir el estado

## Responsabilidad de los nodos

Mantené cada nodo pequeño.

- `router.node.ts`: clasificar intención.
- `unknown.node.ts`: hacer una pregunta corta de aclaración.
- `human.node.ts`: preparar el lenguaje de escalamiento.
- `chat-lead-status.node.ts`: actualizar los metadatos del chat.
- nodos de ventas: manejar navegación, compra, micro-cierre y handoff.
- nodos de soporte: manejar tracking y reclamos.

## Generación de texto

Los prompts a nivel de nodo deberían:

- incluir historial reciente
- incluir el mensaje actual del usuario
- incluir solo los datos de negocio que el nodo necesita
- devolver JSON estructurado o una respuesta final en lenguaje natural

Usá salida estructurada cuando el nodo tenga que devolver decisiones legibles por máquina.

## Generación de audio

El audio es opcional y debe tratarse como presentación, no como lógica de negocio.

La política actual es sintetizar solo respuestas cortas que suenen naturales en TTS.

## Persistencia

Usá MongoDB para:

- sesiones de chat
- mensajes de chat
- snapshots del grafo
- registros de negocio como órdenes o casos

Usá Redis solo para:

- lockear una sesión durante un turno
- cache opcional de lecturas costosas

## Regla práctica

Si cambiás el comportamiento del agente, actualizá primero el README raíz.
Si cambiás detalles de implementación, actualizá el nodo o el servicio
correspondiente y mantené esta nota alineada con el código.
