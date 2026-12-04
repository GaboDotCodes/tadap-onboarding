# Llamada Demo con un Agente Demo genérico disparado por webhook de Flow Studio

Dapta no tiene una API REST pública para hacer llamadas: los agentes se crean por su MCP y las llamadas salen de un flow de Flow Studio con el nodo "Dapta Phone Call" (ver `docs/research/dapta-api.md`). Decidimos crear **un único Agente Demo a mano**, con un prompt hecho de `{{variables}}`, y por cada Lead hacer un POST al webhook de un flow con su teléfono y los perfiles como variables. El flow devuelve el `call_id` en la misma respuesta, y con él se sigue la llamada (estado, buzón de voz, transcripción). La URL del webhook lleva la autenticación dentro, así que solo vive en el backend. Si no hay créditos, Dapta falla o la llamada no llega al Lead, se ofrece la **Muestra de Llamada**.

## Considered Options

- **Un agente por Lead vía MCP (`create_voice_agent`)**: es posible, porque el id que pide el flow es `agent_` + el UUID que devuelve la creación. Lo descartamos porque mete en la ruta crítica un paso lento (vista previa más commit por MCP; una vista previa tardó más de 2 minutos en las pruebas) y llenaría la cuenta de agentes. Además, el agente genérico con variables le da al Lead la misma experiencia.
- **Solo Muestra de Llamada**: es más barata, pero pierde el momento que justifica la demo.
