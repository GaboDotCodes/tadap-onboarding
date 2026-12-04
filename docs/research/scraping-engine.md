# Motor de scraping e investigación para el onboarding: ¿qué usamos?

Investigado el 2026-12-04 con fuentes primarias: docs oficiales (Anthropic vía MCP de docs, Google AI Studio, AWS, cada proveedor), páginas de precios, registro npm, `robots.txt` en vivo de las redes sociales y términos de uso. No se creó ninguna cuenta ni se llamó a ninguna API de pago.

Convención: **[Doc]** significa que lo dice la página citada. **[Inferencia]** es una deducción o estimación mía. **[Secundaria]** es una fuente no primaria; se usa solo cuando la primaria no se pudo descargar.

---

## TL;DR

**Stack recomendado para la demo de 3–4 días** [Inferencia, basada en lo documentado abajo]:

- **Principal: Claude Opus 5.5 con `web_search_20260318` + `web_fetch_20260318`**, sin navegador propio, más **Exa `category: "people"`** como herramienta cliente para el perfil profesional del Lead.
  - Search y fetch corren en la infraestructura de Anthropic, en una sola llamada streaming, y emiten `server_tool_use` que se pueden reenviar tal cual a la UI de Vue.
  - El **límite duro** está en dos sitios. `web_fetch` no renderiza JavaScript. Además respeta `robots.txt`: Instagram, LinkedIn, TikTok, Facebook y X le cierran la puerta. Instagram, Facebook y X bloquean a todos (`User-agent: *` → `Disallow: /`); LinkedIn y TikTok bloquean a `Claude-User` por nombre. Para redes sociales, Claude solo ve lo que aparece en los **resultados de búsqueda**, no la página del perfil.
  - Exa cubre el hueco de LinkedIn sin scrapear LinkedIn: tiene un índice de perfiles profesionales con su propio precio por búsqueda.
- **Fallback: Firecrawl** (`scrape` con render de JS + `search`) como herramientas cliente detrás del mismo loop de Claude. Entra cuando el sitio del negocio es una SPA y `web_fetch` devuelve una página vacía, o cuando un fetch falla con `url_not_allowed` / `url_not_accessible`. Tiene 1.000 créditos gratis al mes y SDK oficial para TypeScript.
- **No hace falta microVM para la demo.** Si se añade un navegador, el camino más barato en tiempo es **Browserbase + Stagehand**, partner oficial del browser toolset de Claude. Alternativa: un contenedor `mcr.microsoft.com/playwright` en el compose, con usuario no-root y seccomp.
- **Stretch goal de redes sociales: actores de Apify** (`apify-client` en TS).
  - Instagram: `apify/instagram-profile-scraper`, oficial, desde $1,60–2,60 por 1.000 perfiles.
  - TikTok: `clockworks/tiktok-profile-scraper`, desde $1 por 1.000.
  - LinkedIn: `harvestapi/linkedin-profile-scraper`, comunitario y sin cookies, desde $3,20–4 por 1.000.
  - El plan Free de Apify trae $5 de uso al mes, suficiente para cientos de perfiles de demo.

### Tabla comparativa

Costo por **Investigación** = una investigación de un Lead, suponiendo ~8 búsquedas, ~10 páginas leídas, ~150k tokens de entrada y ~10k de salida en el LLM. Todos los costos son **[Inferencia]**: cálculo propio sobre precios oficiales.

