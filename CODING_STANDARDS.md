# Estándares de código

Reglas que `/code-review` aplica a cada cambio. Las de capas del frontend también las vigila ESLint (`no-restricted-imports` en `eslint.config.js`): si una regla de aquí cambia, cambia también allá.

## Generales

- **Idioma:** código, nombres, eventos de PostHog y commits en inglés, con los nombres exactos de `docs/code-dictionary.md` (sin sinónimos). La UI y la documentación van en español.
- **Contrato compartido:** todo lo que cruza la red (cuerpos de petición y respuesta, eventos del stream, configuración pública) tiene un esquema zod en `packages/schemas`. Nadie redefine esos tipos a mano: se importan con `z.infer`.
- **Validar en la frontera:** el backend valida lo que entra (peticiones) y lo que emite (eventos del motor). El frontend valida en su cliente de API todo lo que llega de la red. Un evento que rompe el contrato se descarta con un `console.warn`; nunca llega a la UI.
- **Sin secretos en el navegador:** las claves viven solo en el entorno del backend. El navegador recibe únicamente lo que expone `GET /api/config` (`PublicConfig`).
- **Strict TypeScript:** nada de `any`. Las aserciones de tipo (`as`) solo se aceptan sobre datos ya validados.

## Backend (Hono)

- **Fábrica con proveedores:** la API se construye con `createApp({ providers, config })`. Todo lo externo (motor de Investigación, Dapta, ElevenLabs, PostHog del servidor, reloj) llega como proveedor; `main.ts` es el único lugar que arma los reales a partir del entorno.
- **Cada proveedor detrás de una interfaz** (puerto) en `src/providers/`. Los módulos dependen de la interfaz, nunca de un SDK. Cada proveedor es opcional: si falta su key, la demo se degrada sin romperse.
- **Rutas delgadas:** una ruta valida con zod, delega en un módulo y traduce el resultado o el error a HTTP. No contiene lógica de negocio ni habla con proveedores.
- **Fallas de proveedores contenidas:** un proveedor que falla nunca tumba el proceso. El módulo que lo usa atrapa el error, lo reporta y sigue con lo que tenga.
- **Lógica en módulos** (`src/research/`, …): módulos profundos con una interfaz pequeña. El tiempo se lee del `Clock` inyectado, nunca de `Date.now()` directo, para que las pruebas lo controlen.
- **Estado en memoria con expiración** (ADR-0002): no hay base de datos.

## Frontend (Vue 3)

### Capas

Cada capa solo usa la de abajo:

1. **Cliente de API y terceros** (`src/api/`, `src/analytics/`): HTTP, SSE y SDKs. Valida con los esquemas compartidos.
2. **TanStack Query y Mutation** (`src/queries/`): toda llave de query sale de la factory de `queries/keys.ts`.
3. **Composables** (`src/composables/`): la lógica de la app. Usan queries, el router y servicios de la app (analítica); nunca el cliente de API directo. Solo los consumen las vistas.
4. **Vistas** (`src/views/`): las páginas.

### Atomic design y la frontera de provide/inject

- **Átomos y moléculas** (`components/atoms`, `components/molecules`): solo props y emits. Sin `inject`, sin composables, sin APIs.
- **Organismos** (`components/organisms`): el **único** nivel que hace `inject`, siempre con `injectStrict` y la `InjectionKey` tipada del contexto que provee su vista. No llaman composables ni APIs.
- **Plantillas** (`components/templates`): layout con slots, sin estado.
- **Vistas:** no tienen lógica propia. Llaman composables y hacen `provide` de un contexto tipado (`src/contexts/`, con `InjectionKey<ReturnType<typeof useX>>`). Componen organismos dentro de una plantilla; no usan átomos ni moléculas sueltos.
- **Sin props drilling:** un dato de la vista llega al organismo que lo usa por el contexto, no pasando por componentes intermedios. Las props son para lo que un átomo o una molécula muestran.
- **Contexto de vista ≠ servicios de la app.** La regla de "solo los organismos hacen `inject`" es sobre el contexto que provee una vista. Los servicios de toda la app (QueryClient, router, analítica) se instalan como plugin en `src/tadap.ts` y se leen solo desde composables (`useAnalytics`, `useRouter`), nunca desde componentes.
- **`App.vue` es el marco de la app:** pinta lo que va en todas las pantallas (la franja de "no afiliado") y el `RouterView`. Puede usar átomos con props fijas; no tiene estado ni lógica.

## Pruebas

Las pruebas viven solo en tres seams y ejercitan comportamiento externo, nunca detalles internos. Los proveedores externos se reemplazan por versiones falsas deterministas; no se mockean funciones internas.

1. **API** (`apps/api/test`): la app de `createApp` con proveedores falsos y reloj manual, solo por HTTP y SSE (`app.request`).
2. **Vista** (`apps/web/test`): la app completa montada con la red falsificada por MSW y una analítica que registra eventos. Átomos, moléculas y organismos no llevan pruebas propias.
3. **E2E** (`e2e/`): Playwright sobre el stack completo. En CI corre contra `docker compose`.

Las tareas se construyen test-first (`/tdd`).
