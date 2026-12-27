# SE-project

โปรเจกต์รายวิชา Software Engineering (261361) ภาคการศึกษา 2/2569 — วิศวกรรมคอมพิวเตอร์ มหาวิทยาลัยเชียงใหม่

[![CI](https://github.com/LhorMaLaew/SE-project/actions/workflows/ci.yml/badge.svg)](https://github.com/LhorMaLaew/SE-project/actions/workflows/ci.yml)

## About the project
<!-- TODO: ชื่อโปรเจกต์, ลูกค้า (client), ปัญหาที่แก้, ผู้ใช้หลัก -->
- **Project:** _TBD_
- **Client:** _TBD_
- **Product goal:** _TBD_

## Team
| Name | Role |
|------|------|
| _TBD_ | Product Owner (client liaison) |
| [@Thanik30](https://github.com/Thanik30) | Scrum Master |
| _TBD_ | Developers |

## Links
- Board: https://github.com/orgs/LhorMaLaew/projects/1
- Deployed (staging): https://se03.cpecmu.com (deploy guide: [deploy/README.md](deploy/README.md))
- Project website: _TBD_
- Demo video: _TBD_

## How we work
- **Process:** Scrum, sprint ละ 4 สัปดาห์, 2 releases (Release 1 ปลาย ม.ค., Release 2 กลาง มี.ค.)
- **GitHub flow:** ห้าม push ตรงเข้า `main` — ทุกการเปลี่ยนแปลงต้องผ่าน Pull Request, ผูกกับ issue (`Closes #xx`), ได้รับ approve อย่างน้อย 1 คน และ CI ผ่าน
- **Versioning:** semantic version (`v1.0.0`, `v1.1.0`, `v1.1.1`) พร้อม release notes
- **Definition of Done:** ดู checklist ใน [PR template](.github/pull_request_template.md)

### Contributing
1. เลือก issue จาก board (ต้องมี acceptance criteria)
2. สร้าง branch สั้นๆ จาก `main` เช่น `feature/login-form`, `fix/queue-bug`
3. Commit เล็กๆ แล้วเปิด PR ใช้ template ที่ให้ไว้
4. รอ review + CI ผ่าน แล้วค่อย merge

## Documentation
เอกสารทั้งหมดอยู่ใน [`/docs`](docs/) และ review ผ่าน PR เหมือนโค้ด

| Folder / file | Content |
|---|---|
| [`docs/architecture`](docs/architecture) | C4 diagrams, OpenAPI spec, UI mockups |
| [`docs/adr`](docs/adr) | Architecture Decision Records |
| [`docs/testing`](docs/testing) | Test plan, test report, bug log |
| [`docs/quality`](docs/quality) | Static analysis, dependency scan |
| [`docs/meetings`](docs/meetings) | Meeting minutes |
| [`docs/ai-log.md`](docs/ai-log.md) | AI usage log |
| [`docs/working-agreement.md`](docs/working-agreement.md) | Team working agreement |

## Getting started
ต้องมี Node.js 24 ขึ้นไป, [pnpm](https://pnpm.io/installation) 11 และ Docker Desktop (ใช้รันฐานข้อมูลในเครื่อง)

```bash
git clone https://github.com/LhorMaLaew/SE-project.git
cd SE-project
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm db:up    # PostgreSQL ในเครื่อง
pnpm dev      # เว็บ http://localhost:5173, API http://localhost:3000/api/health
```

| Folder | Content |
|---|---|
| `apps/api` | Express + Drizzle; ตารางอยู่ที่ `src/db/schema.ts` |
| `apps/web` | React + Vite + Tailwind |
| `packages/shared` | zod schema ที่ api กับ web ใช้ร่วมกัน |

ก่อนเปิด PR ให้รันคำสั่งชุดเดียวกับ CI:

| Command | Checks |
|---|---|
| `pnpm lint` และ `pnpm format:check` | ESLint และ Prettier (แก้รูปแบบด้วย `pnpm format`) |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Unit tests |
| `pnpm test:integration` | API กับ PostgreSQL จริง (ต้อง `pnpm db:up` ก่อน) |
| `pnpm build` | Build ทุก package |

## Security & privacy
- ห้าม commit secret, password, API key หรือ token — ใช้ environment variables (ดู `.env.example` เมื่อมี)
- ใช้ข้อมูลสังเคราะห์หรือ anonymised เท่านั้น ข้อมูลจริงอยู่ภายใต้ PDPA
- เปิด secret scanning และ Dependabot แล้ว