| Opción | Capacidad | Render JS | Redes sociales | SDK TS | Setup para la demo | Costo / Investigación | Free tier |
|---|---|---|---|---|---|---|---|
| **Claude `web_search` + `web_fetch`** | Search + fetch dentro del LLM | **No** | Solo vía snippets de búsqueda; fetch bloqueado por `robots.txt` | `@anthropic-ai/sdk` | Mínimo (ya elegido) | ~$0,90 con Opus 5.5; ~$0,45 con Sonnet 5.5 (search a $10/1k + tokens) | No (pago por uso) |
| **Gemini: Google Search + URL context** | Search + fetch dentro del LLM | No documentado | No documentado; el contenido con login no está soportado | `@google/genai` | Bajo, pero obliga a cambiar de LLM | ~$0,41 con `gemini-4-hydrogen` (grounding a $14/1k tras 5.000 gratis/mes) | Sí en tokens de algunos modelos; 5.000 búsquedas/mes |
| **AWS AgentCore Browser** | Navegador gestionado (Playwright/CDP), live view | Sí | Navegador real; anti-bot vía Web Bot Auth (preview) | `bedrock-agentcore` (npm 0.6.0, docs mayormente Python) | Alto (IAM, región, rol) | ~$0,01 por sesión de navegador + LLM | Créditos generales de AWS |
| **Amazon Nova Act** | Agente de navegador (modelo Nova) | Sí | Igual que un navegador | Python (no documentado TS) | Alto | $4,75 por hora de agente | No listado |
| **Browserbase + Stagehand** | Navegador gestionado + Search/Fetch API | Sí (sesiones); **Fetch no** | Navegador real; stealth y captcha desde Developer | `@browserbasehq/sdk`, `@browserbasehq/stagehand` | Bajo–medio; partner oficial del browser toolset de Claude | ~$0,004–0,01 de navegador + LLM | 1 hora de navegador; 1.000 search + 1.000 fetch |
| **Steel** | Navegador gestionado (también open source) | Sí | Stealth, proxies, captcha ($3/1k) | `steel-sdk` | Bajo–medio | ~$0,003–0,005 + LLM | $30 en créditos una sola vez |
| **Hyperbrowser** | Navegador + scrape | Sí | Captcha y proxies residenciales desde Startup | `@hyperbrowser/sdk` | Bajo–medio | ~$0,01–0,02 | 5.000 créditos |
| **Browser Use Cloud** | Agente de navegador con LLM propio | Sí | Proxies home-IP, captcha incluido | `browser-use-sdk`; partner del toolset de Claude | Bajo | ~$0,03–0,05 por tarea | $1 de crédito al registrarse |
| **Firecrawl** | Scrape (markdown/JSON) + search + crawl | **Sí** | LinkedIn solo vía proveedores terceros (perfil raíz); el resto, no documentado | `@mendable/firecrawl-js` | **Muy bajo** | ~$0,05 (Hobby) | 1.000 créditos/mes |
| **Jina Reader** (`r.jina.ai`, `s.jina.ai`) | Fetch a markdown + search | Sí por defecto | No evade anti-bot | Solo HTTP (sin SDK) | Muy bajo | ~$0 en la demo | 10M tokens por key nueva; sin key, 20 RPM |
| **Exa** | Búsqueda neuronal + contenidos; índice de **personas y empresas** | No aplica (índice) | Perfiles profesionales (`people`) | `exa-js` | Muy bajo | ~$0,07 | $10/mes de créditos |
| **Tavily** | Search + extract + crawl | No documentado | No documentado | `@tavily/core` | Muy bajo | ~$0,08 | 1.000 créditos/mes |
| **Playwright self-hosted** | Navegador propio en el compose | Sí | Sin stealth ni proxies; el anti-bot recae en nosotros | `playwright` | Medio (imagen, seccomp, RAM) | ~$0 marginal | Gratis |
| **Apify (actores sociales)** | Scrapers por red | No aplica | IG, TikTok, LinkedIn públicos | `apify-client` | Bajo | ~$0,003–0,01 por perfil | $5/mes de uso |
| **Bright Data Web Scraper API** | Scrapers listos por red | No aplica | LinkedIn, IG, TikTok | API HTTP | Bajo–medio | $1,5/1k registros → ~$0,0015 por perfil | 5.000 registros/mes |
| **ScrapingBee** | Fetch con render JS y proxies | Sí (5 créditos) | No documentado | API HTTP | Bajo | <$0,01 | 1.000 créditos una sola vez |

---

## 1. Claude: server tools `web_search` y `web_fetch`

### Versiones y funcionamiento

- [Doc] `web_search` tiene tres versiones:
  - `web_search_20250305`: búsqueda básica.
  - `web_search_20260209`: añade *dynamic filtering*. Claude escribe código que filtra los resultados antes de que entren al contexto.
  - `web_search_20260318`: añade además `response_inclusion`.

  https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool
- [Doc] `web_fetch` tiene cuatro versiones: `web_fetch_20250910` (básica), `web_fetch_20260209` (dynamic filtering), `web_fetch_20260309` (+ `use_cache`) y `web_fetch_20260318` (+ `response_inclusion`). https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-fetch-tool
- [Doc] Las dos son *server tools*: "the API fetches the content during the request and inserts the results into the conversation. You don't run anything or return a `tool_result`." Ambas aparecen en el stream como bloques `server_tool_use`, seguidos de `web_search_tool_result` / `web_fetch_tool_result`. Mismas fuentes.
- [Doc] Opus 5.5 está en la lista de modelos soportados de ambas herramientas. Mismas fuentes.

### Límites

