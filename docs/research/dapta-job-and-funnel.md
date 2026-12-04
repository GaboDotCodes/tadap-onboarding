# Dapta: vacante de Software Engineer, funnel de adquisición y stack público

Investigación hecha el 2026-12-04 solo con fuentes primarias: las páginas de Dapta, su documentación oficial (docs.dapta.ai) y sus repos públicos en GitHub. No se creó cuenta ni se envió ningún formulario. Cada afirmación cita su URL. Las inferencias van solo en la última sección, marcadas como tales.

## TL;DR

- **El stack real es TypeScript/Node, no solo "NodeJS".** La vacante lista `NodeJS | JavaScript | Python | MongoDB | AWS | SQL | AI APIs | Microservices | Distributed Systems`. Los dos repos open source de Dapta (dForms y dCal) son monorepos Turborepo + pnpm con **Next.js 16 (App Router) + NestJS + Drizzle + Postgres** (SQLite en dev), Docker y zod. Además traen `CLAUDE.md`, `GLOSSARY.md`, `docs/adr` y `.claude/skills`. La app principal (app.dapta.ai) es **Angular** servida por CloudFront (AWS), y el login usa **WorkOS AuthKit**.
- **Funnel actual:** la landing de Google Ads está en español y le habla a "ventas B2B en LATAM". Promete "CREA TU AGENTE DE VOZ IA EN 2 MINUTOS" y todos los CTA ("Prueba Dapta Gratis") llevan a `app.dapta.ai/register`, que pasa por el login hospedado de WorkOS (email con código, Google, Microsoft o LinkedIn). **La landing no ofrece que Dapta te llame**: solo "Agenda una Demo" (formulario dForms) y un widget "Talk to Dapti / Try our live demo".
- **"Agente desde la URL de tu web" ya existe, pero dentro del producto.** Al crear un Voice Agent, en el paso Company Context, pegas tu **Website URL** y "Generate Context" escribe la descripción de tu empresa. Luego Dapta redacta el prompt en vivo y lo pruebas con Web Call en el navegador. La demo puede llevar esto **antes del registro** y agregar dos cosas: investigar a la persona y hacer una llamada real a su teléfono.
- **Restricciones de la llamada real:** una llamada contestada cuesta 333 créditos por minuto (≈ US$0.33/min). Las llamadas a un "Test Number" son gratis, pero esos números solo existen en planes pagos o en el trial, y el trial de Pro (7 días) **pide tarjeta**. El acceso gratuito tiene datos que no cuadran entre fuentes: los docs dicen 7.000 créditos al registrarse y la home muestra un plan "Gratis $0 / 2k Créditos".
- **Cómo integrarse con Dapta (patrón documentado):** un flow de Flow Studio con **Webhook Trigger** y el nodo **"Dapta Phone Call"**, al que se le pasan variables dinámicas `{{...}}`. Las voces vienen de ElevenLabs y OpenAI, el LLM por defecto es "Dapta Auto" y la telefonía es Dapta-managed, Twilio o SIP propio.
- **Audiencia:** el sitio en inglés le apunta a PYMEs de EE. UU. (casos en New York, Denver y Miami; hay vacantes en Phoenix). El sitio en español habla de "PYMEs" y la landing de Ads de "LATAM" y "español neutro". No encontré ninguna fuente primaria que diga explícitamente "negocios hispanohablantes en EE. UU.".

---

## 1. La vacante: Software Engineer

Fuente: https://careers.dapta.ai/jobs/software-engineer

