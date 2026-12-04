# Dapta: ¿se puede crear un agente de voz y lanzar una llamada por API?

Investigado el 2026-12-04 solo con fuentes primarias públicas: docs.dapta.ai (EN y ES), un JSON de plantilla oficial enlazado desde esas docs y la landing dapta.ai/ai-calls-register-v1-gad. No se inició sesión, no se creó ninguna cuenta y no se llamó a ningún endpoint autenticado.

Convención: **[Doc]** significa que lo dice la página citada. **[Inferencia]** es una deducción mía a partir de lo documentado.

---

## TL;DR

**Veredicto: "Crear agente + llamar vía API: sí"**, aunque no existe una API REST clásica para esto. Las piezas son tres:

- **Crear y configurar el agente:** el **Dapta MCP** (`https://mcp.dapta.ai/mcp`), al que se entra con una API key de workspace. La documentación dice explícitamente que admite "custom scripts". Herramientas: `create_voice_agent` y `preview_update_voice_agent` → `commit_update_voice_agent`.
- **Lanzar la llamada:** se ejecuta un **flow de Flow Studio** con el nodo **Dapta Phone Call** (From, To, Agent y Variables). Hay dos formas:
  1. llamar al **webhook público (Public Route)** del flow;
  2. usar `preview_execute_flow` → `commit_execute_flow` por MCP.
- **Variables por llamada:** se pasan en el nodo como `{{variable}}`, que el prompt sustituye. Esto está documentado.

**Recomendación práctica para la demo** (es la vía más robusta y la menos dependiente de esquemas no documentados): **crear a mano un "agente demo" genérico y un flow "Call From Webhook"**. El backend hace un POST al webhook del flow con `to_number` y el contexto scrapeado como variables. La creación de un agente por lead vía MCP queda como extra opcional: el esquema de entrada de `create_voice_agent` no está publicado y hay que verlo con `tools/list` usando tu key.

---

## 1. ¿Hay API pública para (a) crear/configurar agente, (b) llamar, (c) pasar variables?

### Superficies que existen

| Superficie | Qué es | Fuente |
|---|---|---|
| **Dapta MCP** | Servidor MCP (Model Context Protocol) en `https://mcp.dapta.ai/mcp`. Expone 156 herramientas: 123 de lectura y 33 de escritura. Permite conectarse con API key "for scripts, automations, or a connection fixed to one workspace". | [Doc] https://docs.dapta.ai/dapta-mcp/mcp , https://docs.dapta.ai/dapta-mcp/tools-reference |
| **Flow Studio: trigger "Public Route"** | Cada flow puede exponerse como endpoint HTTP (GET/POST/PUT/PATCH/DELETE) con "Authentication in URL". | [Doc] https://docs.dapta.ai/flow-studio/setting-up-triggers-in-flow-studio |
| **Flow Studio: nodo "API"** | Llamadas **salientes** desde un flow hacia APIs de terceros (el ejemplo es Cal.com). **No** es una API de Dapta para terceros. | [Doc] https://docs.dapta.ai/dapta-docs-es/flow-studio/actions/api |
| **Webhooks salientes** | Dapta hace POST a tus URLs: post-call, flows, Notetaker, sequences. | [Doc] https://docs.dapta.ai/integrations/webhook-set-up |
| **Sequence con fuente "Connect webhook"** | Un sistema externo envía contactos en tiempo real a una sequence de llamadas. | [Doc] https://docs.dapta.ai/ai-voice-agents/how-to-create-your-first-campaign-in-dapta/create-a-campaign |
| **API REST pública de voice agents** | **No encontrada.** En las docs no hay referencia REST/OpenAPI para agentes de voz ni para llamadas. Solo dCal y dForms tienen "REST API"/"public API" propias, y son otros productos. | [Doc] índice https://docs.dapta.ai/llms.txt y sitemap ES https://docs.dapta.ai/dapta-docs-es/sitemap-pages.xml |

### (a) Crear o configurar un agente de voz

- [Doc] La herramienta MCP `create_voice_agent` ("Create voice agent") existe. Es una escritura que "adds new data" y "Reaches outside Dapta". Es una de las cuatro herramientas que actúan **sin** paso preview/commit. https://docs.dapta.ai/dapta-mcp/tools-reference , https://docs.dapta.ai/dapta-mcp/key-concepts
- [Doc] El flujo de creación: "pick a starting template, choose a language, and share your company details. Claude writes the agent's prompt for you and creates it". https://docs.dapta.ai/dapta-mcp/skills/voice-agents
- [Doc] Para modificar un agente (prompt, velocidad, naturalidad de la voz, sensibilidad a interrupciones, webhook, extracción post-call) se usa `preview_update_voice_agent` y luego `commit_update_voice_agent` con un token de un solo uso. https://docs.dapta.ai/dapta-mcp/skills/voice-agents , https://docs.dapta.ai/dapta-mcp/key-concepts
- [Doc] `list_voices` lista las voces disponibles. Los modelos de voz que ofrece la UI son ElevenLabs Flash v2.5, Turbo v2, Turbo v2.5 y Multilingual v2. https://docs.dapta.ai/dapta-mcp/tools-reference , https://docs.dapta.ai/ai-voice-agents/how-to-set-up-your-ai-voice-agent/voice-agent-settings-guide/configure-voice-voice-model
- [Doc] **Knowledge base ("Brains"):** el MCP solo trae `list_brains` y `get_brain`, ambas de lectura. Crear un Brain está documentado solo en la UI: Data Studio → Brains, y se asigna a un máximo de 5 agentes desde Settings. https://docs.dapta.ai/dapta-mcp/tools-reference , https://docs.dapta.ai/ai-voice-agents/how-to-set-up-your-ai-voice-agent/brains
- [Doc] El servidor MCP ya no tiene herramientas de web search: "your AI client uses its own web tools". El scraping lo tiene que hacer tu backend. https://docs.dapta.ai/dapta-mcp/setup
- [Inferencia] Los **parámetros exactos** de `create_voice_agent` y `preview_update_voice_agent` (nombres de campos, si aceptan `prompt` crudo, `voice_id`, `language`, `brain_id`) **no están publicados**. Hay que obtenerlos con `tools/list` en el MCP usando tu key.
- [Inferencia] Sin preview no puedo saber si `preview_update_voice_agent` permite asignar un Brain a un agente.