- [Doc] **No renderiza JavaScript**: "The web fetch tool currently does not support websites dynamically rendered with JavaScript." Para esos casos Anthropic remite a su *browser use tool*. https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-fetch-tool
- [Doc] **Solo hace fetch de URLs que ya aparecieron en la conversación**: mensajes del usuario, resultados de herramientas cliente o resultados previos de search/fetch. No puede pedir una URL que solo aparezca en el texto del propio modelo o en el system prompt. Misma fuente.
- [Doc] Si el fetch se bloquea por `robots.txt` o por direcciones privadas, devuelve el error `url_not_allowed`. Texto literal: "URL blocked by domain filtering rules … or by Anthropic-side restrictions, such as private addresses, `robots.txt`…". Misma fuente.
- [Doc] Solo acepta texto, HTML y PDF (`unsupported_content_type`). Las URLs tienen un máximo de 250 caracteres. `max_uses` no tiene valor por defecto. Misma fuente.
- [Doc] Resultados cacheados; se pueden saltar con `use_cache: false` (versión 20260309 o posterior). Misma fuente.
- [Doc] `Claude-User` es el agente que usa Claude cuando accede a webs a petición de un usuario, y los bots de Anthropic respetan `robots.txt`. https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler

### Redes sociales: lo que dicen hoy sus `robots.txt`

Leídos en vivo el 2026-12-04 con `curl`:

| Sitio | Regla relevante | Fuente |
|---|---|---|
| instagram.com | `User-agent: ClaudeBot` → `Disallow: /`, y además `User-agent: *` → `Disallow: /` | https://www.instagram.com/robots.txt |
| linkedin.com | `User-agent: Claude-User` → `Disallow: /`, y `User-agent: *` → `Disallow: /` | https://www.linkedin.com/robots.txt |
| tiktok.com | `Claude-User`, `Claude-SearchBot`, `ClaudeBot`, `Gemini-Deep-Research`, `ChatGPT-User`, etc. → `Disallow: /` | https://www.tiktok.com/robots.txt |
| facebook.com | `User-agent: *` → `Disallow: /` | https://www.facebook.com/robots.txt |
| x.com | `User-agent: *` → `Disallow: /` | https://x.com/robots.txt |

- [Inferencia] `web_fetch` respeta `robots.txt` y estos sitios prohíben a `Claude-User`, o a todos. Por eso un fetch directo de un perfil de Instagram, LinkedIn o TikTok fallará con `url_not_allowed`. Lo único utilizable son los **títulos y snippets** que devuelve `web_search`, que incluyen URLs de perfiles indexados. Sirve para *descubrir* el handle en otras redes, pero no para leer el perfil completo.

### Precio

- [Doc] Search: "$10 USD per 1,000 searches, plus standard token costs". Una búsqueda fallida no se cobra. https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool
- [Doc] Fetch: "no additional charges beyond standard token costs". Una página media de 10 kB son unos 2.500 tokens. https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-fetch-tool
- [Doc] Opus 5.5: $4 / $20 por millón de tokens (entrada/salida), lectura de caché a $0,20/MTok, contexto de 1M. Sonnet 5.5: $2 / $10. Haiku 5.5: desde $0,10 / $0,50. https://platform.claude.com/docs/en/models/opus-5-5/overview
- [Inferencia] **Costo por Investigación** con Opus 5.5:
  - 150k tokens de entrada × $4/M = $0,60
  - 10k tokens de salida × $20/M = $0,20
  - 8 búsquedas × $0,01 = $0,08
  - **Total ≈ $0,90.** Con dynamic filtering, la entrada debería bajar.

### El "browser use tool" de Claude (útil si se añade navegador)

- [Doc] `browser_toolset_20260801` es un *client toolset* con 27 herramientas (`navigate`, `read_page`, `left_click`, `screenshot`, …). "Your application runs every call against its own browser automation; nothing runs on Anthropic's side." https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool
- [Doc] El SDK de TypeScript trae una clase de browser toolset, en beta (`BetaAbstractBrowserToolset20260801`). Hay drivers de partners: "Browser Use, Browserbase, Daytona, and E2B publish their own drivers for the SDK toolsets". Si no, se escribe un driver propio con Playwright. https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk

---

## 2. Google Gemini: Grounding with Google Search y URL context

