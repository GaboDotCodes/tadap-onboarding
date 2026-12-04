# Sin base de datos: las Investigaciones viven en memoria con expiración

Una Investigación solo importa durante la sesión del Lead, así que el backend la guarda en memoria con expiración (≈1 h) y la analítica vive en PostHog. Un reinicio pierde las Investigaciones en curso, y en una demo eso es aceptable. No hay links compartibles a un resultado: eso exigiría persistencia (SQLite) y quedó fuera.
