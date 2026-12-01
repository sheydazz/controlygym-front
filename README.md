# Control Gym

Control de pagos para varios gimnasios. El código del API está en https://github.com/sheydazz/controlgym-back.

Cada pago elige cuántos días cubre: Diario, Semanal, Quincenal, Mensual o un número de 1 a 365. Si la persona todavía tenía días, no se pierden. Los métodos son Efectivo y Transferencia.

## Front

```bash
npm install
npm run dev
```

`VITE_API_URL` apunta al API. Si no está, usa `http://localhost:3000`. En Vercel hay que definirla antes del build.

El ingreso es con correo y contraseña. El super admin es el de `SUPER_ADMIN_EMAIL`. Cada gimnasio entra con el correo que se le asigna al crearlo. El super admin crea cada gimnasio, sube el logo, elige el color y con cuántos días de anticipación avisar. El monto se escribe en cada pago.

Para publicarlo en Vercel, el directorio raíz es este. `vercel.json` reescribe las rutas del front.

## Base de datos (Neon, us-east)

1. Crea el proyecto en **us-east**.
2. Copia las dos URLs: la **pooled** (el host lleva `-pooler`) va en `DATABASE_URL`. La **directa** va en `DIRECT_URL`.
3. En ambas, `sslmode=require`. En la pooled, también `pgbouncer=true`.

`DATABASE_URL` la usa la app. `DIRECT_URL` la usan `prisma migrate` y el respaldo.

## API (Render)

El API se despliega desde https://github.com/sheydazz/controlgym-back. En Render el directorio raíz es ese repositorio. Región: Virginia. El blueprint está en el `render.yaml` de ese repo.

Al arrancar exige `JWT_SECRET` de al menos 16 caracteres y crea el super admin con `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` y `SUPER_ADMIN_NAME`.

`GET /health` hace `SELECT 1` y no se cachea. En cron-job.org, llama `https://tu-app.onrender.com/health` cada 10 minutos. Neon free se duerme a los 5 minutos, así que una visita entre medias puede esperar a que despierte.

`POST /gyms/:gymId/payments` recibe `cycleDays` (los días de ese pago). `POST /gyms/:gymId/members` acepta un primer pago opcional `{ amount, method, paidAt, cycleDays }` y crea persona y pago en la misma transacción.

## Respaldo semanal

En el repositorio del API, `.github/workflows/db-backup.yml` corre los domingos a las 08:00 UTC. Necesita el secreto `DIRECT_URL` e instala el cliente de Postgres 17. Guarda el dump 90 días como artefacto. Si también defines `RCLONE_CONFIG_B64` y `GDRIVE_FOLDER_ID`, lo copia a Google Drive.