- [Doc] **Modelos actuales**: familia Gemini 4 (Carbon, Argon, Neon, Hydrogen), Gemini 3.8 Flash, 3.6 Flash, 3.5 Flash-Lite, 3.1 Pro Preview, etc. https://aistudio.google.com/docs/google-search
- [Doc] **Google Search**: herramienta `{ type: "google_search" }` en `@google/genai`. El modelo genera y ejecuta las queries y devuelve anotaciones `url_citation`. Misma fuente.
- [Doc] **Cobro de grounding (Gemini 3 y posteriores)**: por query. "5,000 free search requests per month" compartidas entre modelos; después, **$14 por 1.000**. Se cobra cada query única que el modelo ejecute, aunque no se cite. Límite por defecto: 1.500 al día. Misma fuente y https://aistudio.google.com/docs/pricing
- [Doc] Las sugerencias de búsqueda tienen requisitos de visualización definidos en los Terms of Service. https://aistudio.google.com/docs/google-search
- [Doc] **URL context**: `{ type: "url_context" }`, hasta **20 URLs por petición** y 34 MB por URL.
  - Primero consulta un *index cache* interno y, si la URL no está indexada, hace un *live fetch*.
  - No soporta "Paywalled content", vídeos de YouTube, archivos de Workspace ni audio/vídeo. Pide URLs públicas sin login.
  - Solo lee las URLs indicadas, no los enlaces anidados.
  - El contenido recuperado cuenta como tokens de entrada.

  https://aistudio.google.com/docs/url-context
- [Doc] **La documentación no dice si URL context renderiza JavaScript**, ni menciona redes sociales. Misma fuente.
- [Doc] **Precios de tokens** (paid tier, por millón): `gemini-4-carbon` $4/$20; `gemini-4-neon` $3/$15; `gemini-4-hydrogen` $1,50/$7,50 (con free tier); `gemini-3.8-flash` $0,75/$3,75 hasta el 31-12-2026. https://aistudio.google.com/docs/pricing
- [Inferencia] Gemini sale más barato por Investigación (~$0,41 con Hydrogen) y su búsqueda usa el índice de Google, lo cual es fuerte para descubrir handles. A cambio:
  - **obliga a cambiar el LLM** y el formato de stream (Interactions API);
  - la búsqueda es más cara por query ($14/1k frente a $10/1k);
  - el render de JS y el acceso a redes no están documentados.

  Para 3–4 días no compensa migrar si Claude ya está elegido.

---

## 3. Amazon: "amazon ergo" = Amazon Bedrock **AgentCore** (Browser) y/o **Nova Act**

- [Inferencia] "ergo" casi seguro es "AgentCore" (Amazon Bedrock AgentCore). Su herramienta **Browser** es la que ejecuta un navegador gestionado en sesiones aisladas. **Nova Act** es el agente de navegador de Amazon que se integra con AgentCore.

### AgentCore Browser

