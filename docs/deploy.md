# Despliegue continuo en Vultr

tadap corre en un VPS de Vultr con Docker Compose: la API, la web estática y Caddy, que sirve todo por HTTPS en el dominio elegido. Cada merge a `main` lo actualiza solo.

## Cómo funciona

El workflow `.github/workflows/ci.yml` hace, en cada push a `main` (o al lanzarlo a mano con *Run workflow*):

1. **`check`**: lint, typecheck, pruebas y build.
2. **`e2e`**: construye las imágenes de `api` y `web` con la etiqueta del commit (`ghcr.io/gabodotcodes/tadap-onboarding/{api,web}:<sha>`), corre Playwright contra el stack, y solo si pasa las publica en GHCR. Se publica exactamente lo que se probó.
3. **`deploy`**: cuando los dos anteriores pasan, entra por SSH como `deploy@<VPS>` y:
   - arma el `.env` del servidor a partir de los secrets y variables de GitHub, y lo copia junto con `docker-compose.yml`, `Caddyfile` y `deploy/deploy.sh` a `~/tadap/`;
   - inicia sesión en GHCR con el token efímero del workflow, corre `deploy.sh <sha>` (que hace `docker compose pull` y `up -d`) y cierra la sesión;
   - comprueba `https://<dominio>/api/health`, con lo que también se valida el certificado.

En un PR solo corren `check` y `e2e`, sin publicar nada. Mientras la variable `DEPLOY_HOST` no exista (es decir, antes de correr el wizard), `deploy` se salta. Los despliegues nunca se cancelan a medias: corren uno detrás de otro en el grupo `deploy-production`.

Caddy saca y renueva el certificado de Let's Encrypt solo, porque `SITE_ADDRESS` es el dominio. El certificado vive en el volumen `caddy_data`, que sobrevive a los despliegues.

## Secretos

Ningún secreto vive en el repositorio. Solo están en:

- **GitHub secrets**: `DEPLOY_SSH_KEY` y las claves de proveedores (`ANTHROPIC_API_KEY`, `EXA_API_KEY`, `FIRECRAWL_API_KEY`, `APIFY_API_TOKEN`, `ELEVENLABS_API_KEY`, `DAPTA_FLOW_WEBHOOK_URL`, `DAPTA_API_KEY`, `DAPTA_WEBHOOK_SECRET`, `POSTHOG_KEY`);
- **el `.env` del servidor** (`~/tadap/.env`, modo 600), que se rehace en cada despliegue desde GitHub.

Lo que no es secreto va en **variables de GitHub**: `DEPLOY_HOST`, `DEPLOY_KNOWN_HOSTS`, `SITE_DOMAIN`, `POSTHOG_HOST` y, si quieres cambiar los valores por defecto de la API, `RESEARCH_TTL_MINUTES`, `DEMO_CALL_MAX_SECONDS` y los límites `RESEARCH_LIMIT_*` y `DEMO_CALL_LIMIT_*`. Un valor vacío no se escribe en el `.env` y la API usa su valor por defecto. Ningún valor puede llevar comillas simples ni saltos de línea.

Para cambiar una clave, vuelve a correr el wizard (o `gh secret set NOMBRE`) y despliega de nuevo: *Actions → CI → Run workflow* sobre `main`, o `gh workflow run ci.yml --ref main`.

## Configuración inicial: el wizard

Los pasos que solo puede hacer una persona los guía un wizard interactivo:

```sh
deploy/setup-wizard.sh
```

Necesita `gh` con sesión iniciada (`gh auth login`) y permisos de administración sobre el repo, `ssh`, `ssh-keygen`, `ssh-keyscan` y `openssl`; `dig` es opcional. Antes del primer uso, `ci.yml` con su `workflow_dispatch` tiene que estar ya en `main` en GitHub. En 7 etapas:

1. **Vultr**: crear el VPS (Ubuntu 24.04, el plan más barato *con IPv4*, porque los runners de GitHub no tienen IPv6) con tu llave SSH personal, y anotar su IP.
2. **DNS**: crear el registro A del dominio hacia esa IP. El wizard comprueba que ya resuelva.
3. **Servidor**: entra como `root` y corre `deploy/bootstrap-server.sh`, que instala Docker, limita el tamaño de los logs, crea el usuario `deploy` y abre los puertos 80 y 443. Genera una llave SSH solo para desplegar: autoriza la pública en el servidor y sube la privada a GitHub (`DEPLOY_SSH_KEY`) sin dejarla en disco. Además fija la huella del servidor (`DEPLOY_KNOWN_HOSTS`).
4. **Motor de Investigación**: claves de Anthropic, Exa, Firecrawl y Apify.
5. **Voz y Llamada Demo**: ElevenLabs, la URL del flow de Dapta, la API key del MCP de Dapta y el secreto del webhook post-llamada (puede generarlo).
6. **PostHog**: la key del proyecto y el host de ingesta.
7. **Primer despliegue**: lanza el workflow sobre `main` y lo sigue.

**Volver a correrlo** es seguro. Las respuestas que no son secretas (IP, dominio, host de PostHog) se recuerdan en `.env.deploy`, que está en `.gitignore`, y basta Enter para conservarlas. En los secretos, Enter deja el valor que ya está en GitHub. Si repites la etapa 3, se rota la llave de despliegue; si la saltas, queda como estaba.

## Si un despliegue falla

`deploy.sh` está hecho para que un despliegue fallido no tumbe el sitio:

- **La imagen no se puede descargar**: no se reinicia nada y sigue sirviendo la versión anterior.
- **La versión nueva no queda sana** (sus healthchecks no pasan en 3 minutos): vuelve a levantar la etiqueta que estaba sirviendo y el job falla en rojo, con los logs de `api` y `web` en la salida.

En el servidor se guardan las imágenes de la versión viva y de la anterior; las demás se borran en cada despliegue exitoso. Al cambiar de versión, el sitio puede dar errores unos segundos mientras se recrean los contenedores.

### Rollback manual

Para volver a una versión que funcionaba (por ejemplo, si la nueva arranca sana pero tiene un bug):

- **Desde GitHub**: abre la ejecución de CI del commit bueno en *Actions* y pulsa *Re-run all jobs*. Se despliega ese commit con la configuración actual de secrets y variables.
- **En el servidor**, más rápido si la imagen sigue en GHCR:

  ```sh
  ssh deploy@<VPS>
  docker login ghcr.io   # solo si el paquete de GHCR es privado
  ~/tadap/deploy.sh <sha-del-commit-bueno>
  ```

  El SHA de cada versión es la etiqueta de su imagen en GHCR (*Packages* del repo). `deploy.sh` deja la etiqueta elegida anotada en `~/tadap/.env`, así que `docker compose ps` y `docker compose logs` en `~/tadap` siguen apuntando a lo que está vivo. El siguiente merge a `main` vuelve a desplegar `main`.

## Operación en el servidor

```sh
ssh deploy@<VPS>
cd ~/tadap
docker compose --project-name tadap ps
docker compose --project-name tadap logs -f api
```

El usuario `deploy` está en el grupo `docker`, que en ese servidor equivale a root: quien tenga `DEPLOY_SSH_KEY` controla el VPS. Por eso la llave solo existe en GitHub y se rota volviendo a correr la etapa 3 del wizard.