- **Área y seniority:** "Engineering", "Mid". Fecha de publicación: **May 6, 2025**. Sigue abierta en el listado de vacantes del 2026-12-04 (https://careers.dapta.ai/jobs).
- **Ubicación:** "🇨🇴 Bogota, 🇦🇷 Buenos Aires / Arg Remote".
- **Cómo describen el rol:** "We're hunting for a hardcore builder…". También: "If you've pushed Node.js apps to handle millions of requests, and AI tools are already part of your daily toolkit — you might be who we are looking for." Se presentan como "early-stage, VC-backed, growing fast, and shipping hourly", con este objetivo: "We need a technical lead who's ready to shape the product's core architecture."
- **Qué harás (What You'll Do):**
  - Liderar al equipo de ingeniería en arquitectura, desarrollo y despliegue.
  - Diseñar sistemas que escalen: "thousands of concurrent users and millions of requests per minute".
  - "Stay hands-on with NodeJS — writing, reviewing, and obsessing over code."
  - "Work side-by-side with product and design to create fast, intuitive, AI-driven user experiences."
  - "Build proof-of-concepts, hack together experiments, and iterate based on customer feedback."
  - Mantenerse al día con tendencias, herramientas y técnicas de IA.
- **Requisitos (You Have):**
  - Grado o maestría en CS, o experiencia práctica equivalente.
  - "2+ years of NodeJS experience — scaling production-grade applications is a must."
  - 2+ años en ingeniería de software, idealmente en SaaS o productos de IA.
  - "Solid knowledge of AWS, PostgreSQL databases, and distributed systems."
  - Gusto por la arquitectura limpia, la escalabilidad y el rendimiento.
  - Mentalidad curiosa: "you're the kind of person that just has to test every new AI tool."
  - Buena comunicación: "because scaling is also about scaling people."
- **Tech Stack, cita exacta:** `NodeJS | JavaScript | Python | MongoDB | AWS | SQL | AI APIs | Microservices | Distributed Systems`
- **Puntos extra (Bonus Points):** startups de alto crecimiento; productos ya lanzados con integraciones de AI/ML; "Are addicted to ChatGPT, LangChain, or similar tools"; "Love jumping into customer conversations and building what they need."
- **Cómo aplicar:** un formulario en la misma página, "Step 1 of 2". Pide First name, Last name, Email, Phone (con código de país), LinkedIn profile y Resume (.pdf o .docx, máximo 5 MB), todos obligatorios. La página no muestra qué pide el paso 2.
- **Lo que la página no dice:** salario, tipo de contrato, take-home o etapas de entrevista.
- **Dato técnico de la página:** careers.dapta.ai corre en Next.js sobre Vercel (cabeceras `x-powered-by: Next.js` y `server: Vercel` de https://careers.dapta.ai/jobs/software-engineer).

## 2. Funnel actual: landing de Google Ads

Fuente: https://dapta.ai/ai-calls-register-v1-gad/ (título de la página: "Agente de Voz IA para Ventas B2B | AI Voice Agent | Dapta")

**Promesa e idioma.** La página está en español, con selector a inglés.
- Kicker: "¿Tienes +200 Inbound Leads al mes?"
- H1: "CREA TU AGENTE DE VOZ IA EN 2 MINUTOS Y CONVIERTE MÁS LEADS"
- Subtítulo: "Tu AI Voice Agent llama a leads inbound, los califica y agenda reuniones en tu calendario. Voicebot para Empresas B2B listo en 2 minutos."
- Datos destacados: "4.7", "2 min para crear tu primer agente" y "+100.000 empresas usan voz IA para vender más". La home dice "Trusted by 50,000+ companies" (https://dapta.ai/), así que las cifras no coinciden entre páginas.
- Afirmaciones del producto:
  - "llama a cada lead en 30 segundos"
  - "Texto a voz natural en español neutro y +28 idiomas"
  - "suena 100% humano"
  - "En pruebas ciegas, el 73% de prospectos no distingue la voz IA de un humano" (sin metodología)
  - "Estudios muestran que contactar al lead en el primer minuto multiplica por 9 la probabilidad de conversión" (sin fuente)
- Audiencia en el texto: "primera plataforma de inteligencia artificial voz diseñada específicamente para ventas B2B en LATAM", "las empresas LATAM necesitan" y "Es la única plataforma que une bot chat IA + voz IA en LATAM".

**Pasos que describe (no es un formulario):**
- "Proporciona el contexto de tu negocio"
- "Entrena a tu agente: Indícale a tu agente qué debe hacer, y estará listo para trabajar."
- "Integra y crece"

En el FAQ: "Eliges template (sales, soporte, agendamiento), conectas tu CRM, defines el script base y la real voice AI está lista para llamar."

**Plantillas mostradas:** "Calificador de Leads AI (SDR)", "Seguimiento de Ventas AI", "Especialista de Cobranzas AI", "Crea el Tuyo" ("Crea un agente de IA personalizado en 2 minutos sin usar código") y "+30 plantillas más".

**CTAs y adónde llevan:**
- "Prueba Dapta Gratis", en el hero y repetido varias veces → `https://app.dapta.ai/register/?utm_source=cpc&utm_medium=google_ads&utm_campaign=Search_Registros_Brand-LA`
- "Probar Gratis", en las tarjetas de plantilla
- En el nav: "Empieza Gratis" (`app.dapta.ai/register/?utm_source=direct&utm_medium=website_Free_Trial`), "Agenda una Demo" (formulario dForms en `app.dforms.ai`) e "Iniciar Sesión" (`app.dapta.ai/login`)
- Widget "Talk to Dapti" con el texto "Try our live demo — Experience how our AI voice agents handle conversations in real time." El contenido se carga por JS y no aparece en el HTML.

**Campos del registro.** La landing no tiene formulario embebido. El CTA lleva a la SPA `app.dapta.ai/register`, y el login hospedado (`auth.dapta.ai/sign-up` redirige a `api-auth.dapta.ai/user_management/...provider=authkit`, o sea WorkOS AuthKit) muestra "Email · Continue with email · Continue with Google · Continue with Microsoft · Continue with LinkedIn" (https://auth.dapta.ai/sign-up). Según los docs, el registro manual pide "first name, last name, and a valid email address" y luego un código de verificación por email; también se puede entrar con Google (https://docs.dapta.ai/my-account/account/how-to-create-an-account-in-dapta.md). No vi qué onboarding viene después del registro porque eso exige crear cuenta.

**Precios y prueba en la landing.** No muestra montos, ni condiciones de prueba, ni si pide tarjeta. Solo "Prueba Dapta Gratis" y un banner "BLACK FRIDAY DEAL" sin detalle. También muestra un banner de webinar ("Learn how to use AI to sell up to 70% more for FREE · Held in Spanish · Wed, Aug 26 · 6:00 PM ET") que, a la fecha de esta investigación, ya parece vencido.

**Prueba social.** Caso MTA University: "120x faster follow-up", "+25% more enrollments". Testimonios de Oscar Gomez (MTA University's Partner Agency), Benedicta Mendez (Skydropx), Hannah Brownlee, Daniel Salinas (Thalla), Juan Camilo Garcia y Christian Perez. Integraciones: "HubSpot, Salesforce y +30 CRM".

**Tecnología de la página.** WordPress con Elementor y el tema UiCore/Vault, alojado en WP Engine (cabecera `x-powered-by: WP Engine` en https://dapta.ai/pricing/; clases `elementor-*` y "UiCore Framework" en el HTML de la landing).

## 3. dapta.ai: productos, precios, la función "agente desde URL" y clientes

### Líneas de producto

Menú de la landing y de la home (https://dapta.ai/):

| Grupo | Productos |
| --- | --- |
| Voice AI | AI Voice Agent; WhatsApp AI Calls |
| Text AI | AI Text Agents (SMS y chat web); WhatsApp AI Agents; Messenger AI Agents ("New") |
| Notas y asistente | AI Notetaker; Dapti AI Sales Agent ("Ask for reports, client answers and new leads in plain words") |
| Captura y agenda | dForms; dCal ("New") |
| Automatización | AI Workflow Automation (Flow Studio en los docs); Sequences; Dapta MCP ("Use Dapta from Claude, ChatGPT and other AI tools") |

- **Hero en inglés:** "Build your first AI Sales Agent in 2 minutes. One AI platform to call and text your leads, take meeting notes, build forms and book appointments, so you close more deals." Además: "Enterprise Security - SOC 2" (https://dapta.ai/).
- **Hero en español:** "Crea tu ejército de ventas con IA en 2 minutos". La meta description dice "automatizar las ventas en PYMEs" (https://dapta.ai/es/), y la del sitio en inglés, "automate sales for SMBs" (https://dapta.ai/).
- **Docs:** describen Dapta como "an all-in-one, user-friendly platform for developing and deploying AI agents and automations… No code required". Sus módulos son Text Agents, Voice Agents, Flow Studio, dForms, dCal y Dapti (https://docs.dapta.ai/readme.md).

### Precios

Fuentes: https://dapta.ai/es/pricing/ y https://docs.dapta.ai/my-account/how-credits-work-in-dapta/plans-and-pricing.md

| Plan | Precio | Créditos/mes | Lo esencial |
| --- | --- | --- | --- |
| Pro | US$99/mes | 100k | 5 usuarios, 5 workspaces, autoservicio |
| Scale Up | US$499/mes | 500K | usuarios ilimitados, onboarding asistido |
| Prime | US$1,499/mes | 1,5M | solutions engineer, grupo de WhatsApp/Slack |
| Custom/Enterprise | "Habla con ventas" | créditos por consumo | — |

- Todos los planes incluyen agentes y flows ilimitados.
- "1,000 credits = US$1." Pagando anual hay un 16.7% de descuento (docs de planes).
- **Trial:** "New accounts can start Pro with a 7-day free trial. You add a card when you start". Al día 7 se cobra si no cancelas. Scale-Up y Prime no tienen trial (docs de planes).
- **Sin plan pago:**
  - Los docs dicen: "A new account gets 7,000 free credits when you sign up". La cuenta gratuita permite construir agentes, pero "free web calls and Test Numbers need an active paid plan". En plan Free, una web call cuesta 200 créditos por minuto (https://docs.dapta.ai/my-account/how-credits-work-in-dapta/plans-and-pricing.md).
  - La home en español muestra en cambio un plan "Gratis $0 … 2k Créditos, 1 Agente, 2 Flujos, 1 Usuario" (https://dapta.ai/es/). **Estas dos fuentes no coinciden.**
- **Costos unitarios** (https://docs.dapta.ai/my-account/how-credits-work-in-dapta.md):

  | Concepto | Créditos |
  | --- | --- |
  | Llamada contestada | 333 por minuto (redondeado al minuto) |
  | Buzón de voz | 75 |
  | No contesta u ocupado | 45 |
  | Llamada fallida | 0 |
  | Llamada a Test Number registrado | 0 |
  | Respuesta de texto IA | 40 |
  | Número de EE. UU. | ≈1.380 por mes |

  Según el mismo doc, el costo por minuto agrupa "a language model (such as GPT or Claude), speech-to-text and text-to-speech (such as ElevenLabs or Deepgram) and a telephony carrier". Con 333 créditos por minuto, Pro cubre "about 300 minutes" al mes.

### Crear un agente desde la URL del sitio web

Esta función está documentada públicamente.

- **Flujo de creación** (https://docs.dapta.ai/ai-voice-agents/creating-a-voice-agent.md). Voice Agents → New Agent tiene dos caminos: "Create with Dapti" (describes el agente en un chat) o "Create from scratch". Este último tiene cuatro pasos:
  1. Plantilla o Custom Voice Agent, más el idioma.
  2. **Agent Context:** Language, Agent Name, Purpose (Meeting Confirmation, Lead Qualification, Debt Collection, Customer Service, Schedule Meetings, Send Reminders o Custom), Timezone (por defecto, US Pacific) e Important Instructions.
  3. **Company context:** Company Name, "**Website URL** (optional): paste your website and click **Generate Context**. Dapta reads it and writes the description for you", y Company Description, que puedes editar.
  4. **Test:** "Dapta writes your agent's instructions (its prompt) in real time from everything you entered". Luego "Try your Agent", con **Start Web Call** desde el navegador y transcripción en vivo. Nota de la página: "A web call doesn't ring anyone's phone."
- **El mismo campo en el tab Context:** Website URL + Generate Context, y la descripción se puede reutilizar entre agentes (https://docs.dapta.ai/ai-voice-agents/creating-a-voice-agent/setting-up-company-context.md).
- **Formas de probar un agente:** Web Call, **Phone Call** ("The agent calls a phone number you add"), Test Chat y Simulation, donde una IA hace de cliente (https://docs.dapta.ai/ai-voice-agents/creating-a-voice-agent/test-agent.md).
- **Otros dos caminos que usan una URL:**
  - "Brains", las bases de conocimiento: "upload files, add web pages, or paste text" (https://docs.dapta.ai/llms.txt, entrada Brains).
  - Dapti "Web Research", que puede "search the web, read external URLs" (https://docs.dapta.ai/llms.txt, entrada Web Research).

### Segmentos y casos de clientes

- **Industrias:**
  - En el menú (https://dapta.ai/): Education, SaaS, Law Firms, Home Services, Real Estate, Insurance, Automotive y Coaching & Courses.
  - En la página de clientes se suman Debt Collections, Fintech y Logistics (https://dapta.ai/customers/).
  - Por equipo: Sales, Operations, Marketing, Human Resources y Debt Collections.
- **Casos destacados en la home:**
  - Colwell Law Group, "New York, United States"
  - Aether Mechanical, "Denver, United States"
  - Miami Tech & Arts University, "Miami, United States", que "doubled connections and boosted bookings by 50% in one month" (https://dapta.ai/)
- **Página de clientes:** Nona Cleaning, an Allstate Agency, Cashea, Bold, A Plus Concrete, 30X, Jelpit, Ciencuadras, Baur Pools, British Council, Magnetic Energy, Ipler, LQN, Finkargo y Thalla (https://dapta.ai/customers/).
- **Oficinas que aparecen en las vacantes:** Bogotá, Buenos Aires (remoto) y Phoenix (https://careers.dapta.ai/jobs).

## 4. Señales públicas del stack de ingeniería de Dapta

**GitHub.** La organización es **github.com/Dapta-Tech** (`name: Dapta`, `blog: https://dapta.ai`), con 2 repos públicos. `github.com/dapta` no existe (404). Fuente: GitHub API `orgs/Dapta-Tech`.

- **dapta-forms (dForms)**, https://github.com/Dapta-Tech/dapta-forms
  - Descripción: "dForms: open-source form and quiz builder for AI agents (Next.js + NestJS + Drizzle)". Licencia MIT, rama por defecto `develop`, creado el 2026-07-13.
  - Su `CLAUDE.md` describe: `apps/web` en "Next.js 16 App Router (RSC)"; `apps/api` en "NestJS — public form API, admin/host API, outbox worker"; paquetes `types` (contratos zod), `engine` (lógica pura, "NO I/O"), `db` ("Drizzle schema (pg + sqlite)"), `notifications` y `destinations` (ports/adapters: webhook, hubspot), `mcp` y `shared` ("i18n (en/es)").
  - También dice: "**Postgres is the source of truth** (CI and production); **SQLite is a zero-infra dev accelerator**". El web solo habla con la API por HTTP, y los efectos secundarios se encolan en un outbox que procesa un worker con backoff (`ARCHITECTURE.md`).
  - Tooling: Turborepo, pnpm, Node >= 20.9, Playwright, changesets, commitlint (Conventional Commits) y Docker. La API usa `@aws-sdk/client-s3` (`package.json` raíz y de `apps/api`).
  - Convenciones de agentes: `CLAUDE.md`, `GLOSSARY.md`, `docs/adr/` y `.claude/skills/local-dev`.
- **dapta-calendars-slate (dCal)**, https://github.com/Dapta-Tech/dapta-calendars-slate
  - Misma forma: Next.js + NestJS + Turborepo/pnpm, Node >= 22.13, servidor MCP (`@modelcontextprotocol/server`) y `oidc-provider`.
  - Expone una "Cal.com-compatible API". Su `FLOW-STUDIO-QUICKSTART.md` documenta cómo llamarlo desde Flow Studio con nodos API Request.
  - Para contribuir: PRs contra `develop`, con título Conventional Commit y firma DCO (https://docs.dapta.ai/dcal/developers.md).

**App principal (app.dapta.ai).**
- **Angular:** `<app-root>`, comentarios que mencionan "environment.prod.ts" y "Angular's router", y un splash que se pinta "before Angular loads".
- **Infraestructura:** nginx; bundles en `cdn.dapta.ai` detrás de **CloudFront (AWS)**; hosts de API `api.dapta.ai`, `backend.dapta.ai` y `clone-services.dapta.ai` (IAM).
- **Auth:** WorkOS.
- **Telemetría:** PostHog, GTM, HubSpot scripts y UserGuiding.
- Los comentarios del código citan tickets "GEN-1885" y "GEN-1901".

Fuentes: HTML de https://app.dapta.ai/register/ y cabeceras de https://cdn.dapta.ai.

**Proveedores de IA y voz según los docs:**
- **Voces TTS:** "provided by Eleven Labs and OpenAI", con más de 40 voces masculinas y 50 femeninas (https://docs.dapta.ai/ai-voice-agents/how-to-set-up-your-ai-voice-agent/voice-agent-settings-guide/configure-voice-voice.md). Modelos de voz: ElevenLabs Flash v2.5, Turbo v2, Turbo v2.5 y Multilingual v2 (https://docs.dapta.ai/ai-voice-agents/how-to-set-up-your-ai-voice-agent/voice-agent-settings-guide/configure-voice-voice-model.md).
- **LLM de voz:** "Dapta Auto" es el modelo por defecto desde el 20 de octubre de 2026. "Dapta doesn't show it, on purpose" (https://docs.dapta.ai/ai-voice-agents/how-to-set-up-your-ai-voice-agent/dapta-auto.md).
- **Costos de voz:** el doc de créditos menciona GPT o Claude como LLM, y ElevenLabs o Deepgram como STT/TTS (https://docs.dapta.ai/my-account/how-credits-work-in-dapta.md).
- **Flow Studio:** tiene nodos de IA para Google Gemini, OpenAI y Claude, con fallback opcional (https://docs.dapta.ai/flow-studio/ai-nodes.md).
- **Telefonía:** número gestionado por Dapta, "your own Twilio trunk", u otro SIP o PBX (https://docs.dapta.ai/ai-voice-agents/phone-numbers/connecting-your-sip-trunk.md).
- **WhatsApp:** Meta directo, o Kapso (https://docs.dapta.ai/llms.txt).
- **Docs y MCP:** los docs viven en GitBook y exponen `llms.txt` y un servidor MCP (https://docs.dapta.ai/llms.txt). Dapta MCP conecta Claude, ChatGPT, Codex y Cursor (https://docs.dapta.ai/dapta-mcp/mcp.md).

**Cómo disparar una llamada desde fuera (patrón documentado):**
- Un flow en Flow Studio con **Webhook Trigger** recibe la petición HTTP. Luego un nodo **"Dapta Phone Call"** elige el Voice Agent y mapea variables como `{{item.firstname}}` y `{{item.phone}}` (https://docs.dapta.ai/ai-voice-agents/ai-voice-agents/voice-agent-use-case-calling-and-logging-hubspot-leads.md). Los triggers usan una "Public Route URL" y aceptan GET, POST, PUT, PATCH o DELETE (https://docs.dapta.ai/llms.txt, entrada Setting Up Triggers).
- **Variables dinámicas:** se escriben `{{variable_name}}` en la sección `# Input Variables` del prompt. Hay nombres reservados: `{{call_id}}`, `{{direction}}`, `{{user_number}}`, `{{agent_number}}` y `{{current_time_<timezone>}}` (https://docs.dapta.ai/ai-voice-agents/how-to-set-up-your-ai-voice-agent/using-dynamic-variables.md).
- **Resultados de la llamada:** Post Call Analysis los envía a Google Sheets, HubSpot o un flow de Dapta (https://docs.dapta.ai/llms.txt, entrada Post Call Analysis – Destinations).

**Lo que no se pudo confirmar:** no hay señal pública de Vue ni de React en la app principal (es Angular). La vacante menciona MongoDB, pero ningún repo público lo usa; usan Postgres y SQLite.

---

## Implicaciones para la demo (INFERENCIAS, no hechos)

Todo lo de esta sección es interpretación mía a partir de los hechos de arriba.

1. **Usar el stack de sus repos abiertos.** TypeScript en un monorepo pnpm/Turborepo, con Next.js (App Router) y una API Node (NestJS si cabe en el tiempo), zod para los contratos compartidos, Drizzle sobre Postgres (SQLite en dev) y Docker. Así un ingeniero de Dapta reconoce la estructura al instante. Usar el patrón **ports/adapters**, por ejemplo una interfaz `VoiceCallProvider` con un adapter de Dapta y otro mock, y el **outbox** para efectos secundarios como lo hace dForms. Eso deja ver que leíste su código. Es buena idea que el repo de la demo tenga `CLAUDE.md`, `GLOSSARY.md` y ADRs, igual que los suyos. Este repo ya va en esa dirección.
2. **El valor de la demo está en la brecha del funnel.** Hoy la landing promete "2 minutos", pero el lead tiene que registrarse (WorkOS), crear el agente, pegar su URL y probar por web call. Recibir la llamada en su teléfono exige trial con tarjeta. La demo invierte el orden: URL o handle → investigación → **llamada real al teléfono del lead antes de registrarse**. Eso es el "aha moment" que la landing promete y hoy no entrega. Conviene presentarlo como un rediseño del paso "Proporciona el contexto de tu negocio".
3. **Reusar conceptos de Dapta, no inventar otros.** Hablar de "Company Context", "Generate Context", "Purpose: Lead Qualification Call", "Test Agent / Phone Call" y variables `{{contact_name}}`, `{{company_description}}`. La salida de la investigación se puede modelar como el payload que Dapta necesitaría para crear el agente: Company Name, Website URL, Company Description, Agent Context e Important Instructions.
4. **Integración realista.** El camino documentado para disparar una llamada sin API privada es un webhook de Flow Studio → nodo "Dapta Phone Call" con variables dinámicas. Si no hay acceso a eso, un adapter mock bien aislado, tras la interfaz del punto 1, es honesto y fácil de enchufar después.
5. **Costos y abuso son el tema de ingeniería que más va a interesar.** Una llamada cuesta unos US$0.33 por minuto. Una llamada gratis antes del registro, abierta al público, necesita:
   - tope de duración (1 a 2 minutos)
   - verificación del teléfono (OTP)
   - límites por IP, teléfono y dominio
   - captcha
   - bloqueo de números premium o internacionales
   - una idempotency key por lead

   Explicitar esto encaja con lo que pide la vacante sobre "concurrency/millions of requests" y sistemas distribuidos: cola de trabajos, reintentos con backoff y estado de la llamada por webhook.
6. **Español primero, bilingüe.** La landing de Ads es en español, LATAM y "español neutro", y la home en inglés apunta a PYMEs de EE. UU. La demo debería detectar el idioma del sitio del lead, investigar en ese idioma y hacer la llamada en español por defecto, con opción de inglés. dForms ya trae i18n en/es, así que es coherente con cómo construyen.
7. **Ajustar la seniority del mensaje.** La vacante dice "Mid", pero describe un "technical lead" que define arquitectura. La demo y el README deberían mostrar decisiones de arquitectura (ADRs, trade-offs, cómo escala) además de la UI. Y deberían incluir algo de IA hecho con criterio (grounding con fuentes, evaluación o simulación de la llamada), en línea con "Build proof-of-concepts… iterate based on customer feedback".
8. **Detalles que pueden sumar:** registrar UTM/gclid como hace su app (`utm_campaign=Search_Registros_Brand-LA`), mostrar la transcripción en vivo como su "Try your Agent", y cerrar con un CTA hacia `app.dapta.ai/register` con el contexto ya precargado.
