# Motor de Investigación por capas sobre Claude, sin navegador propio ni microVM

La Investigación corre en Claude Opus 5.5 con sus herramientas nativas de búsqueda y lectura web. Exa se usa para encontrar el perfil profesional del Lead, Firecrawl como respaldo para sitios renderizados con JS y Apify (opcional) para leer Instagram, TikTok y LinkedIn. Cada proveedor va detrás de una interfaz, así que la Investigación sigue funcionando aunque falte alguno. La lectura nativa de Claude respeta `robots.txt` y las redes sociales la bloquean, así que de ellas solo descubre los handles; para leerlas hace falta un scraper dedicado que no use sesión ni cookies propias. Ver `docs/research/scraping-engine.md`.

## Considered Options

- **Gemini con búsqueda en Google**: algo más barato, pero tampoco lee redes ni páginas renderizadas con JS, y cambiar de LLM no compensaba en 3–4 días.
- **Navegador propio (Playwright) o administrado (Bedrock AgentCore, Browserbase)**: no hace falta para páginas públicas. Una microVM tampoco: sin credenciales ni código ajeno, basta un contenedor restringido con un filtro anti-SSRF.