### (b) Disparar una llamada saliente a un número

- [Doc] **No hay herramienta MCP de "llamar a un número" directa.** Las vías que pueden generar llamadas son:
  - `commit_execute_flow` ("Run flow", "Reaches outside Dapta");
  - `commit_attach_sequence_contacts` (añadir contactos a una sequence de llamadas);
  - `commit_add_crm_contacts_to_pipeline` / `commit_move_crm_contact_stage`, cuando la etapa está ligada a una sequence.

  https://docs.dapta.ai/dapta-mcp/tools-reference , https://docs.dapta.ai/dapta-mcp/safety-and-security
- [Doc] **Nodo "Dapta Phone Call"** (en Flow Studio se busca como "Make a Call"). Lo describe así: "connects a Flow Studio automation directly to your Voice Agents so the flow can place a call. You set a From number … and a To number, pick which agent handles the call, and pass dynamic variables". Reglas:
  - el From "NEEDS to be a registered phone number. That one is by default Dapta's phone number";
  - los números van con `+` y código de país;
  - "Every time the flow will be executed, the agent will call that number".

  https://docs.dapta.ai/flow-studio/nodes/dapta-phone-call
- [Doc] Hay una plantilla oficial **"Call From Webhook"** en Flow Studio: "Un disparador HTTP recibe la solicitud del webhook. El nodo llamar_contacto realiza la llamada con los datos proporcionados… Permite la activación dinámica de llamadas a partir de eventos externos". https://docs.dapta.ai/dapta-docs-es/agentes-de-voz-ia/analiza-tus-llamadas/guia-avanzada-plantillas-de-integracion-de-llamadas-ia-y-google-sheets-con-franja-horaria/plantillas-de-integracion-a-llamadas-ia-webhook-logs
- [Doc] "A flow's webhook URL … includes that flow's own key, because that is the address an agent or a script uses to run the flow." Además, la herramienta MCP `get_flow_webhook_url` lo devuelve. https://docs.dapta.ai/dapta-mcp/safety-and-security , https://docs.dapta.ai/dapta-mcp/skills/flow-studio
- [Doc] Alternativa vía sequences: crear una sequence con fuente "Connect webhook". Hay que tener en cuenta varias reglas: cola de batches, "1 call every 3 seconds", ventanas horarias, cooldown de 1 h por contacto y "Finish switches the sequence on". Para una demo "inmediata" encaja peor que el flow. https://docs.dapta.ai/ai-voice-agents/how-to-create-your-first-campaign-in-dapta/call-logic-and-limits , https://docs.dapta.ai/ai-voice-agents/how-to-create-your-first-campaign-in-dapta/create-a-campaign

### (c) Variables dinámicas por llamada

- [Doc] Los placeholders se escriben `{{variable_name}}` en el prompt, preferiblemente en la sección `# Input Variables`. Un nombre válido empieza por letra o `_` y solo lleva letras, dígitos o `_` (sin puntos, guiones ni espacios). https://docs.dapta.ai/ai-voice-agents/how-to-set-up-your-ai-voice-agent/using-dynamic-variables
- [Doc] Variables reservadas que no se pueden sobrescribir: `call_id`, `direction`, `user_number`, `agent_number`, `current_time`, `current_time_<tz>`. Misma URL.
- [Doc] En el nodo Dapta Phone Call, la lista "Name" se lee del prompt del agente. El valor puede ser fijo o "dinámico", tomado de un nodo anterior (por ejemplo `trigger`). https://docs.dapta.ai/flow-studio/nodes/dapta-phone-call
- [Doc] La sintaxis para leer el cuerpo del trigger HTTP es `{{trigger.body.<campo>}}`. Ejemplo documentado: `{{trigger.body.call.to_number}}`. https://docs.dapta.ai/ai-voice-agents/ai-voice-agents/voice-agent-use-case-calling-and-logging-hubspot-leads
- [Doc] El JSON oficial de la plantilla (enlazado desde la página de plantillas) muestra cómo está configurado el nodo `custom.dapta_phonecall`: campos `from_number`, `to_number`, `agent_id` y `variables` (lista key/value, por ejemplo `{"key":"client_name","value":"{{contact_list.item.first_name}}"}`). Archivo: `call_from_google_sheets_list.json`, enlazado desde la página de plantillas de arriba.
- [Inferencia] Los docs no mencionan un límite de longitud para el valor de una variable. Meter un bloque grande (resumen del negocio + persona) en una sola variable debería funcionar, pero hay que probarlo.

---

## 2. Si la creación por API no fuera viable: ¿disparar un agente pre-creado?

**Sí, documentado.** Es la vía recomendada para la demo:

1. [Doc] Se crea el agente en la UI con un prompt genérico que use variables. https://docs.dapta.ai/ai-voice-agents/creating-a-voice-agent
2. [Doc] Se crea un flow desde la plantilla "Call From Webhook", o desde cero: Trigger HTTP → Dapta Phone Call. https://docs.dapta.ai/flow-studio/start-from-a-template , link de plantillas arriba
3. [Doc] Se activa la Public Route con el toggle y se copia la URL completa con la autenticación. https://docs.dapta.ai/flow-studio/setting-up-triggers-in-flow-studio
4. [Doc] En el nodo se mapea `To` y las variables desde `trigger`. https://docs.dapta.ai/flow-studio/nodes/dapta-phone-call
5. El backend hace un POST a esa URL por cada lead.

