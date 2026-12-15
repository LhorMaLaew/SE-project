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