- [Doc] "a secure, isolated browser environment for your agents … runs in a containerized environment". Sesiones con timeout configurable: "default: 15 minutes, maximum: 8 hours". Se controla por WebSocket/CDP con Playwright, Nova Act o Strands, con *Live View* para que un humano vea la sesión. https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/browser-tool.html
- [Doc, en preview] La página de gestión de sesiones dice que cada sesión corre en su propia microVM. https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/browser-resource-session-management.html (no se pudo descargar el texto completo; el dato viene del snippet de búsqueda).
- [Doc] **Web Bot Auth (Preview)**: firma cada petición HTTP (draft IETF) para que Cloudflare, HUMAN, Akamai, DataDome y F5 reconozcan al agente. Advertencias de la propia doc: "Not all websites will recognize or allow signed agent traffic" y los dueños de los sitios "may block … regardless of cryptographic signatures". https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/browser-web-bot-auth.html
- [Doc] **Precio**: $0,0895 por vCPU-hora y $0,00945 por GB-hora, cobro por segundo. El ejemplo oficial sale a ≈ $0,0123 por sesión de 10 minutos. No hay free tier específico; solo los créditos generales de AWS ("up to $200"). https://aws.amazon.com/bedrock/agentcore/pricing/
- [Doc] **SDK de TypeScript**: existe el paquete npm `bedrock-agentcore` (v0.6.0, "TypeScript SDK for AWS Bedrock AgentCore"), según el registro npm (https://registry.npmjs.org/bedrock-agentcore). Un post de AWS muestra `PlaywrightBrowser` desde `bedrock-agentcore/browser/playwright` y un componente React `BrowserLiveView` (https://aws.amazon.com/blogs/machine-learning/embed-a-live-ai-browser-agent-in-your-react-app-with-amazon-bedrock-agentcore). El quickstart oficial de Playwright está en Python: https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/browser-quickstart-playwright.html
- [Inferencia] **Esfuerzo de setup**: alto para 3–4 días. Pide cuenta de AWS, rol IAM con trust policy, región y crear el browser tool. El `BrowserLiveView` es atractivo para enseñar el navegador en la UI, pero es React y nuestra UI es Vue.

### Nova Act

- [Doc] Servicio para "building and managing reliable AI agents that automate critical UI workflows". Usa un modelo Nova 2 Lite propio y combina lenguaje natural con **Python**. https://aws.amazon.com/nova/act/
- [Doc] **Precio**: "$4.75 per agent hour". https://aws.amazon.com/nova/pricing/
- [Inferencia] No hay SDK de TS documentado y es caro por hora. Además metería un segundo LLM (Nova) junto a Claude. **Descartado para la demo.**

---

## 4. Navegadores gestionados y APIs de scraping/búsqueda

Versiones de los SDK comprobadas en https://registry.npmjs.org el 2026-12-04: `@browserbasehq/sdk` 2.30.0, `@browserbasehq/stagehand` 4.5.0, `steel-sdk` 0.24.0, `@hyperbrowser/sdk` 1.6.0, `browser-use-sdk` 3.12.1, `@mendable/firecrawl-js` 4.58.0, `exa-js` 2.30.0, `@tavily/core` 1.1.0, `apify-client` 3.0.0, `@google/genai` 3.7.0, `playwright` 1.65.2.

### Browserbase (+ Stagehand)

- **Qué resuelve**: JS rendering, interacción y anti-bot (stealth y captcha); también ofrece Search y Fetch.
- [Doc] Planes:

  | Plan | Precio | Horas de navegador | Concurrencia | Stealth / captcha | Search | Fetch |
  |---|---|---|---|---|---|---|
  | Free | $0 | 1 | 3 | Sin stealth ni captcha | 1.000 llamadas | 1.000 llamadas |
  | Developer | $20/mes | 100 (luego $0,12/h) | 25 | Stealth básico + captcha automático | $5/1k | $1/1k |
  | Startup | $99/mes | 500 | 100 | Igual que Developer | $5/1k | $0,5/1k |

  https://www.browserbase.com/pricing
- [Doc] **Fetch no ejecuta JavaScript** ("Fetch doesn't execute JavaScript and has a 5 MB content limit"). Para JS hace falta una sesión de navegador. https://docs.browserbase.com/platform/fetch/overview.md
- [Doc] Stagehand ofrece las primitivas `act`, `extract` y `observe`. https://docs.browserbase.com/introduction/what-is-browserbase
- [Doc] Browserbase es partner oficial del browser toolset de Claude y tiene un driver Stagehand: https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk , https://github.com/browserbase/claude-cua-toolset

### Steel

- **Qué resuelve**: navegador gestionado con stealth, proxies y captcha.
- [Doc] Launch: $0 + uso, con $30 de crédito una sola vez y sin tarjeta; $0,10 por hora de navegador; proxies a $10/GB; captcha a $3/1k; 10 sesiones concurrentes. https://steel.dev/pricing
- [Doc] `steel-browser` es open source (Apache-2.0) y self-hostable con `docker run -p 3000:3000 -p 9223:9223 ghcr.io/steel-dev/steel-browser`. Los puertos no llevan autenticación. https://github.com/steel-dev/steel-browser

### Hyperbrowser

- [Doc] Free: 5.000 créditos y 1 sesión concurrente. Startup: $30/mes por 30.000 créditos, con captcha automático y proxies residenciales. Tarifas: 1 hora de navegador = 100 créditos ($0,10); 1 página "Fetch" = 1 crédito ($0,001); proxy = $10/GB. https://www.hyperbrowser.ai/pricing

### Browser Use Cloud

- **Qué resuelve**: agente de navegador completo (su propio LLM decide los clics).
- [Doc] Pago por uso:
  - $0,06 por hora de navegador; proxies home-IP a $5/GB; captcha incluido.
  - LLMs propios desde $0,12/$0,60 por MTok.
  - Tarea típica: ~$0,03–0,05.
  - Crédito de registro: $1.

  https://browser-use.com/pricing
- [Doc] Partner del browser toolset de Claude. https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk

### Firecrawl

- **Qué resuelve**: fetch con JS rendering a markdown/JSON, más search y crawl.
- [Doc] Scrape funciona con "JS-heavy pages and dynamic apps" y admite *actions* (click, wait) antes de extraer. JSON mode cuesta +4 créditos. https://docs.firecrawl.dev/features/scrape
- [Doc] Planes: Free de 1.000 créditos **al mes**, 2 concurrentes; Hobby a $19/mes por 5.000. Costes: scrape = 1 crédito/página; search = 2 créditos por 10 resultados. https://www.firecrawl.dev/pricing
- [Doc] LinkedIn se sirve "through third-party data providers" y solo la página raíz del perfil o empresa. Subpáginas como `/in/<handle>/details/experience` fallan con `THIRD_PARTY_DATA_UNSUPPORTED_URL`. Hay un 403 genérico para "sites Firecrawl does not scrape". https://docs.firecrawl.dev/api-reference/errors (dato del snippet de búsqueda)

### Jina Reader

- [Doc] `r.jina.ai/<url>` devuelve markdown y `s.jina.ai/?q=` devuelve el top 5 de resultados con contenido.
  - Motor por defecto con navegador headless, que **ejecuta JS**.
  - Sin key: 20 RPM en Reader, y search bloqueado.
  - Cada key nueva trae 10M tokens gratis.
  - Literal: "Reader doesn't bypass anti-bot protections".

  https://jina.ai/reader/

### Exa

- **Qué resuelve**: búsqueda semántica con índice propio, incluidos **perfiles de personas y páginas de empresas**.
- [Doc] Search `auto`/`fast`: $7/1k; `deep`: $12/1k; contenidos: $1/1k páginas; $10/mes de crédito gratis. https://exa.ai/pricing
- [Doc] Parámetro `category`: "`people` and `company` return higher-quality people profiles and company pages". `people` no admite `excludeDomains` ni filtros de fecha. https://docs.exa.ai/reference/search
- [Secundaria, snippet del buscador sobre docs de Exa] el índice `people` agrega "1B+ public professional profiles … from LinkedIn, company pages" y se refresca cada semana. https://exa.ai/docs/reference/verticals/people-for-coding-agents (al abrirla, la página no mostraba esos números; hay que verificarlo antes de prometerlo).

### Tavily

- [Doc] Free: 1.000 créditos/mes. Pago por uso: $0,008/crédito. https://www.tavily.com/pricing
- [Doc] Search básico = 1 crédito, avanzado = 2. Extract = 1 crédito cada 5 URLs (básico) o 2 (avanzado). https://docs.tavily.com/documentation/api-credits
- [Doc] No se documenta si Extract renderiza JS. Misma fuente.

---

## 5. Navegador self-hosted: Playwright/Chromium en Docker dentro del compose

- [Doc] Imagen oficial `mcr.microsoft.com/playwright:v1.64.1-noble`; se recomienda fijar la versión.
  - Flags: `--init` y `--ipc=host`. Sin este último, "Chromium can run out of memory and crash".
  - Modo servidor remoto: `npx playwright run-server --port 3000` y `chromium.connect('ws://…')`. Esto permite tener un contenedor `browser` separado del backend Hono.

  https://playwright.dev/docs/docker
- [Doc] **Seguridad**: "It is not recommended to use this Docker image to visit untrusted websites." Como root, el sandbox de Chromium se desactiva. Para crawling se recomienda un usuario no-root y el `seccomp_profile.json` que trae Playwright. Misma fuente.
- [Doc] Las microVMs del mercado: E2B usa una microVM Firecracker por sandbox (https://github.com/e2b-dev/runtime); su plan Hobby da $100 de créditos una sola vez (https://e2b.dev/pricing). AgentCore Browser documenta aislamiento por sesión (sección 3).

### ¿Hace falta microVM para la demo? [Inferencia]

- **No.** El navegador solo visita páginas públicas de negocios, sin sesión iniciada, sin credenciales y sin descargar ni ejecutar archivos. El riesgo realista es un exploit de Chromium en una web maliciosa que alguien meta como "URL del negocio".
- Mitigación suficiente para la demo:
  - contenedor aparte, no-root, con el seccomp de Playwright (sandbox de Chromium activo);
  - sin volúmenes ni secretos montados;
  - una red de compose que solo exponga el WebSocket al backend;
  - límite de memoria y un timeout por sesión;
  - en el backend, una allowlist de esquemas `http(s)` que rechace IPs privadas (anti-SSRF).
- Una microVM (Firecracker/E2B/AgentCore) compensa cuando se ejecuta código no confiable, cuando hay multi-tenant real o cuando el navegador maneja sesiones con credenciales. No es el caso.
- **RAM** (no hay cifra oficial): un Chromium headless con 1–2 pestañas suele moverse entre ~300 MB y 1 GB. En un servidor pequeño (2–4 GB) hay que limitar la concurrencia a 1–2 navegadores y reservar al menos 1–1,5 GB para el contenedor.
- **Anti-bot**: un Chromium de datacenter sin stealth ni proxies residenciales lo bloquean con frecuencia Cloudflare, Instagram, LinkedIn y TikTok. Para webs de negocios normales suele bastar. **No resuelve redes sociales.** Ahí es donde un servicio gestionado (stealth, proxies, captcha) o un scraper dedicado aporta de verdad.

---

## 6. Scrapers dedicados para Instagram, TikTok y LinkedIn

### Apify

- [Doc] Plan Free con "$5 of included usage per month". Starter a $19/mes. Con el plan Free agotado, "you'll be blocked until the next billing cycle". https://apify.com/pricing
- [Doc] **Instagram: `apify/instagram-profile-scraper`** (desarrollado por Apify).
  - Precio: "from $1.60 / 1,000 profiles"; $2,60/1k en el plan Free.
  - Campos: bio, enlaces externos, seguidores, categoría de negocio, cuenta de empresa o no, últimos 12 posts.
  - Uso: 48.604 usuarios mensuales, 4,75★, "100.0% of runs succeeded".

  https://apify.com/apify/instagram-profile-scraper
- [Doc] **TikTok: `clockworks/tiktok-profile-scraper`** ("Clockworks (Apify)").
  - Precio: "from $1.00 / 1,000 results". El FAQ de la misma página dice $5/1k, una contradicción a vigilar.
  - Campos: bio, seguidores y vídeos con métricas.
  - Uso: 10.487 usuarios mensuales, 4,73★, 99,7 % de éxito.

  https://apify.com/clockworks/tiktok-profile-scraper
- [Doc] **LinkedIn: `harvestapi/linkedin-profile-scraper`** (comunitario).
  - Precio: "from $3.20 / 1,000 profile details"; $4/1k en el README; $10/1k con búsqueda de email.
  - "No cookies or account required".
  - Campos: headline, experiencia, educación y skills.
  - Uso: 16.955 usuarios mensuales, 4,69★.

  https://apify.com/harvestapi/linkedin-profile-scraper
- [Doc] Alternativa: `dev_fusion/linkedin-profile-scraper`. Cuesta $10/1k y tiene 2,48★. **Peor opción.** https://apify.com/dev_fusion/linkedin-profile-scraper

### Bright Data

- [Doc] Web Scraper API a $1,5 por 1.000 registros en pago por uso ("Pay only for success"), con un Free Tier de 5.000 registros al mes. Incluye scrapers listos para "LinkedIn people profiles", "Instagram - Profiles" y "TikTok - Profiles". https://brightdata.com/pricing/web-scraper

### ScrapingBee

- [Doc] Fetch genérico. Con JS rendering cuesta 5 créditos por petición; con premium proxy, 10 o 25. Prueba de 1.000 créditos y Hobby a $19 por 75.000. No documenta soporte para redes sociales. https://www.scrapingbee.com/pricing/

### Estado legal y de ToS (no es asesoría legal)

- [Doc] **LinkedIn User Agreement §8.2** prohíbe "Develop, support or use software, devices, scripts, robots or any other means or processes (such as crawlers …) to scrape or copy the Services". https://www.linkedin.com/legal/user-agreement
- [Doc] **TikTok Terms §5** prohíbe "use automated scripts to collect information from or otherwise interact with the Services". https://www.tiktok.com/legal/page/row/terms-of-service/en
- [Doc] **Instagram Terms of Use** prohíben recopilar información "in an automated way without our express permission". https://help.instagram.com/581066165581870 (el texto no se pudo descargar; la redacción está confirmada en una copia presentada ante un tribunal: https://www.lb7.uscourts.gov/documents/19-1861URL1Termsofuse.pdf).
- **hiQ Labs v. LinkedIn**:
  - [Doc] En abril de 2022, el Noveno Circuito sostuvo de nuevo que scrapear datos públicos probablemente no es acceso "without authorization" según la CFAA. https://cdn.ca9.uscourts.gov/datastore/opinions/2022/04/18/17-16783.pdf
  - [Secundaria] En octubre/noviembre de 2022, el tribunal de distrito resolvió que hiQ **sí incumplió el User Agreement** de LinkedIn: hubo scraping automatizado y cuentas falsas. El 6–8 de diciembre de 2022 se firmó un *consent judgment*: $500.000 contra hiQ, injunction permanente que le obliga a dejar de scrapear y a borrar datos y código. https://newmedialaw.proskauer.com/2022/12/08/hiq-and-linkedin-reach-proposed-settlement-in-landmark-scraping-case/ ; la estipulación original está en https://s3.documentcloud.org/documents/23429042/hiq-stip.pdf (devolvió 403 al descargarla).
  - [Inferencia] Conclusión práctica: scrapear LinkedIn público **probablemente no es delito federal (CFAA)**, pero **sí puede ser incumplimiento contractual** si quien scrapea aceptó los términos, es decir, tiene cuenta o usa cuentas.
- **Meta v. Bright Data** (N.D. Cal., 3:23-cv-00077-EMC, 23-01-2024):
  - [Secundaria] El juez Chen concluyó que los términos de Facebook e Instagram "only prohibit logged-in scraping, and not logged-off scraping".
  - [Secundaria] Meta retiró después la demanda restante y renunció a apelar. https://techcrunch.com/2024/01/24/court-rules-in-favor-of-a-web-scraper-bright-data-which-meta-had-used-and-then-sued , https://techcrunch.com/2024/02/26/meta-drops-lawsuit-against-web-scraping-firm-bright-data-that-sold-millions-of-instagram-records/ ; el original está en https://ia904708.us.archive.org/2/items/gov.uscourts.cand.406956/gov.uscourts.cand.406956.181.0.pdf (no se pudo descargar).
- [Doc] Apify advierte: "You should not scrape personal data unless you have a legitimate reason to do so". El FAQ de TikTok remite al RGPD. https://apify.com/apify/instagram-profile-scraper , https://apify.com/clockworks/tiktok-profile-scraper
- [Inferencia] Para la demo:
  - delegar en un proveedor (Apify o Bright Data) que scrapea *logged-out* reduce nuestro riesgo directo frente a montar scrapers propios con cuentas;
  - no usar cookies ni cuentas propias de LinkedIn o Instagram;
  - procesar solo datos que el propio Lead introduce (su negocio o su handle) y mostrarle de dónde sale cada dato.

  Si esto pasa de demo a producto, hace falta revisión legal (RGPD/LOPD y base legítima).

### Fiabilidad [Inferencia]

Los actores de Apify publican tasas de éxito de entre 99,7 % y 100 % en sus páginas. Son métricas del propio marketplace y miden "runs" completados, no la calidad del dato. Los scrapers de redes se rompen cuando cambia la plataforma, así que conviene tener un actor alternativo por red y un *timeout* que degrade con elegancia: si el actor falla, mostrar solo lo que dio `web_search`.

---

## Recomendación

**Todo este apartado es [Inferencia]**, basada en lo documentado arriba.

1. **Motor de search + fetch: quedarse con Claude Opus 5.5 + `web_search_20260318` + `web_fetch_20260318`.**
   - Es la opción con menos piezas: una llamada streaming de la que salen los eventos `server_tool_use` / `*_tool_result` para la UI en vivo. No hay infraestructura que hospedar.
   - Gemini es más barato por Investigación, pero cambiar de LLM y de formato de stream a 3–4 días no compensa, y tampoco documenta render de JS ni acceso a redes.
   - Para abaratar: pasar la fase de búsqueda a Sonnet 5.5 o Haiku 5.5, poner `max_uses` y `max_content_tokens`, y aprovechar el dynamic filtering.
2. **Herramientas cliente junto a las server tools** (se pueden mezclar en la misma petición):
   - `lookup_person` → **Exa** `/search` con `category: "people"` para el perfil profesional (rol, empresa, seniority). Evita tocar LinkedIn y su `robots.txt`.
   - `render_page` → **Firecrawl** `scrape` (markdown) solo cuando `web_fetch` falle o devuelva poco texto (SPA). Son 1.000 créditos/mes gratis.
   - Ojo: una URL que aparezca en un resultado de herramienta cliente pasa a ser "fetchable" por `web_fetch` (sección 1). Esto es útil, pero conviene limitar `url_sources` si preocupa.
3. **¿Navegador? No para el MVP.** Firecrawl o Jina cubren el render de JS de webs de negocio sin hospedar nada. Si sobra tiempo y queremos el efecto "el agente navega en vivo":
   - **Browserbase + Stagehand**, con su driver oficial para `browser_toolset_20260801` y plan Free de 1 hora. Su live view se puede incrustar como iframe en Vue.
   - Alternativa sin vendor: **contenedor Playwright** (`run-server`) en el compose, no-root, con seccomp, `--ipc=host`, límite de memoria y concurrencia de 1–2.
4. **¿MicroVM? No vale la pena para la demo.** Solo se visitan páginas públicas, sin credenciales ni ejecución de código no confiable. Un contenedor endurecido más un filtro anti-SSRF basta. AgentCore o E2B quedan para cuando haya multi-tenant real o sesiones con login.
5. **Stretch goal de redes: Apify** vía `apify-client`, con un actor por red:
   - Instagram: `apify/instagram-profile-scraper`
   - TikTok: `clockworks/tiktok-profile-scraper`
   - LinkedIn: `harvestapi/linkedin-profile-scraper`, solo si Exa `people` no basta

   Coste estimado: menos de $0,01 por perfil, cubierto por los $5/mes del plan Free. Bright Data es la alternativa (5.000 registros/mes gratis, $1,5/1k), pero su setup es más pesado. Sin cookies ni cuentas propias, nunca.