[Inferencia] Aún no está verificado si el campo **Agent** del nodo (en la UI es un select) acepta un valor dinámico como `{{trigger.body.agent_id}}`. Si lo acepta, un solo flow serviría para agentes creados por MCP. En el JSON de la plantilla el valor es un string plano (`agent_id: "agent_…"`), lo que sugiere que sí, pero no está documentado.

---

## 3. Autenticación, planes, límites, costos, restricciones de llamadas

### Autenticación
- [Doc] **API key del MCP:** se crea en el admin panel → menú de la cuenta (email abajo a la izquierda) → **MCP Access** → "Advanced: connect with an API key" → Create API key. Cada key pertenece a un solo workspace y **solo la crea el owner**. Se muestra una sola vez. Máximo 10 keys activas por workspace. https://docs.dapta.ai/dapta-mcp/setup/mint-your-api-key
- [Doc] Uso desde scripts: header `x-api-key: <key>` o `Authorization: Bearer <key>` contra `https://mcp.dapta.ai/mcp`. Si `Authorization` va sin `Bearer`, devuelve 401. https://docs.dapta.ai/dapta-mcp/setup , https://docs.dapta.ai/dapta-mcp/troubleshooting
- [Doc] La alternativa al API key es OAuth, que solo sirve para owners/admins. Una preview hecha por login solo la puede confirmar la misma persona. https://docs.dapta.ai/dapta-mcp/safety-and-security
- [Doc] **Webhook del flow:** la autenticación va dentro de la URL ("Public Route (Authentication in URL)"). No usa la key del MCP. https://docs.dapta.ai/flow-studio/setting-up-triggers-in-flow-studio , https://docs.dapta.ai/dapta-mcp/safety-and-security
- [Doc] El modelo preview/commit funciona así: "Writes come in `preview_*` / `commit_*` pairs. The preview … returns a single-use token". Los previews "are single-use and short-lived". https://docs.dapta.ai/dapta-mcp/key-concepts , https://docs.dapta.ai/dapta-mcp/troubleshooting
- [Inferencia] Con API key, un script puede llamar `preview_*` y después `commit_*` con el token sin intervención humana. La "aprobación en la conversación" es una convención del cliente IA. Hay que confirmarlo en la práctica.

### Planes y créditos
- [Doc] 1.000 créditos = US$1. Pro cuesta US$99/mes con 100.000 créditos, Scale-Up US$499 y Prime US$1.499. **Trial de 7 días en Pro**: requiere tarjeta, da 100.000 créditos y cobra automáticamente al día 7 si no cancelas. Una cuenta nueva sin plan recibe **7.000 créditos gratis**. https://docs.dapta.ai/my-account/how-credits-work-in-dapta/plans-and-pricing , https://docs.dapta.ai/my-account/how-credits-work-in-dapta
- [Doc] Costos de llamada:

  | Resultado | Créditos |
  |---|---|
  | Contestada | 333/min (~US$0,333), redondeado al minuto superior |
  | Buzón de voz | 75 |
  | No contesta / ocupado | 45 |
  | Fallida | 0 |
  | A tu Test Number registrado | 0 |
  | Web call | 0 en planes pagos; 200/min en Free |
  | Run de flow | 1 por run |

  https://docs.dapta.ai/my-account/how-credits-work-in-dapta
- [Doc] **Test Number:** solo en planes pagos, incluido el trial. Solo se puede añadir uno nuevo **una vez al mes** y hace falta saldo positivo. "A call to any other number consumes credits." https://docs.dapta.ai/ai-voice-agents/phone-numbers/how-to-add-a-phone-number-for-testing-in-dapta
- [Doc] Una cuenta gratuita permite explorar y construir agentes. La asignación mensual, las web calls gratis y los Test Numbers requieren plan pago. https://docs.dapta.ai/my-account/how-credits-work-in-dapta/plans-and-pricing

### Rate limits y concurrencia
- [Doc] MCP: 60 tool calls/min por key o login. Analytics pesados: 100/h por workspace. https://docs.dapta.ai/dapta-mcp/safety-and-security
- [Doc] Llamadas simultáneas salientes:

  | Plan | Outbound |
  |---|---|
  | Free | 1 |
  | Pro | 3 |
  | Scale-Up | 10 |
  | Prime / Enterprise | 15 |

  Cada spot extra cuesta US$10/mes. Si se supera el límite, la llamada queda como "Concurrency Limit Reached". https://docs.dapta.ai/ai-voice-agents/phone-numbers/concurrent-calls
- [Doc] Sequences: 1 llamada cada 3 s por sequence y cooldown global de 1 h por contacto. https://docs.dapta.ai/ai-voice-agents/how-to-create-your-first-campaign-in-dapta/call-logic-and-limits
- [Inferencia] No hay rate limit documentado para el webhook público de un flow.

### Números, caller ID y llamadas a EE. UU.
- [Doc] "An agent cannot call or be called until it has a number." Hay cuatro rutas: comprar, verificar uno propio, test number o SIP trunk. https://docs.dapta.ai/ai-voice-agents/phone-numbers
- [Doc] Números comprados en Dapta: **solo de EE. UU.**, ~1.380 créditos/mes (precio del carrier × 1,2), con el primer mes prorrateado. Los números de otros países se piden a soporte (ej.: Colombia ~US$28/mes, México ~US$13/mes). https://docs.dapta.ai/ai-voice-agents/phone-numbers/buying-phone-numbers-through-dapta , https://docs.dapta.ai/my-account/how-credits-work-in-dapta
- [Doc] **Caller ID:** para mostrar un número propio se verifica con una llamada automática y un código por teclado. Luego se elige en Context → **Caller ID**. https://docs.dapta.ai/ai-voice-agents/phone-numbers/verifying-phone-numbers-in-dapta , https://docs.dapta.ai/voice-agents-first-sequence
- [Doc] En el nodo Phone Call, el From por defecto es "Dapta's phone number". https://docs.dapta.ai/flow-studio/nodes/dapta-phone-call
- [Doc] Cumplimiento normativo: "Call contacts who gave you their number, at hours that are legal and polite where they live." https://docs.dapta.ai/voice-agents-first-sequence
- [Doc] La lista Do Not Call se revisa "before every outbound call **a sequence** places". https://docs.dapta.ai/ai-voice-agents/how-to-create-your-first-campaign-in-dapta/do-not-call-list
- [Inferencia] No está documentado si las llamadas lanzadas desde un flow pasan por la lista DNC. No encontré en las docs reglas específicas de TCPA ni de STIR/SHAKEN para voz. Solo hay A2P 10DLC, que aplica a SMS.

