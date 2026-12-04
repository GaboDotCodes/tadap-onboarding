# Monorepo pnpm con Vue 3, Hono y esquemas zod compartidos

Frontend Vue 3, backend Node + TypeScript con Hono y un paquete de esquemas zod que comparten ambos, en un monorepo pnpm desplegado con Docker Compose y GitHub Actions. Elegimos Hono y no NestJS, el framework de Dapta, porque con 3–4 días de construcción pesó más montar rápido y transmitir progreso en vivo sin ceremonia que la afinidad de stack. Python (FastAPI), que la vacante también pide, habría perdido los tipos compartidos con el frontend.
