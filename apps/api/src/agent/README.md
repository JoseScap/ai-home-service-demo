# Módulo Agent

Esta carpeta contiene la implementación del agente usada por la plantilla de
API.

La guía canónica de implementación vive en:

- [`apps/api/README.md`](../../README.md)

Usá ese documento como fuente de verdad para:

- arquitectura del agente
- diseño del grafo
- responsabilidades de los nodos
- contrato de estado
- modelo de persistencia
- generación de texto y audio
- locking de sesiones

Esta carpeta contiene el código runtime de la plantilla:

- `agent.service.ts`
- `agent.graph.ts`
- `agent.types.ts`
- `agent.schema.ts`
- `nodes/**`

Cuando adaptes esta plantilla a un cliente real, actualizá primero el README
principal y después mantené esta carpeta enfocada en detalles de implementación.
