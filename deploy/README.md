# Deployment (group SE03)

Based on https://github.com/potikanond/fs69-deploy.

- Server: `ssh se03@10.10.184.148` (CMU network/VPN required). Change the initial password with `passwd` on first login.
- Public URL: https://se03.cpecmu.com (frontend port 6003)

## Steps
1. Build and push backend/frontend images to DockerHub (sample app: `fullstack-69/pf-backend`, `pf-frontend`).
2. On the server: clone this repo and `cd deploy`.
3. `cp .env.example .env`, set the two passwords and the image names.
4. `chmod +x _entrypoint/init.sh` (file must use LF line endings; enforced by `.gitattributes`).
5. `docker compose up -d --force-recreate`
6. Check: `docker compose ps`, `docker compose logs -f`, `logs/migration.log`, then open the URL.

## Notes
- Do not commit `.env` or passwords. Keep the server password out of the repo, chat and docs.
- `docker compose down -v` deletes the database volume.

## Build the backend image (sample app)
The upstream `fullstack-69/pf-backend` repo git-ignores `migration/`, so a plain build produces an image
**without migration files**; `drizzle-kit migrate` then fails silently and the `todo` table is never created.

Before every build, generate the migration (needs no DB connection, only non-empty env vars):

```bash
cd pf-backend
pnpm install --frozen-lockfile
POSTGRES_APP_USER=x POSTGRES_APP_PASSWORD=x POSTGRES_HOST=localhost POSTGRES_PORT=5432 POSTGRES_DB=mydb pnpm db:generate
docker build -t <dockerhub-user>/preflight-backend:latest .
docker push <dockerhub-user>/preflight-backend:latest
```

Verify: `docker run --rm --entrypoint sh <image> -c 'ls -R /app/db/migration'` must list a `.sql` file.

## Update on the server
```bash
cd ~/SE-project/deploy
docker compose pull
docker compose up -d --force-recreate
cat logs/migration.log
```
If tables were created earlier by `drizzle-kit push`, the migration will fail with "already exists"; on a test DB reset it with `docker compose down -v` (deletes all DB data).

## Troubleshooting
| Symptom | Cause | Fix |
|---|---|---|
| `relation "todo" does not exist` (HTTP 500) | Migration did not run/failed | Check `logs/migration.log`; see image build above |
| `migration.log` ends with `Command failed with exit code 1`, no message, no DB error | No `db/migration` folder in image | Generate migration, rebuild and push image |
| drizzle-kit shows no error | It prints errors to stderr, which compose does not log | `docker compose exec backend pnpm run db:migrate 2>&1` |
