# Llamada Demo con un Agente Demo genérico disparado por webhook de Flow Studio

Dapta no tiene API REST pública para llamar: crear agentes va por su MCP y las llamadas salen de un flow de Flow Studio con el nodo "Dapta Phone Call" (ver `docs/research/dapta-api.md`). Decidimos crear **un único Agente Demo a mano** con un prompt hecho de `{{variables}}` y, por cada Lead, hacer un POST al webhook de un flow con su teléfono y los perfiles como variables. La URL del webhook lleva la autenticación dentro, así que solo vive en el backend. Si no hay créditos o Dapta falla, se cae a la **Muestra de Llamada**.

## Considered Options

- **Un agente por Lead vía MCP (`create_voice_agent`)**: más vistoso, pero el nodo de llamada exige el "Agent ID for flows", que la API no devuelve al crear el agente, y llenaría la cuenta de agentes.
- **Solo Muestra de Llamada**: más barata, pero pierde el momento que justifica la demo.