---

## 4. Proveedor subyacente

- [Doc] Las docs **no nombran** a ningún orquestador de voz (Retell, Vapi, Bland, etc.) en su texto. Sí mencionan componentes:
  - LLM: "such as GPT or Claude";
  - STT/TTS: "such as ElevenLabs or Deepgram";
  - un "telephony carrier".

  https://docs.dapta.ai/my-account/how-credits-work-in-dapta
- [Doc] Las voces de la UI son modelos de ElevenLabs. https://docs.dapta.ai/ai-voice-agents/how-to-set-up-your-ai-voice-agent/voice-agent-settings-guide/configure-voice-voice-model
- [Doc] En telefonía, Twilio aparece solo como opción BYO (Elastic SIP Trunking). https://docs.dapta.ai/ai-voice-agents/phone-numbers/connecting-your-sip-trunk
- [Inferencia, con evidencia] **Muy probablemente Retell AI.** Hay dos indicios:
  - el JSON oficial de la plantilla de llamadas (ver §1c) usa como valor del selector de agente el campo **`voice_retell_agent_id`**;
  - el webhook post-call se lee como `trigger.body.call.call_id` / `trigger.body.call.to_number`, la misma forma `{event, call:{call_id, to_number, …}}` que documenta Retell (https://docs.retellai.com/features/webhook-overview).

  Aun así, esto **no sirve como superficie de integración**: las credenciales de Retell son de Dapta, no tuyas.
- [Doc/nota] Ese mismo JSON de plantilla contiene URLs internas `api.dapta.ai/api/devops-…/phonecallb?x-api-key=…` con una key de Dapta embebida. No están documentadas como API pública y **no deben usarse**: no son credenciales del usuario.

---

## Plan sugerido para la demo

### Opción recomendada: agente genérico pre-creado + flow webhook

**Preparación manual, una sola vez, en tu cuenta Dapta:**

1. Activa el trial de Pro. Así tienes créditos, Test Number y 3 llamadas outbound simultáneas.
2. Consigue un número desde el que llamar. Dos opciones:
   - compra un número de EE. UU. (~1.380 créditos/mes);
   - verifica tu número.

   Comprueba también si el "Dapta's phone number" por defecto del nodo sirve para llamar al destino que te interesa.
3. Crea el agente "Demo Sales Agent" con un prompt genérico que use variables, por ejemplo:
   ```
   # Input Variables
   - {{lead_name}}: nombre de la persona
   - {{lead_role}}: cargo / persona del lead
   - {{business_name}}: nombre del negocio
   - {{business_summary}}: qué hace el negocio (scrapeado)
   - {{pain_points}}: dolores probables
   - {{pitch_angle}}: ángulo de venta generado
   - {{language}}: idioma preferido (si se quiere)
   ```
   Cada nombre tiene que cumplir las reglas de identificador: nada de puntos ni guiones.
4. En Flow Studio crea un flow (desde la plantilla **"Call From Webhook"** o de cero):
   - **Trigger** HTTP **POST** con la Public Route activada;
   - nodo **Dapta Phone Call**:
     - From = tu número registrado;
     - To = `{{trigger.body.to_number}}`;
     - Agent = "Demo Sales Agent";
     - Variables: `lead_name = {{trigger.body.lead_name}}`, `business_summary = {{trigger.body.business_summary}}`, etc.;
   - opcional: un nodo response.
5. Copia la URL completa del webhook. Puedes leerla en la UI o con la herramienta MCP `get_flow_webhook_url`. Guárdala como secreto en el backend: incluye la key del flow.

**En runtime, en el backend de la demo:**

```http
POST <URL de la Public Route del flow>
Content-Type: application/json

{
  "to_number": "+15551234567",
  "lead_name": "Ana",
  "lead_role": "Head of Sales",
  "business_name": "Acme Dental",
  "business_summary": "Clínica dental en Austin con 3 sedes…",
  "pain_points": "no-shows, leads de Meta sin seguimiento…",
  "pitch_angle": "agente que confirma citas y recupera leads…"
}
```

Esta forma del payload es **mía**: Dapta no impone un esquema, el flow lee lo que tú definas vía `{{trigger.body.*}}`. Lo documentado es la sintaxis `trigger.body` y los campos del nodo (`from_number`, `to_number`, `agent_id`, `variables`).

**Resultados post-call (opcional):** en el agente, Call Analysis → After-call destinations → "Dapta flow". Ese flow puede hacer POST a tu backend con el resumen, la transcripción y `recording_url`. Si "Public call link" está activo, `recording_url` apunta a `files.dapta.ai`, reproducible sin login.
https://docs.dapta.ai/ai-voice-agents/analyze-your-calls/post-call-analysis-destinations , https://docs.dapta.ai/ai-voice-agents/how-to-set-up-your-ai-voice-agent/voice-agent-settings-guide/configure-call-public-call-link

### Extra opcional: un agente por lead vía MCP

1. Desde el backend, cliente MCP (streamable HTTP) contra `https://mcp.dapta.ai/mcp` con `x-api-key`.
2. `tools/list` para leer los esquemas reales de `create_voice_agent`, `preview_update_voice_agent`, `commit_update_voice_agent` y `preview_execute_flow` / `commit_execute_flow`.
3. `create_voice_agent` con idioma, plantilla y contexto de empresa scrapeado. Si hace falta, `preview_update_voice_agent` → `commit_update_voice_agent` para fijar el prompt y la voz.
4. Para llamar: el webhook del flow pasando `agent_id` (si el nodo acepta Agent dinámico) o `commit_execute_flow`.

Cosas a tener en cuenta:
- 60 tool calls/min por key.
- Cada agente creado se queda en la cuenta: hay que limpiar.
- Los Brains no se pueden crear por MCP, así que la "knowledge base" tiene que ir dentro del prompt o de las variables.

### Fallback
Si algo falla (sin créditos, número no permitido, concurrencia), se muestran los prompts generados y una llamada simulada. Otra opción en la UI de Dapta es la **Web Call** del agente: gratis en planes pagos, sirve para hablar con el agente desde el navegador.
https://docs.dapta.ai/my-account/how-credits-work-in-dapta

---

## Preguntas abiertas (verificar en tu cuenta Dapta)

1. **Esquemas MCP:** ¿qué parámetros aceptan `create_voice_agent` y `preview_update_voice_agent`? ¿Se puede pasar el prompt completo, la voz, el idioma, el Brain? Para saberlo, `tools/list` con tu key.
2. **Commit sin humano:** con API key, ¿se puede hacer `commit_*` inmediatamente después de `preview_*` desde un script? ¿Cuánto dura el token de preview?
3. **Agent dinámico en el nodo:** ¿el campo Agent del nodo Dapta Phone Call acepta `{{trigger.body.agent_id}}`?
4. **Formato exacto de la URL de la Public Route** y si admite POST con JSON en el body, accesible como `trigger.body.*`. Ojo: los ejemplos documentados de trigger que lanzan llamadas usan GET. Además, ¿la URL cambia si se renombra el flow? Las docs de Call Analysis Flow advierten que sí, en ese contexto.
5. **Respuesta del webhook:** ¿devuelve el `call_id` de forma síncrona? ¿Se puede consultar el estado (`get_call` por MCP) en tiempo casi real?
6. **"Dapta's phone number" por defecto:** ¿existe en cuentas trial/free? ¿Desde qué país llama? ¿Sirve para llamar a números de EE. UU. sin comprar uno?
7. **Cuenta Free (7.000 créditos):** ¿puede hacer llamadas telefónicas salientes a cualquier número? Las docs le dan 1 slot outbound, pero no aclaran si necesita un número propio.
8. **Límite de longitud** del valor de una variable dinámica, por si hay que meter el contexto scrapeado largo.
9. **DNC y cumplimiento normativo:** ¿las llamadas lanzadas desde un flow (y no desde una sequence) consultan la lista Do Not Call? ¿Hay restricciones o registro (STIR/SHAKEN, CNAM) para llamar a números de EE. UU. desde un número comprado?
10. **Rate limit del webhook público de flows:** no está documentado.

---

## Verificación en la cuenta (MCP, solo lectura) — 2026-12-04

Hice la verificación contra `https://mcp.dapta.ai/mcp` con la API key del workspace (header `x-api-key`) y curl: `initialize` (protocolo `2025-06-18`), `notifications/initialized` y `tools/list`. El servidor responde por SSE y se identifica como **"Dapta" v3.4.12**. Después llamé **solo herramientas de lectura**: `whoami`, `get_my_balance`, `get_my_subscription`, `list_agents`, `get_agent`, `find_input_variables`, `list_phone_numbers`, `get_workspace_flows`, `list_calls`, `get_call`, `list_voices`, `list_entities`, `describe_entity`, `search_node_templates`, `search_flow_templates`, `docs_search` y `docs_get_page`. **No** llamé ningún `preview_*`, `commit_*`, `create_voice_agent` ni `chat_with_text_agent`, y no creé ni modifiqué nada.

Convención: **[MCP]** quiere decir que lo vi en `tools/list` (descripción o esquema) o en la respuesta de una herramienta de lectura. **[Cuenta]** quiere decir que es un dato del workspace.

### Estado de la cuenta

- [Cuenta] Credencial `api_key` (etiqueta "Tadap"), `mcp_access: "full"`, `can_write: true`. La key fija el workspace, así que las herramientas no piden `workspace_id`.
- [Cuenta] Plan **Pro en trial**: `status: "trialing"`, que acaba el **2026-12-11** y entonces cobra US$99/mes con la tarjeta registrada. `credits_capacity` es 107.000 (100.000 del plan + 7.000 gratis) y quedan **106.925 créditos disponibles**: el periodo actual reporta 75 créditos de voz usados.
- [Cuenta] Hay **1 agente de voz**: "Tadap - Agente Personalizado" (`3137417d-2e74-4123-b950-9e881239b886`).
  - Idioma `es-419`, voz "Andrea vendedora paisa" (ElevenLabs `eleven_turbo_v2_5`), modelo `dapta:auto`.
  - Prompt de unos 15.300 caracteres, sobre Alegra. Sin variables `{{…}}` propias en el prompt.
  - Solo tiene la tool `end_call`, ningún Brain y `dapta_webhook` vacío (`webhook_status: "empty"`).
  - `max_call_duration_ms` = 600000 (10 min), `end_call_after_silence_ms` = 30000, detección de buzón activada con acción `hangup`.
- [Cuenta] **0 flows**, **0 números propios** (`list_phone_numbers` → `numbers: []`), 0 Brains vinculados.
  - `list_phone_numbers` también devuelve un `outbound_pool` **compartido** de 10 números de EE. UU. ("Platform-wide rotation pool, not numbers this workspace owns").
- [Cuenta] **4 llamadas** en el historial:
  - 1 **web call** de 78 s (`call_type: "web_call"`, 0 créditos);
  - 3 llamadas telefónicas salientes de prueba (`call_origin: "test-call"`, `is_test_call: true`) desde **+1 323 545 4199** a un móvil **colombiano (+57 301…)**. Las tres terminaron en `voicemail_reached` a los ~2,7 s. El transcript es solo "Hola, buenas...". Cada una costó **75 créditos**.
- [Cuenta] Voces: 115 voces en español en el catálogo (`catalog: "sip_trunk"`), entre ellas 15 con acento colombiano. Proveedores: ElevenLabs, Cartesia, Deepgram y Gemini-live.

### Herramientas (`tools/list`)

El servidor expone **157 herramientas**: 123 de lectura (`list_*`, `get_*`, `search_*`, `docs_*`, analítica) más los pares `preview_*`/`commit_*`. Ojo: los `preview_*` vienen anotados como `readOnlyHint: true`, porque solo validan y devuelven `{preview_token, diff}`; aun así no los llamé. Las escrituras sin preview son cuatro: `create_voice_agent`, `discard_text_agent_draft`, `chat_with_text_agent` y `generate_text_agent_example_questions`.

Por dominio:
- **Voz:** `list_agents`, `get_agent`, `create_voice_agent`, `preview_update_voice_agent`/`commit_update_voice_agent`, `list_voices`, `get_agent_post_call_schema`, `find_input_variables`.
- **Llamadas:** `list_calls`, `get_call`, `search_calls_by_phone`, `export_calls`, `list_calls_with_audio` y analítica (`get_call_analytics`, `get_agent_call_statistics`, `find_qualified_leads`, …).
- **Flows:**
  - lectura y descubrimiento: `get_workspace_flows`, `search_flows`, `get_flow_details`, `get_flow_graph`, `get_flow_node`, `get_flow_webhook_url`, `get_flow_input_schema`, `get_flow_execution_logs`, `get_flow_execution_detail`, `search_node_templates`, `search_flow_templates`, `validate_flow_structure`;
  - escritura: `preview/commit_create_flow`, `_update_flow`, `_patch_flow`, `_execute_flow`, `_archive_flow`, `_rollback_flow`.
- **Agentes de texto/WhatsApp, sequences, CRM, Dapta databases, meetings:** lecturas y pares preview/commit.
- **Cuenta:** `whoami`, `get_my_balance`, `get_my_subscription`.
- **No hay** herramientas para comprar o asignar números, gestionar la lista DNC ni iniciar una web call. Tampoco hay ninguna para "llamar a un número" directamente.

**`create_voice_agent`** [MCP]: sin preview y sin idempotencia. Cada llamada exitosa crea un agente nuevo y facturable.

- Requeridos:
  - `agent_name`;
  - `agent_purpose`: `'101'` Customer Service, `'102'` Schedule Meetings, `'103'` Lead Qualification, `'104'` Surveys, `'105'` Collections;
  - `company_name`, `company_description` (1-3 frases);
  - **`instructions`**: el prompt **se usa tal cual**, la herramienta no genera nada;
  - **`voice_language`**: locale tipo `es-419`, `es-MX`, `en-US`; no acepta nombres de idioma.
- Opcionales:
  - `company_website`, `identity_name` (por defecto "Dapti"), `important_instructions`;
  - **`voice`**: el valor `voice` de `list_voices`; por defecto `11labs-Marissa`, en inglés;
  - **`model`**: sin valor elige `dapta:auto` en telefonía Dapta (o `gpt-4o` en otro caso); se aceptan IDs explícitos;
  - `general_tools`: todas sus propiedades deben ser `"type":"string"`;
  - **`post_call_analysis_data`**: `[{name,type,description}]`;
  - **`dapta_webhook`**: URL https a la que llega el análisis post-call;
  - `voicemail_option`, `enable_voicemail_detection`;
  - `begin_message`/`begin_message_type`, `boosted_keywords` (**se descartan al crear**: hay que fijarlos con update);
  - `analysis_summary_prompt`, `analysis_successful_prompt`, `allow_hidden_voice`.
- **No** acepta duración máxima ni Brains: eso solo se fija con update.
- Devuelve `agent_id` (UUID), `company_context_id`, `agent_context_id` y `verified`.
- Advierte que el botón "Test Call" no inyecta variables, así que un `{{token}}` sin valor se lee en voz alta.

**`preview_update_voice_agent`** [MCP]: actualización *sparse* (solo cambia lo que se envía). Campos:
- Prompt y tools:
  - `instructions`;
  - `general_tools` | `tools_add` | `tools_replace_by_name` | `tools_patch_by_name` | `tools_remove`;
  - `dapta_calendar_actions`.
- Identidad: `name`, `description`, `company_context_id`, `agent_context_id`.
- Voz:
  - `voice`, `voice_language` (acepta `"multi"`), `voice_model`;
  - `voice_temperature` (0-2), `voice_speed` (0,5-2), `voice_volume`;
  - `voice_interruption_sensitivity`, `voice_responsiveness`, `voice_ambient_sound(_volume)`.
- LLM: `model`, `temperature` (0-1), `top_p`.
- Llamada:
  - `begin_message`, `begin_message_type` (`ai_initiates_dynamic`|`ai_initiates_predefined`|`user_initiates`);
  - `end_call_after_silence_ms`, **`max_call_duration_ms`**, `begin_message_delay_ms`;
  - `reminder_trigger_ms`, `reminder_max_count`, `stt_mode` (`fast`|`accurate`);
  - `enable_backchannel`, `normalize_for_speech`, `enable_transcription_formatting`;
  - `boosted_keywords`, `speech_replacements`;
  - `enable_voicemail_detection`, `voicemail_option`.
- Post-call: **`dapta_webhook`**, `post_call_analysis_data`, `analysis_*_prompt`.
- Conocimiento: **`brain_ids`** (Brains en estado `complete`).
- Guardas: `strict_schema`, `strict_tools`, `allow_no_end_call`, `allow_empty_tools`, `allow_hidden_voice`.

`commit_update_voice_agent` solo recibe `preview_token` y relee el agente para verificar (`verified`). Dos avisos del propio servidor:
- **guardar el agente desde la UI borra `dapta_webhook`** (y vuelve a activar la detección de buzón);
- una llamada de prueba hecha a menos de ~10 s de un commit todavía usa la configuración anterior.

**`preview_execute_flow`** [MCP]: parámetros `flow_id` | `flow_name` | `webhook_url`, `payload` (body JSON en POST), `query_params` (en GET), `http_method`, `wait` (true por defecto), `timeout_seconds` (1-300) y `api_key_in_header`.

**`commit_execute_flow`** [MCP]: recibe `preview_token`. Con `wait=true` devuelve `{success, status_code, response_body, executed_at, …}`. Con `wait=false` devuelve `{accepted, fired_at, lookup}`. Dos detalles importantes:
- "**no run id comes back**";
- "This fires a real run: real messages, real calls".

### Respuestas a las preguntas abiertas

1. **Esquemas MCP (`create_voice_agent`, `preview_update_voice_agent`): Resuelta.** Los esquemas están arriba.
   - Prompt completo: sí (`instructions`, verbatim).
   - Voz: sí (`voice`).
   - Idioma: sí (`voice_language`).
   - LLM: sí (`model`).
   - Webhook post-call: sí (`dapta_webhook`).
   - Variables extraídas: sí (`post_call_analysis_data`).
   - Brain y duración máxima: **solo vía update** (`brain_ids`, `max_call_duration_ms`), no en create.
   - Las variables dinámicas no son un parámetro: se escriben como `{{var}}` dentro de `instructions`.
2. **Commit sin humano: Parcialmente resuelta.**
   - [MCP] La key tiene `can_write: true` y el commit solo pide el `preview_token`. Técnicamente nada impide a un script hacer preview → commit.
   - La regla "each commit follows a user message approving its diff" es una instrucción para el cliente IA, no un control del servidor.
   - **Sigue abierta la duración del token**: solo dice "expires after a limited window". Para medirla habría que hacer un preview y un commit reales.
3. **Agent dinámico en el nodo Dapta Phone Call: Resuelta (sí), con matiz.**
   - [MCP] `search_node_templates` devuelve dos plantillas públicas de `custom.dapta_phonecall`:
     - "Dapta Phone Call" (`a9bb5e23-…`): `agent_id` es un `select`;
     - **"Dapta Phone Call Input Agent"** (`488bdd16-dad3-4e64-9512-6db686343445`): `from_number`, `to_number` **y `agent_id` son de tipo `input`** (texto libre). Ahí cabe `{{trigger.body.agent_id}}`.
   - Matiz: el select guarda `voice_voice-provider_agent_id`, el "Agent ID for flows" con forma `agent_…`. No guarda el UUID de Dapta. `describe_entity("voice_agent")` lo confirma: ese id es "what the call rows and the phone-call flow node key off". `preview_create_flow` solo resuelve el UUID a ese id **al hacer commit**, o sea, para valores fijos.
   - Por tanto, con un agente dinámico el webhook tiene que recibir el id `agent_…`. `get_agent` no lo muestra: se ve en la UI ("Agent ID for flows").
   - Falta probar en una ejecución real que el nodo resuelve el mustache.
4. **Formato de la Public Route / POST con JSON: Mayormente resuelta.**
   - [MCP] Formato de la URL, según `get_flow_webhook_url`: `https://api.dapta.ai/api/<end_point>?x-api-key=<key del flow>`.
   - El trigger HTTP admite `trigger_type: "post"` con `trigger_params` de `origin: body`, y el flow lee `{{trigger.body.<campo>}}`. Los nodos Code lo leen como `params.trigger.body`.
   - Si se usa un verbo distinto al declarado, la plataforma devuelve `400 {"error":"Invalid method"}`.
   - `end_point` y `api_key` se generan al crear el flow.
   - **Sigue abierto** si renombrar el flow cambia el `end_point`. Para saberlo: crear un flow, renombrarlo y comparar `get_flow_webhook_url`.
5. **¿El webhook devuelve `call_id`? ¿Se puede consultar el estado? Parcialmente resuelta.**
   - [MCP] El webhook **no devuelve un id de ejecución** ("no run id comes back"). La ejecución se encuentra después con `get_flow_execution_logs(flow_id, started_after=…)` y `get_flow_execution_detail`; el `call_id` de esa respuesta es el id del run, no de la llamada.
   - Lo que contesta el webhook es lo que devuelva el flow. El nodo de llamada expone `response` (`response.result`) y `error`, y con un nodo *response* se podría devolver al caller. **Sigue abierto** si `response.result` trae el `call_id` de la llamada: hace falta una ejecución real.
   - **Consulta posterior: resuelta.**
     - `get_call(call_id)` acepta UUID, `call_<uuid>` o el id de Dapta y devuelve `call_status`, `disconnection_reason`, `duration_ms`, `transcript`/`transcript_object`, `call_analysis` (`call_summary`, `call_successful`, `custom_analysis_data`; `analysis_pending: true` si todavía no se analizó), `recording_url`, `llm_dynamic_variables` (las variables que recibió la llamada) y el coste.
     - `list_calls` filtra por `agent_id`, `phone`, `direction` (`outbound`/`inbound`/`web_call`), fechas, estado, etc.
     - `search_calls_by_phone` busca por número.
   - Las lecturas van contra una **réplica que puede ir minutos por detrás**, así que el MCP no da tiempo real estricto. Para tiempo casi real, la vía es el `dapta_webhook` post-call del agente.
   - Correlación: se puede pasar un `lead_id` como variable y luego encontrarlo en `llm_dynamic_variables`. También existe la variable reservada `{{call_id}}`.
6. **"Dapta's phone number" por defecto: Resuelta para esta cuenta (Pro trial).**
   - [MCP/Cuenta] Ambas plantillas del nodo traen `from_number` por defecto **`+13235454199`** (EE. UU.).
   - Las 3 llamadas de prueba de la cuenta salieron de ese número sin que el workspace tenga números propios, y **conectaron con un móvil de Colombia (+57)**.
   - Existe además un pool compartido de 10 números de EE. UU. para salientes.
   - Llamar a números de EE. UU. desde ese número **no está probado**, aunque es lo esperable. En cuentas Free **sigue abierta**.
7. **Cuenta Free: Sigue abierta.** La cuenta está en trial de Pro, así que no puedo comprobar el comportamiento Free. Haría falta un workspace sin plan.
8. **Longitud máxima de una variable: Sigue abierta.**
   - Ni el esquema ni las docs (`using-dynamic-variables`) dan un límite.
   - Indicio indirecto: el prompt del agente actual tiene ~15.300 caracteres y funciona.
   - Para cerrarla: una llamada de prueba con una variable larga (p. ej. 2-5 KB), revisando `llm_dynamic_variables` en `get_call`.
9. **DNC y cumplimiento normativo: Sigue abierta.** El MCP no tiene ninguna herramienta de DNC y las docs solo mencionan la revisión DNC para sequences. Hay que preguntar a soporte o probar con un número en la lista.
10. **Rate limit del webhook público: Sigue abierta.** Lo único documentado es el límite del MCP (60 llamadas/min por key), que no aplica al webhook.

### Otras preguntas del encargo

- **Web call o chat de texto: Resuelta (solo en la UI).**
  - [Cuenta/MCP] Las web calls existen: en el historial hay una `call_type: "web_call"` que costó 0 créditos en trial. Se inician desde Test Agent → Web Call, y Test Agent también tiene "Test Chat" y "Simulation".
  - El MCP **no tiene ninguna herramienta para iniciar una web call** ni para hablar por texto con un agente de *voz*. `chat_with_text_agent` solo sirve para agentes de texto, y es una escritura: sus tools se ejecutan de verdad.
  - Los agentes de texto tienen un widget embebible en webs (docs "Widget: Embed your Text Agent on a Website"), y `preview_update_text_agent` acepta `mirror_voice_agent_id`. No encontré documentado un widget de voz embebible.
- **Números internacionales (Colombia +57): Resuelta (marcar funciona), con una alerta.**
  - Las 3 llamadas a +57 se marcaron y conectaron. Cada una se facturó como buzón de voz (75 créditos) aunque eran test calls: el número no estaba registrado como Test Number.
  - Las tres acabaron en `voicemail_reached` a los ~2,7 s, justo después del saludo. Eso apunta a un **posible falso positivo de la detección de buzón**, o a un buzón o filtrado del operador. Habría que repetir la prueba contestando de inmediato, o con `enable_voicemail_detection=false`.
- **Duración de la llamada: Resuelta.** `max_call_duration_ms` (solo en update). Las docs dan un rango de **1 min a 2 h**, y el agente actual está en 10 min. `end_call_after_silence_ms` corta por silencio, que en el agente actual son 30 s.
- **Nota sobre el proveedor (§4):** el `get_call` de esta cuenta muestra `vendor: "livekit"` con costos por producto:
  - `elevenlabs` (TTS);
  - `openai` (modelo detrás de `dapta:auto`);
  - `deepgram` (STT);
  - `livekit_sip`.

  En esta cuenta, el runtime de voz es **LiveKit**, no Retell. El campo `voice_retell_agent_id` del JSON viejo de plantillas hoy se llama `voice_voice-provider_agent_id`.

## Llamadas de prueba reales — 2026-12-04

Con aprobación del usuario: se desactivó `enable_voicemail_detection` en "Tadap - Agente Personalizado" y se creó el flow "Tadap - Test llamada webhook" (Webhook POST → nodo "Dapta Phone Call Input Agent" → Respuesta, validado con `strict=false`). Se dispararon dos llamadas a dos celulares colombianos (+57) del usuario.

**Lo que devuelve el flow (resuelve la pregunta 5):** la respuesta del webhook trae **de forma síncrona** el objeto de la llamada: `call_id`, `call_status: "registered"`, `agent_id`, `from_number`, `to_number`, `direction` y `dynamic_variables`. Con ese `call_id`, `get_call` entrega luego el estado, `disconnection_reason`, `in_voicemail`, la transcripción, el resumen, el sentimiento, la grabación y el costo.

**El "Agent ID for flows" es `agent_` + el UUID del agente** (`agent_3137417d-…`), así que se puede derivar de lo que devuelve `create_voice_agent` (corrige la pregunta 3).

**Llamada 1 (primer número):** el teléfono **no sonó**. La llamada se conectó igual: 69 s, `disconnection_reason: inactivity`, el lado remoto solo entregó "audio no reconocido". Costó 666 créditos. Hipótesis: el operador del número desvía las llamadas internacionales o marcadas como spam a un buzón o un mensaje grabado sin hacer sonar el teléfono. Los cortes de ~2,7 s de las pruebas anteriores probablemente eran ese mismo buzón, **bien** detectado: no hubo falsa detección.

**Llamada 2 (segundo número):** sonó y se atendió. 204 s, `disconnection_reason: agent_hangup`, `in_voicemail: false`. Costó 1.332 créditos (≈333 por minuto iniciado). Las variables llegaron a `llm_dynamic_variables` (`nombre`, `negocio`, más un `current_time` que agrega Dapta). El agente siguió su prompt actual (Alegra) de forma natural.

**Observaciones para la implementación:**
- El agente no conoce el número al que llama ("No puedo ver el número desde el que hablamos"): hay que pasarle como variables todo lo que ya sabemos del Lead.
- La duración no está topada en la práctica (204 s en una prueba): hay que fijar `max_call_duration_ms`.
- Algunos operadores colombianos pueden no hacer sonar una llamada desde el número compartido de EE. UU. y Dapta la cobra igual. La detección de buzón de voz sirve para cortar rápido esos casos.
- Créditos usados en las pruebas: ~2.000 de 106.925.
